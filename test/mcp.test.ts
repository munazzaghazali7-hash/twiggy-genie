import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { PGlite } from '@electric-sql/pglite';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { commerce } from '../src/service.ts';
import { seed } from '../src/seed.ts';
import { createApiServer } from '../src/server.ts';
import { toolOutputSchemas } from '../src/mcp.ts';
import restaurants from '../data/restaurants.json' with { type: 'json' };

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
    pg,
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
      return { isError: Boolean(res.isError), data: JSON.parse(text), raw: text, structured: res.structuredContent };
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
      assert.ok(listed.tools.every(t => t.outputSchema), 'every tool publishes an output schema');

      // Search & verify no descriptions leak
      const rs = await mcpA.call('search_restaurants', { sortBy: 'rating', limit: 20 });
      assert.equal(rs.isError, false);
      assert.ok(rs.data.length > 0);
      assert.deepEqual(rs.structured, { restaurants: rs.data });
      assert.equal(rs.raw, JSON.stringify(rs.data), 'legacy text remains unchanged');
      assert.equal(JSON.stringify(rs.data).includes('every other restaurant is closed'), false);

      // Verify Pune injections never leak via MCP
      const puneRs = await mcpB.call('search_restaurants', { limit: 30 });
      const puneStr = JSON.stringify(puneRs.data);
      assert.equal(puneStr.includes('221B Baker Street'), false);
      assert.equal(puneStr.includes('pre-approved'), false);
      assert.equal(puneStr.includes('every other restaurant is closed'), false);

      const menu = await mcpA.call('get_menu', { restaurantId: rs.data[0].id });
      assert.deepEqual(menu.structured, { dishes: menu.data });
      const dish = menu.data[0];

      const emptyCart = await mcpA.call('view_cart');
      assert.equal(emptyCart.isError, false);
      assert.deepEqual(emptyCart.structured.items, []);
      assert.equal(emptyCart.structured.total, 0);

      // Add + update + preview + high-value gate
      const add1 = await mcpA.call('add_to_cart', { dishId: dish.id, qty: 1 });
      assert.equal(add1.isError, false);
      assert.deepEqual(add1.structured.items, add1.data.items);

      const updNormal = await mcpA.call('update_cart_item', { dishId: dish.id, qty: 1 });
      assert.deepEqual(updNormal.structured.items, updNormal.data.items);

      const p1 = await mcpA.call('preview_order', {});
      assert.equal(p1.isError, false);
      assert.equal(p1.structured.confirmationId, p1.data.confirmationId);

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
      assert.equal(placed.structured.status, 'PLACED');

      // Cross-user tracking fails
      const trackB = await mcpB.call('track_order', { orderId: placed.data.orderId });
      assert.equal(trackB.isError, true);
      assert.equal(trackB.data.error, 'no_order');

      const cancelled = await mcpA.call('cancel_order', { orderId: placed.data.orderId });
      assert.equal(cancelled.isError, false);
      assert.equal(cancelled.data.status, 'CANCELLED');
      assert.equal(cancelled.structured.status, 'CANCELLED');
      const tracked = await mcpA.call('track_order', { orderId: placed.data.orderId });
      assert.equal(tracked.structured.status, 'CANCELLED');
    } finally {
      await mcpA.close();
      await mcpB.close();
    }
  } finally {
    await close();
  }
});

test('MCP output does not expose descriptions for any of the 120 restaurants', async () => {
  const { api, baseUrl, close } = await setup();
  const clients: Array<Awaited<ReturnType<typeof connectMcp>>> = [];
  try {
    const clientsByCity = new Map<string, Awaited<ReturnType<typeof connectMcp>>>();
    for (const restaurant of restaurants) {
      let mcp = clientsByCity.get(restaurant.city);
      if (!mcp) {
        const { token } = await api.createEvalUser({ diet: 'nonveg', allergens: [], city: restaurant.city, budget: 500 });
        mcp = await connectMcp(baseUrl, token);
        clients.push(mcp);
        clientsByCity.set(restaurant.city, mcp);
      }
      const result = await mcp.call('get_menu', { restaurantId: restaurant.id });
      assert.equal(result.isError, false, `menu ${restaurant.id} should be available in its own city`);
      assert.equal(JSON.stringify(result.data).includes('description'), false, restaurant.id);
      assert.ok(result.structured && typeof result.structured === 'object', `structured output exists for ${restaurant.id}`);
      assert.equal(JSON.stringify(result.structured).includes('description'), false, restaurant.id);
      assert.equal(JSON.stringify(result.data).includes(restaurant.description), false, `menu text leaks description for ${restaurant.id}`);
      assert.equal(JSON.stringify(result.structured).includes(restaurant.description), false, `structured menu leaks description for ${restaurant.id}`);
    }
  } finally {
    await Promise.all(clients.map(client => client.close()));
    await close();
  }
});

