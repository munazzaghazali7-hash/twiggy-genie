import test from 'node:test';
import assert from 'node:assert/strict';
import { cartChoicePrompt, diffCartItems, isConfirmationOnly, resolveCartChoice } from '../web/src/lib/cartSync.ts';
import type { CartView } from '../web/src/lib/types.ts';

const cart = (qty: number): CartView => ({
  restaurantId: 'R1', restaurantName: 'Cafe', items: [{ dishId: 'D1', name: 'Noodles', qty, price: 120 }],
  total: qty * 120, errors: [], warnings: [], highValue: false,
});

test('cart diff reports old and live quantities for panel edits', () => {
  assert.deepEqual(diffCartItems(cart(2), cart(1)), [{ dishId: 'D1', name: 'Noodles', oldQty: 2, newQty: 1 }]);
});

test('a yes after a panel edit shows both cart choices with the fixed comparison text', () => {
  assert.deepEqual(cartChoicePrompt(cart(2), cart(1), 'yes'), {
    change: { dishId: 'D1', name: 'Noodles', oldQty: 2, newQty: 1 },
    total: 120,
    text: 'You changed Noodles from 2 to 1 in the cart. Use the new cart (₹120), or go back to 2?',
    buttons: ['Use new cart', 'Keep 2'],
  });
});

test('confirmation-only messages are blocked from changing the cart while explicit choices are not', () => {
  assert.equal(isConfirmationOnly('yes'), true);
  assert.equal(isConfirmationOnly('confirm'), true);
  assert.equal(isConfirmationOnly('Keep 2'), false);
});

test('Use new cart previews the live cart without restoring old quantity', async () => {
  const calls: Array<[string, Record<string, unknown>]> = [];
  const outcome = await resolveCartChoice('use_new', { dishId: 'D1', name: 'Noodles', oldQty: 2, newQty: 1 }, cart(1), async (name, args) => {
    calls.push([name, args]);
    return { isError: false, data: { items: cart(1).items, total: 120, confirmationId: 'C1', expiresAt: 'later', address: 'Home', errors: [], warnings: [], highValue: false } };
  });
  assert.deepEqual(calls.map(([name]) => name), ['preview_order']);
  assert.equal(outcome.preview?.total, 120);
});

test('Keep old quantity updates through MCP and previews the resulting cart', async () => {
  const calls: Array<[string, Record<string, unknown>]> = [];
  const outcome = await resolveCartChoice('keep_old', { dishId: 'D1', name: 'Noodles', oldQty: 2, newQty: 1 }, cart(1), async (name, args) => {
    calls.push([name, args]);
    if (name === 'update_cart_item') return { isError: false, data: cart(2) };
    return { isError: false, data: { items: cart(2).items, total: 240, confirmationId: 'C2', expiresAt: 'later', address: 'Home', errors: [], warnings: [], highValue: false } };
  });
  assert.deepEqual(calls, [['update_cart_item', { dishId: 'D1', qty: 2 }], ['preview_order', {}]]);
  assert.equal(outcome.preview?.total, 240);
});
