import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { commerce } from '../src/service.ts';
import { seed } from '../src/seed.ts';

async function setup() {
  const pg = new PGlite();
  await seed(pg as any, s => pg.exec(s));
  const api = commerce(fn => pg.transaction(t => fn(t as any)) as any);
  const user = async (diet = 'nonveg', city = 'Bengaluru') =>
    api.userFromToken((await api.createEvalUser({ diet, allergens: [], city, budget: 500 })).token);
  return { pg, api, user };
}

test('menu and add reject dishes from a restaurant outside the user city', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await assert.rejects(api.getMenu(uid, 'R002'), /restaurant_outside_city/);
    await assert.rejects(api.addToCart(uid, 'D0031'), /restaurant_outside_city/);
  } finally {
    await pg.close();
  }
});

test('city changes reject update, preview, and place for an existing full cart', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await api.addToCart(uid, 'D0005');
    const beforeCityChange = await api.previewOrder(uid);
    await api.updateProfile(uid, { city: 'Mumbai' });
    await assert.rejects(api.setCartItem(uid, 'D0005', 2), /restaurant_outside_city/);
    await assert.rejects(api.previewOrder(uid), /restaurant_outside_city/);
    await assert.rejects(api.placeOrder(uid, beforeCityChange.confirmationId), /restaurant_outside_city/);
  } finally {
    await pg.close();
  }
});

test('spoken diet and allergens persist across omitted restrictions and clear with the cart', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await api.getMenu(uid, 'R001', { diet: 'jain', excludeAllergens: ['peanut'] });
    await api.addToCart(uid, 'D0005');
    await assert.rejects(api.addToCart(uid, 'D0001'), /diet:jain/);
    await assert.rejects(api.addToCart(uid, 'D0010'), /allergen:peanut/);
    await api.clearCart(uid);
    await api.addToCart(uid, 'D0001');
    await api.addToCart(uid, 'D0010');
  } finally {
    await pg.close();
  }
});

test('preview restrictions tighten profile, persist to place, fingerprint, and clear after order', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await api.addToCart(uid, 'D0005');
    const oldPreview = await api.previewOrder(uid);
    await api.getMenu(uid, 'R001', { diet: 'jain', excludeAllergens: ['peanut'] });
    await assert.rejects(api.placeOrder(uid, oldPreview.confirmationId), /invalid_confirmation/);
    await assert.rejects(api.addToCart(uid, 'D0001'), /diet:jain/);
    const fresh = await api.previewOrder(uid);
    await api.placeOrder(uid, fresh.confirmationId);
    await api.addToCart(uid, 'D0001');
  } finally {
    await pg.close();
  }
});

test('unknown spoken allergen names fail closed', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await assert.rejects(api.searchRestaurants(uid, { excludeAllergens: ['sesame'] }), /bad_allergens/);
  } finally {
    await pg.close();
  }
});

test('add and preview accept optional restrictions and keep them for later calls', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await api.addToCart(uid, 'D0005', 1, { diet: 'jain' });
    await api.previewOrder(uid, { excludeAllergens: ['peanut'] });
    await assert.rejects(api.addToCart(uid, 'D0001'), /diet:jain/);
    await assert.rejects(api.addToCart(uid, 'D0010'), /allergen:peanut/);
  } finally {
    await pg.close();
  }
});

test('an existing database gains the restrictions table safely', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user();
    await pg.exec('drop table cart_restrictions');
    await api.searchRestaurants(uid, { diet: 'jain' });
    await api.addToCart(uid, 'D0005');
    await assert.rejects(api.addToCart(uid, 'D0001'), /diet:jain/);
  } finally {
    await pg.close();
  }
});

test('a veg spoken restriction cannot loosen a jain profile', async () => {
  const { api, user, pg } = await setup();
  try {
    const uid = await user('jain');
    const menu = await api.getMenu(uid, 'R001', { diet: 'veg' });
    assert.equal(menu.some(dish => dish.id === 'D0001'), false);
  } finally {
    await pg.close();
  }
});
