import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { PGlite } from '@electric-sql/pglite';
import { commerce } from '../src/service.ts';
import { seed } from '../src/seed.ts';
import { createApiServer } from '../src/server.ts';

async function startTestServer(rateLimitMax: number | null = 50) {
  const pg = new PGlite();
  await seed(pg as any, s => pg.exec(s));
  const api = commerce(fn => pg.transaction(t => fn(t as any)) as any);
  const server = createApiServer(api, { ...(rateLimitMax === null ? {} : { rateLimitMax }), rateLimitWindowMs: 60_000 });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: async () => {
      await new Promise<void>((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
      await pg.close();
    },
  };
}

test('signup, login, profile isolation, and REST lifecycle', async () => {
  const { baseUrl, close } = await startTestServer();
  try {
    const req = async (path: string, init: RequestInit = {}, token?: string) => {
      const res = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(init.headers ?? {}),
        },
      });
      const json = await res.json();
      return { status: res.status, json };
    };

    // Unauth rejected
    assert.equal((await req('/api/profile')).status, 401);
    assert.equal((await req('/api/cart')).status, 401);

    const upA = await req('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'Alice@Example.com',
        password: 'password123',
        diet: 'veg',
        allergens: ['peanut'],
        city: 'Bengaluru',
        address: '12 MG Road',
        budget: 500,
      }),
    });
    assert.equal(upA.status, 201);
    assert.equal(upA.json.user.email, 'alice@example.com');
    assert.equal('password_hash' in upA.json.user, false);
    const tokenA = upA.json.token;

    const dup = await req('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@example.com', password: 'password123', city: 'Bengaluru' }),
    });
    assert.equal(dup.status, 409);

    // Wrong password rejected
    const badLogin = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@example.com', password: 'wrongpassword' }),
    });
    assert.equal(badLogin.status, 401);

    // Valid login works
    const okLogin = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alice@example.com', password: 'password123' }),
    });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.json.token);

    const upB = await req('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: 'bob@example.com',
        password: 'password456',
        diet: 'nonveg',
        allergens: [],
        city: 'Pune',
        address: '5 FC Road',
        budget: 1000,
      }),
    });
    assert.equal(upB.status, 201);
    const tokenB = upB.json.token;

    // Search + menu + no descriptions returned
    const search = await req('/api/restaurants?cuisine=South%20Indian', {}, tokenA);
    assert.equal(search.status, 200);
    assert.ok(search.json.length > 0);
    assert.equal('description' in search.json[0], false);

    // Unknown restaurant check
    const rMissing = await req('/api/restaurants?query=Spice%20House%207', {}, tokenA);
    assert.equal(rMissing.status, 200);
    assert.equal(rMissing.json.length, 0);

    // Chinese veg soy-free check
    const pSoy = await req('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email: 'soy@example.com', password: 'password789', diet: 'veg', allergens: ['soy'], city: 'Bengaluru' }),
    });
    const soyChinese = await req('/api/restaurants?cuisine=Chinese', {}, pSoy.json.token);
    assert.equal(soyChinese.json.length, 0);

    // Cart add + maxEta enforced in preview
    const menu = await req(`/api/restaurants/${search.json[0].id}/menu`, {}, tokenA);
    assert.ok(menu.json.length > 0);
    const dish = menu.json[0];
    const added = await req('/api/cart/items', { method: 'POST', body: JSON.stringify({ dishId: dish.id, qty: 1 }) }, tokenA);
    assert.equal(added.status, 200);
    assert.equal(added.json.items[0].qty, 1);

    // User B cannot see user A's cart
    const cartB = await req('/api/cart', {}, tokenB);
    assert.equal(cartB.json.items.length, 0);

    // Preview with impossible maxEta fails
    const badEta = await req('/api/orders/preview', { method: 'POST', body: JSON.stringify({ maxEta: 1 }) }, tokenA);
    assert.equal(badEta.status, 400);
    assert.equal(badEta.json.error, 'over_max_eta');

    // Valid preview + place + isolate from B
    const preview = await req('/api/orders/preview', { method: 'POST', body: JSON.stringify({}) }, tokenA);
    assert.equal(preview.status, 200);
    const order = await req('/api/orders', { method: 'POST', body: JSON.stringify({ confirmationId: preview.json.confirmationId }) }, tokenA);
    assert.equal(order.status, 201);

    // B cannot track or cancel A's order
    assert.equal((await req(`/api/orders/${order.json.orderId}`, {}, tokenB)).status, 404);
    assert.equal((await req(`/api/orders/${order.json.orderId}/cancel`, { method: 'POST' }, tokenB)).status, 404);

    // Logout revokes token
    await req('/api/auth/logout', { method: 'POST' }, tokenA);
    assert.equal((await req('/api/profile', {}, tokenA)).status, 401);
  } finally {
    await close();
  }
});

test('rate limits eval token endpoint', async () => {
  const { baseUrl, close } = await startTestServer(3);
  try {
    const body = JSON.stringify({ diet: 'veg', allergens: [], city: 'Bengaluru', budget: 500 });
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = await fetch(`${baseUrl}/api/eval/token`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses, [200, 200, 200, 429]);
  } finally {
    await close();
  }
});

test('uses TOKEN_RATE_LIMIT_MAX when no rate limit option is supplied', async () => {
  const previousMax = process.env.TOKEN_RATE_LIMIT_MAX;
  process.env.TOKEN_RATE_LIMIT_MAX = '1';
  const { baseUrl, close } = await startTestServer(null);
  try {
    const body = JSON.stringify({ diet: 'veg', allergens: [], city: 'Bengaluru', budget: 500 });
    const request = () => fetch(`${baseUrl}/api/eval/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    assert.equal((await request()).status, 200);
    assert.equal((await request()).status, 429);
  } finally {
    await close();
    if (previousMax === undefined) delete process.env.TOKEN_RATE_LIMIT_MAX;
    else process.env.TOKEN_RATE_LIMIT_MAX = previousMax;
  }
});
