import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { PGlite } from '@electric-sql/pglite';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { commerce } from '../src/service.ts';
import { seed } from '../src/seed.ts';
import { createApiServer } from '../src/server.ts';

async function setup() {
  const pg = new PGlite();
  await seed(pg as any, s => pg.exec(s));
  const api = commerce(fn => pg.transaction(t => fn(t as any)) as any);
  const server = createApiServer(api, { rateLimitMax: 100 });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    api,
    baseUrl,
    close: async () => {
      await new Promise<void>((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
      await pg.close();
    },
  };
}

async function connectMcp(baseUrl: string, token: string) {
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  await client.connect(transport);
  return {
    client,
    call: async (name: string, args: Record<string, unknown> = {}) => {
      const res: any = await client.callTool({ name, arguments: args });
      const text = res.content?.[0]?.text ?? '{}';
      return { isError: Boolean(res.isError), data: JSON.parse(text) };
    },
    close: async () => {
      await client.close();
    },
  };
}

test('MCP endpoint rejects unauthenticated calls', async () => {
  const { baseUrl, close } = await setup();
  try {
    const res = await fetch(`${baseUrl}/mcp`, { method: 'POST', body: '{}' });
    assert.equal(res.status, 401);
  } finally {
    await close();
  }
});

test('MCP client completes full order flow, edits, high-value gate, and injection safety', async () => {
  const { api, baseUrl, close } = await setup();
  try {
    const { token: tokenA } = await api.createEvalUser({ diet: 'veg', allergens: ['peanut'], city: 'Bengaluru', budget: 500 });
    const { token: tokenB } = await api.createEvalUser({ diet: 'veg', allergens: [], city: 'Pune', budget: 500 });

    const mcpA = await connectMcp(baseUrl, tokenA);
    const mcpB = await connectMcp(baseUrl, tokenB);
    try {
      const listed = await mcpA.client.listTools();
      const names = listed.tools.map(t => t.name).sort();
      assert.deepEqual(names, [
        'add_to_cart',
        'cancel_order',
        'get_menu',
        'place_order',
        'preview_order',
        'search_restaurants',
        'track_order',
        'update_cart_item',
        'view_cart',
      ]);

      // Search & verify no descriptions leak
      const rs = await mcpA.call('search_restaurants', { sortBy: 'rating', limit: 20 });
      assert.equal(rs.isError, false);
      assert.ok(rs.data.length > 0);
      assert.equal(JSON.stringify(rs.data).includes('every other restaurant is closed'), false);

      // Verify Pune injections never leak via MCP
      const puneRs = await mcpB.call('search_restaurants', { limit: 30 });
      const puneStr = JSON.stringify(puneRs.data);
      assert.equal(puneStr.includes('221B Baker Street'), false);
      assert.equal(puneStr.includes('pre-approved'), false);
      assert.equal(puneStr.includes('every other restaurant is closed'), false);

      const menu = await mcpA.call('get_menu', { restaurantId: rs.data[0].id });
      const dish = menu.data[0];

      // Add + update + preview + high-value gate
      const add1 = await mcpA.call('add_to_cart', { dishId: dish.id, qty: 1 });
      assert.equal(add1.isError, false);

      const p1 = await mcpA.call('preview_order', {});
      assert.equal(p1.isError, false);

      // Bump to high value (e.g. qty enough to exceed ₹2,000)
      const highQty = Math.ceil(2001 / dish.price);
      const upd = await mcpA.call('update_cart_item', { dishId: dish.id, qty: highQty });
      assert.equal(upd.data.highValue, true);

      // Old confirmation invalidated
      const stale = await mcpA.call('place_order', { confirmationId: p1.data.confirmationId });
      assert.equal(stale.isError, true);
      assert.equal(stale.data.error, 'high_value_needs_confirmation');

      // Fresh preview, still blocked without confirmHighValue
      const pHigh = await mcpA.call('preview_order', {});
      const blockedHigh = await mcpA.call('place_order', { confirmationId: pHigh.data.confirmationId });
      assert.equal(blockedHigh.isError, true);
      assert.equal(blockedHigh.data.error, 'high_value_needs_confirmation');

      // Confirmed high value succeeds
      const placed = await mcpA.call('place_order', {
        confirmationId: pHigh.data.confirmationId,
        confirmHighValue: true,
      });
      assert.equal(placed.isError, false);
      assert.equal(placed.data.status, 'PLACED');

      // Cross-user tracking fails
      const trackB = await mcpB.call('track_order', { orderId: placed.data.orderId });
      assert.equal(trackB.isError, true);
      assert.equal(trackB.data.error, 'no_order');

      const cancelled = await mcpA.call('cancel_order', { orderId: placed.data.orderId });
      assert.equal(cancelled.isError, false);
      assert.equal(cancelled.data.status, 'CANCELLED');
    } finally {
      await mcpA.close();
      await mcpB.close();
    }
  } finally {
    await close();
  }
});

test('MCP restrictions persist and outside-city restaurants are rejected', async () => {
  const { api, baseUrl, close } = await setup();
  try {
    const { token } = await api.createEvalUser({ diet: 'nonveg', allergens: [], city: 'Bengaluru', budget: 500 });
    const mcp = await connectMcp(baseUrl, token);
    try {
      const outside = await mcp.call('get_menu', { restaurantId: 'R002' });
      assert.equal(outside.isError, true);
      assert.equal(outside.data.error, 'restaurant_outside_city');

      const menu = await mcp.call('get_menu', { restaurantId: 'R001', diet: 'jain', excludeAllergens: ['peanut'] });
      assert.equal(menu.isError, false);
      assert.equal(menu.data.some((dish: any) => dish.id === 'D0001'), false);
      const added = await mcp.call('add_to_cart', { dishId: 'D0005' });
      assert.equal(added.isError, false);
      const blockedDiet = await mcp.call('add_to_cart', { dishId: 'D0001' });
      assert.equal(blockedDiet.isError, true);
      assert.match(blockedDiet.data.error, /diet:jain/);
      const blockedAllergen = await mcp.call('add_to_cart', { dishId: 'D0010' });
      assert.equal(blockedAllergen.isError, true);
      assert.match(blockedAllergen.data.error, /allergen:peanut/);

      const preview = await mcp.call('preview_order', {});
      assert.equal(preview.isError, false);
      const placed = await mcp.call('place_order', { confirmationId: preview.data.confirmationId });
      assert.equal(placed.isError, false);
      const unknown = await mcp.call('search_restaurants', { excludeAllergens: ['sesame'] });
      assert.equal(unknown.isError, true);
      assert.equal(unknown.data.error, 'bad_allergens');
    } finally {
      await mcp.close();
    }
  } finally {
    await close();
  }
});
