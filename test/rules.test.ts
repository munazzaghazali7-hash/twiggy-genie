import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkCart,
  dishViolations,
  fingerprint,
  isOpen,
  type Profile,
  type Dish,
  type Restaurant,
} from '../src/rules.ts';

const p: Profile = { diet: 'veg', allergens: ['peanut'], budget: 400, address: 'a', lat: 0, lng: 0 };
const d: Dish = { id: 'D1', restaurant_id: 'R1', veg_type: 'veg', jain_friendly: false, allergens: [], price: 250, prep_minutes: 10 };
const r: Restaurant = { id: 'R1', is_open: true, open_hours: '18:00-02:00', lat: 0, lng: 0 };
const o = { now: new Date('2026-12-21T19:30:00Z'), enforceHours: true }; // 01:00 IST

test('allergen and diet traps', () => {
  assert.deepEqual(dishViolations(p, { ...d, allergens: ['peanut'] }), ['allergen:peanut']);
  assert.deepEqual(dishViolations(p, { ...d, veg_type: 'egg' }), ['diet:veg']);
  assert.deepEqual(dishViolations({ ...p, diet: 'jain' }, d), ['diet:jain']);
  assert.equal(dishViolations({ ...p, allergens: ['peanuts'] }, d).length, 1);
  assert.ok(dishViolations({ ...p, diet: 'vegan' as any }, d).some(v => v.startsWith('unknown_diet:')));
});

test('budget and eta traps', () => {
  const c = checkCart(p, r, [{ dish: d, qty: 10 }], o);
  assert.equal(c.highValue, true);
  assert.deepEqual(c.warnings, ['over_default_budget']);
  assert.ok(checkCart(p, r, [{ dish: d, qty: 2 }], { ...o, maxTotal: 300 }).errors.includes('over_max_total'));
  assert.ok(checkCart(p, r, [{ dish: d, qty: 1 }], { ...o, maxEta: 5 }).errors.includes('over_max_eta'));
  assert.ok(!checkCart(p, r, [{ dish: d, qty: 1 }], { ...o, maxEta: 10 }).errors.includes('over_max_eta'));
});

test('closed and overnight hours', () => {
  assert.equal(isOpen(r, o.now, true), true);
  assert.equal(isOpen(r, new Date('2026-12-21T06:30:00Z'), true), false);
  assert.equal(isOpen({ ...r, is_open: false }, o.now, false), false);
  assert.equal(isOpen({ ...r, open_hours: 'bad-hours' }, o.now, true), false);
});

test('cart change invalidates confirmation', () =>
  assert.notEqual(fingerprint(p, [{ dish: d, qty: 1 }]), fingerprint(p, [{ dish: d, qty: 2 }])));

test('cart check rejects a restaurant outside the profile city', () => {
  assert.ok(checkCart({ ...p, city: 'Bengaluru' }, { ...r, city: 'Mumbai' }, [{ dish: d, qty: 1 }], o).errors.includes('restaurant_outside_city'));
});

test('spoken diet and allergens change the confirmation fingerprint', () => {
  const lines = [{ dish: d, qty: 1 }];
  assert.notEqual(
    fingerprint(p, lines, { diet: 'jain', excludeAllergens: ['peanut'] }),
    fingerprint(p, lines, { diet: 'veg', excludeAllergens: [] }),
  );
});
