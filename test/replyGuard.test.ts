import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectHallucinatedClaim,
  formatAuthoritativePreview,
  matchRecentDish,
  parseSimpleQtyEdit,
} from '../web/src/lib/replyGuard.ts';

test('parseSimpleQtyEdit handles unambiguous quantity phrases', () => {
  assert.equal(parseSimpleQtyEdit('make it two'), 2);
  assert.equal(parseSimpleQtyEdit('Make it 3 please'), 3);
  assert.equal(parseSimpleQtyEdit('double it'), 2);
  assert.equal(parseSimpleQtyEdit('make it one'), 1);
  assert.equal(parseSimpleQtyEdit('something spicy under 350'), null);
  assert.equal(parseSimpleQtyEdit('yes'), null);
});

test('detectHallucinatedClaim catches fake preview, fake confirmation ID, and fake cart update', () => {
  assert.equal(
    detectHallucinatedClaim(
      'Preview: Chaat Hub 1\nAddress: B-4/402, Sunrise Apartments\nConfirmation ID 453370.',
      new Set<string>(),
    ),
    'preview',
  );
  assert.equal(
    detectHallucinatedClaim(
      'Two Masala Dosa (Combo) now in the cart · ₹343 each · total ₹686.',
      new Set<string>(),
    ),
    'cart_update',
  );
  assert.equal(
    detectHallucinatedClaim('Order placed! Total ₹686.', new Set<string>()),
    'place_order',
  );
  assert.equal(
    detectHallucinatedClaim(
      'Preview: Chaat Hub 1\nTotal ₹686.',
      new Set<string>(['preview_order']),
    ),
    null,
  );
  assert.equal(
    detectHallucinatedClaim(
      'Done — Kadai Paneer (Special) · ₹272 · spice 3/5 from Tadka Cafe 73 is in the cart, regular removed. Total ₹272, ETA 27 min.',
      new Set<string>(),
    ),
    'cart_update',
  );
  assert.equal(
    detectHallucinatedClaim(
      'Cart now: 2x Kadai Paneer (Special) · ₹272 each · total ₹544.',
      new Set<string>(),
    ),
    'cart_update',
  );
  assert.equal(
    detectHallucinatedClaim(
      'What cuisine or dish would you like?',
      new Set<string>(),
    ),
    null,
  );
});

test('formatAuthoritativePreview uses exact backend fields with no invented address or code', () => {
  const out = formatAuthoritativePreview({
    restaurantName: 'Chaat Hub 1',
    items: [{ dishId: 'D0002', name: 'Masala Dosa (Combo)', qty: 2, price: 343 }],
    total: 686,
    etaMinutes: 39,
    address: 'Dharmatma Saran Marg',
    highValue: false,
    warnings: [],
  });
  assert.ok(out.includes('Chaat Hub 1'));
  assert.ok(out.includes('2x Masala Dosa (Combo)'));
  assert.ok(out.includes('₹686'));
  assert.ok(out.includes('ETA 39 min'));
  assert.ok(out.includes('Dharmatma Saran Marg'));
  assert.equal(out.includes('453370'), false);
  assert.equal(out.includes('Hyderabad'), false);
});

test('matchRecentDish resolves variant name or ordinal from recent menu options', () => {
  const options = [
    { restaurantId: 'R109', restaurantName: 'Urban Junction 109', dishId: 'D2714', name: 'Pav Bhaji (Regular)', price: 138, spiceLevel: 3 },
    { restaurantId: 'R109', restaurantName: 'Urban Junction 109', dishId: 'D2715', name: 'Pav Bhaji (Special)', price: 138, spiceLevel: 3 },
  ];
  assert.equal(matchRecentDish('Special', options)?.dishId, 'D2715');
  assert.equal(matchRecentDish('regular', options)?.dishId, 'D2714');
  assert.equal(matchRecentDish('add the special one', options)?.dishId, 'D2715');
  assert.equal(matchRecentDish('the first one', options)?.dishId, 'D2714');
  assert.equal(matchRecentDish('second', options)?.dishId, 'D2715');
  assert.equal(matchRecentDish('Pav Bhaji', options), null);
});
