import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ambiguousCartQuestion,
  matchCartItems,
  mergeToolArgsWithConstraints,
  parseCartEditIntent,
  parseDishConstraints,
  pickSwapCandidate,
  resolveDiscussedCartItem,
} from '../web/src/lib/agentControls.ts';
import { releaseGuardedText, streamGuardedReply } from '../web/src/lib/replyStream.ts';

const ORDER_EXAMPLE = 'Order something spicy under ₹300 in 30 minutes, no peanuts, I\'m vegetarian';

test('parses every spoken constraint from the order example', () => {
  assert.deepEqual(parseDishConstraints(ORDER_EXAMPLE), {
    maxPrice: 300,
    maxEta: 30,
    minSpice: 3,
    vegOnly: true,
  });
  assert.deepEqual(parseDishConstraints('Swap the paneer for something less spicy'), {});
  assert.deepEqual(parseDishConstraints('Find very spicy food under ₹500 in 20 min'), {
    maxPrice: 500,
    maxEta: 20,
    minSpice: 4,
  });
});

test('merges spoken constraints into tool args without loosening existing limits', () => {
  const constraints = parseDishConstraints(ORDER_EXAMPLE);
  assert.deepEqual(mergeToolArgsWithConstraints('search_restaurants', {}, constraints), {
    maxPrice: 300,
    maxEta: 30,
    minSpice: 3,
    vegOnly: true,
  });
  assert.deepEqual(
    mergeToolArgsWithConstraints(
      'search_restaurants',
      { maxPrice: 500, maxEta: 45, minSpice: 1, vegOnly: false, query: 'dosa' },
      constraints,
    ),
    { maxPrice: 300, maxEta: 30, minSpice: 3, vegOnly: true, query: 'dosa' },
  );
  assert.deepEqual(mergeToolArgsWithConstraints('get_menu', { restaurantId: 'R1' }, constraints), {
    restaurantId: 'R1',
    maxPrice: 300,
    maxEta: 30,
    minSpice: 3,
    vegOnly: true,
  });
  assert.deepEqual(mergeToolArgsWithConstraints('preview_order', { maxTotal: 600, maxEta: 60 }, constraints), {
    maxTotal: 300,
    maxEta: 30,
  });
  assert.deepEqual(mergeToolArgsWithConstraints('add_to_cart', { dishId: 'D1', qty: 1 }, constraints), {
    dishId: 'D1',
    qty: 1,
  });
});

test('parses clear, remove, quantity, and swap cart edits', () => {
  assert.deepEqual(parseCartEditIntent('clear cart'), { kind: 'clear' });
  assert.deepEqual(parseCartEditIntent('Remove the Masala Dosa from my cart'), {
    kind: 'remove',
    query: 'masala dosa',
  });
  assert.deepEqual(parseCartEditIntent('make it two'), { kind: 'set_qty', qty: 2 });
  assert.deepEqual(parseCartEditIntent('Make the paneer two please'), {
    kind: 'set_qty',
    qty: 2,
    query: 'paneer',
  });
  assert.deepEqual(parseCartEditIntent('Swap the paneer for something less spicy'), {
    kind: 'swap',
    query: 'paneer',
    direction: 'less_spicy',
  });
  assert.equal(parseCartEditIntent(ORDER_EXAMPLE), null);
});

test('matches cart items by name tokens', () => {
  const items = [
    { dishId: 'D1', name: 'Masala Dosa', qty: 1, price: 343 },
    { dishId: 'D2', name: 'Kadai Paneer (Special)', qty: 1, price: 272 },
    { dishId: 'D3', name: 'Paneer Tikka', qty: 1, price: 260 },
  ];
  assert.deepEqual(matchCartItems('paneer', items).map(i => i.dishId), ['D2', 'D3']);
  assert.deepEqual(matchCartItems('masala dosa', items).map(i => i.dishId), ['D1']);
  assert.deepEqual(matchCartItems('paneer tikka', items).map(i => i.dishId), ['D3']);
  assert.deepEqual(matchCartItems('biryani', items), []);
});