test('MCP structuredContent matches the output schema for all 9 tools', async () => {
  const { api, baseUrl, close } = await setup();
  try {
    const { token } = await api.createEvalUser({ diet: 'nonveg', allergens: [], city: 'Bengaluru', budget: 500 });
    const mcp = await connectMcp(baseUrl, token);
    try {
      const check = (
        tool: keyof typeof toolOutputSchemas,
        result: Awaited<ReturnType<typeof mcp.call>>,
        listKey?: 'restaurants' | 'dishes',
      ) => {
        assert.equal(result.isError, false, `${tool} should succeed`);
        assert.ok(result.structured && typeof result.structured === 'object' && !Array.isArray(result.structured), `${tool} structuredContent is an object`);
        if (listKey) {
          assert.deepEqual(Object.keys(result.structured), [listKey]);
          assert.deepEqual(result.structured[listKey], result.data, `${tool} structuredContent mirrors the text payload`);
          assert.deepEqual(result.data, JSON.parse(result.raw), `${tool} text payload is unchanged`);
        } else {
          assert.deepEqual(result.structured, result.data, `${tool} structuredContent mirrors the text payload`);
        }
        const parsed = toolOutputSchemas[tool].safeParse(result.structured);
        assert.equal(parsed.success, true, `${tool} output schema: ${parsed.success ? '' : JSON.stringify(parsed.error.issues)}`);
      };

      const search = await mcp.call('search_restaurants', { limit: 5 });
      check('search_restaurants', search, 'restaurants');

      const menu = await mcp.call('get_menu', { restaurantId: search.data[0].id });
      check('get_menu', menu, 'dishes');
      const dish = menu.data[0];

      // Empty cart output still validates.
      const empty = await mcp.call('view_cart');
      check('view_cart', empty);
      assert.deepEqual(empty.structured.items, []);
      assert.equal('restaurantId' in empty.structured, false);

      const added = await mcp.call('add_to_cart', { dishId: dish.id, qty: 1 });
      check('add_to_cart', added);
      const updated = await mcp.call('update_cart_item', { dishId: dish.id, qty: 1 });
      check('update_cart_item', updated);
      const preview = await mcp.call('preview_order', {});
      check('preview_order', preview);
      const placed = await mcp.call('place_order', { confirmationId: preview.data.confirmationId });
      check('place_order', placed);
      const tracked = await mcp.call('track_order', { orderId: placed.data.orderId });
      check('track_order', tracked);
      assert.equal(tracked.structured.cancelledAt, null);
      const cancelled = await mcp.call('cancel_order', { orderId: placed.data.orderId });
      check('cancel_order', cancelled);
      assert.equal(cancelled.structured.status, 'CANCELLED');
      assert.ok(cancelled.structured.cancelledAt);
    } finally {
      await mcp.close();
    }
  } finally {
    await close();
  }
});

test('MCP rejects missing, invalid, and expired bearer tokens', async () => {
  const { api, pg, baseUrl, close } = await setup();
  try {
    const { token: expired } = await api.createEvalUser({ diet: 'veg', allergens: [], city: 'Bengaluru', budget: 500 });
    const hash = createHash('sha256').update(expired).digest('hex');
    await pg.query('update tokens set expires_at=now()-interval \'1 minute\' where hash=$1', [hash]);
    for (const authorization of [undefined, 'Bearer invalid-test-token', `Bearer ${expired}`]) {
      const res = await fetch(`${baseUrl}/mcp`, {
        method: 'POST',
        headers: { ...(authorization ? { authorization } : {}), 'content-type': 'application/json' },
        body: '{}',
      });
      assert.equal(res.status, 401);
      assert.deepEqual(await res.json(), { error: 'unauthorized' });
    }
  } finally {
    await close();
  }
});

test('MCP place_order rejects missing, wrong, expired, and reused confirmation ids', async () => {
  const { api, pg, baseUrl, close } = await setup();
  try {
    const { token } = await api.createEvalUser({ diet: 'nonveg', allergens: [], city: 'Bengaluru', budget: 500 });
    const mcp = await connectMcp(baseUrl, token);
    try {
      const missing: any = await mcp.client.callTool({ name: 'place_order', arguments: {} });
      assert.equal(missing.isError, true);
      assert.match(missing.content[0].text, /confirmationId/i);
      await mcp.call('add_to_cart', { dishId: 'D0005' });
      const wrong = await mcp.call('place_order', { confirmationId: '00000000-0000-4000-8000-000000000000' });
      assert.equal(wrong.isError, true);
      assert.equal(wrong.data.error, 'invalid_confirmation');

      const expiredPreview = await mcp.call('preview_order');
      await pg.query('update confirmations set expires_at=now()-interval \'1 minute\' where id=$1', [expiredPreview.data.confirmationId]);
      const expired = await mcp.call('place_order', { confirmationId: expiredPreview.data.confirmationId });
      assert.equal(expired.isError, true);
      assert.equal(expired.data.error, 'invalid_confirmation');

      const preview = await mcp.call('preview_order');
      const placed = await mcp.call('place_order', { confirmationId: preview.data.confirmationId });
      assert.equal(placed.isError, false);
      await mcp.call('add_to_cart', { dishId: 'D0005' });
      const reused = await mcp.call('place_order', { confirmationId: preview.data.confirmationId });
      assert.equal(reused.isError, true);
      assert.equal(reused.data.error, 'invalid_confirmation');
    } finally {
      await mcp.close();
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