test('resolves the discussed cart item and flags ambiguity', () => {
  const items = [
    { dishId: 'D2', name: 'Kadai Paneer', qty: 1, price: 272 },
    { dishId: 'D1', name: 'Masala Dosa', qty: 1, price: 343 },
  ];
  assert.equal(
    resolveDiscussedCartItem(items, [{ role: 'assistant', content: 'Added 1× Kadai Paneer from Tadka Cafe' }]).item?.dishId,
    'D2',
  );
  const ambiguous = resolveDiscussedCartItem(items, [{ role: 'assistant', content: 'Added Kadai Paneer and Masala Dosa' }]);
  assert.equal(ambiguous.item, undefined);
  assert.deepEqual(ambiguous.ambiguous?.map(i => i.dishId).sort(), ['D1', 'D2']);
  const noHistory = resolveDiscussedCartItem(items, []);
  assert.deepEqual(noHistory.ambiguous?.map(i => i.dishId).sort(), ['D1', 'D2']);
  const single = resolveDiscussedCartItem([items[0]], []);
  assert.equal(single.item?.dishId, 'D2');
});

test('asks one question when multiple cart items match', () => {
  const question = ambiguousCartQuestion([
    { dishId: 'D1', name: 'Masala Dosa', qty: 1, price: 343 },
    { dishId: 'D2', name: 'Kadai Paneer', qty: 1, price: 272 },
  ]);
  assert.equal((question.match(/\?/g) ?? []).length, 1);
  assert.ok(question.includes('Masala Dosa'));
  assert.ok(question.includes('Kadai Paneer'));
});

test('picks a lower-spice allowed dish from the same menu', () => {
  const menu = [
    { id: 'D200', name: 'Kadai Paneer (Special)', spiceLevel: 4, rating: 4.5, price: 272 },
    { id: 'D201', name: 'Kadai Paneer (Regular)', spiceLevel: 2, rating: 4.0, price: 250 },
    { id: 'D203', name: 'Paneer Tikka', spiceLevel: 3, rating: 4.7, price: 260 },
    { id: 'D202', name: 'Dal Tadka', spiceLevel: 1, rating: 4.2, price: 180 },
  ];
  assert.equal(pickSwapCandidate(menu, 'D200', 'Kadai Paneer (Special)', 4, 'less_spicy')?.id, 'D201');
  assert.equal(
    pickSwapCandidate(
      [menu[0], menu[2], menu[3]],
      'D200',
      'Kadai Paneer (Special)',
      4,
      'less_spicy',
    )?.id,
    'D203',
  );
  assert.equal(pickSwapCandidate([menu[0]], 'D200', 'Kadai Paneer (Special)', 4, 'less_spicy'), null);
});

async function* chunksOf(parts: string[]) {
  for (const part of parts) yield part;
}

test('guarded streaming blocks false order-placed claims sentence by sentence', async () => {
  const emitted: string[] = [];
  const result = await streamGuardedReply(
    chunksOf(['Your order has been ', 'placed! Total ₹300.', ' Shall I send the receipt?']),
    { calledTools: new Set<string>(), emitText: delta => emitted.push(delta) },
  );
  assert.ok(result.blocked.includes('place_order'));
  assert.equal(emitted.join('').includes('placed'), false);
  assert.ok(emitted.join('').includes('Total ₹300.'));
  assert.ok(emitted.join('').includes('Shall I send the receipt?'));

  const allowed: string[] = [];
  await streamGuardedReply(
    chunksOf(['Your order has been ', 'placed! Total ₹300.']),
    { calledTools: new Set<string>(['place_order']), emitText: delta => allowed.push(delta) },
  );
  assert.equal(allowed.join(''), 'Your order has been placed! Total ₹300.');
});

test('guarded streaming releases complete sentences before the stream ends', async () => {
  const emitted: string[] = [];
  await streamGuardedReply(
    chunksOf(['First sentence. ', 'Sec', 'ond sentence! Third']),
    { calledTools: new Set<string>(), emitText: delta => emitted.push(delta) },
  );
  assert.deepEqual(emitted, ['First sentence. ', 'Second sentence! ', 'Third']);
});

test('releaseGuardedText never emits a blocked sentence', () => {
  const emitted: string[] = [];
  const blocked = releaseGuardedText('Order placed! Total ₹300. Reply yes.', new Set<string>(), delta =>
    emitted.push(delta),
  );
  assert.deepEqual(blocked, ['place_order']);
  assert.equal(emitted.join('').includes('Order placed'), false);
  assert.equal(emitted.join(''), 'Total ₹300. Reply yes.');
});

test('chat route streams with streamText and the guarded sentence helper', () => {
  const source = readFileSync(new URL('../web/src/app/api/chat/route.ts', import.meta.url), 'utf8');
  assert.ok(source.includes('streamText('), 'route uses streamText');
  assert.ok(source.includes('streamGuardedReply('), 'route uses the guarded sentence stream');
  assert.equal(/\bgenerateText\b/.test(source), false, 'route does not use generateText');
});
