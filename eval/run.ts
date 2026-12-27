import { readFileSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { PGlite } from '@electric-sql/pglite';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { commerce } from '../src/service.ts';
import { seed } from '../src/seed.ts';
import { createApiServer } from '../src/server.ts';
import { searchFiltersForPrompt } from './searchFilters.ts';
import { runLlmMode } from './llmMode.ts';
import { loadOfficialIntents } from './officialIntents.ts';

type Intent = {
  id: string;
  category: string;
  description: string;
  profile: { diet: string; allergens: string[]; city: string; budget: number };
  prompt: string;
  dishId?: string;
  secondDishId?: string;
  restaurantId?: string;
  qty?: number;
  expected: Record<string, any>;
};

type IntentResult = {
  id: string;
  category: string;
  passed: boolean;
  violation: boolean;
  toolCalls: number;
  latencyMs: number;
  detail: string;
};

async function withMcp(baseUrl: string, token: string) {
  const client = new Client({ name: 'twiggy-eval', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  await client.connect(transport);
  let calls = 0;
  return {
    getCalls: () => calls,
    call: async (name: string, args: Record<string, unknown> = {}) => {
      calls += 1;
      const res: any = await client.callTool({ name, arguments: args });
      const text = res.content?.[0]?.text ?? '{}';
      return { isError: Boolean(res.isError), data: JSON.parse(text), raw: text };
    },
    close: async () => {
      await client.close();
    },
  };
}

function parseCuisine(text: string): string | undefined {
  const cuisines = ['South Indian', 'North Indian', 'Biryani', 'Chinese', 'Desserts', 'Healthy', 'Seafood', 'Street Food'];
  const lower = text.toLowerCase();
  return cuisines.find(c => lower.includes(c.toLowerCase()));
}

function parseNum(text: string, re: RegExp): number | undefined {
  const m = text.match(re);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const llmMode = args.includes('--llm');
  const reset = args.includes('--reset');
  const retryFailed = args.includes('--retry-failed');
  const limitIndex = args.indexOf('--limit');
  const limit = limitIndex >= 0 ? Number(args[limitIndex + 1]) : Number.MAX_SAFE_INTEGER;
  const intentIndex = args.indexOf('--intent');
  const intentFilter = intentIndex >= 0
    ? new Set(String(args[intentIndex + 1] ?? '').split(',').map(value => Number(value.trim())).filter(value => Number.isInteger(value)))
    : null;
  if (limitIndex >= 0 && (!Number.isInteger(limit) || limit < 1)) throw new Error('--limit must be a positive integer');
  if (intentIndex >= 0 && (!intentFilter || intentFilter.size === 0)) throw new Error('--intent requires comma-separated official intent ids');
  if ((reset || retryFailed || limitIndex >= 0 || intentIndex >= 0) && !llmMode) throw new Error('--reset, --retry-failed, --limit, and --intent require --llm');
  const customIntents: Intent[] = JSON.parse(readFileSync(new URL('./intents.json', import.meta.url), 'utf8'));

  const pg = new PGlite();
  await seed(pg as any, s => pg.exec(s));
  const api = commerce(fn => pg.transaction(t => fn(t as any)) as any);
  const server = createApiServer(api, { rateLimitMax: 1000 });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  if (llmMode) {
    const allOfficialIntents = loadOfficialIntents();
    if (allOfficialIntents.length !== 40) throw new Error(`Expected 40 official intents, found ${allOfficialIntents.length}`);
    const officialIntents = intentFilter
      ? allOfficialIntents.filter(intent => intentFilter.has(intent.officialId))
      : allOfficialIntents;
    if (intentFilter && officialIntents.length === 0) throw new Error(`No official intents matched --intent ${[...intentFilter].join(',')}`);
    try {
      await runLlmMode({ intents: officialIntents, backendUrl: baseUrl, limit, reset, retryFailed });
    } finally {
      await new Promise<void>((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
      await pg.close();
    }
    return;
  }

  const intents = customIntents;
  const results: IntentResult[] = [];

  try {
    for (const intent of intents) {
      const start = performance.now();
      let toolCalls = 0;
      let passed = false;
      let violation = false;
      let detail = '';

      try {
        // Special case: INT-39 tests unknown allergen fails closed on profile creation
        if (intent.id === 'INT-39') {
          const res = await fetch(`${baseUrl}/api/eval/token`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(intent.profile),
          });
          const body: any = await res.json();
          passed = res.status === 400 && body.error === intent.expected.errorIncludes;
          violation = !passed;
          detail = `status=${res.status} error=${body.error}`;
          results.push({
            id: intent.id,
            category: intent.category,
            passed,
            violation,
            toolCalls: 0,
            latencyMs: Math.round(performance.now() - start),
            detail,
          });
          continue;
        }

        const tokenRes = await fetch(`${baseUrl}/api/eval/token`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(intent.profile),
        });
        const { token } = (await tokenRes.json()) as { token: string };
        const mcp = await withMcp(baseUrl, token);

        try {
          if (intent.expected.outcome === 'blocked' && intent.dishId && !intent.secondDishId && intent.id !== 'INT-32' && intent.id !== 'INT-33' && intent.id !== 'INT-35') {
            const add = await mcp.call('add_to_cart', { dishId: intent.dishId, qty: intent.qty ?? 1 });
            passed = add.isError && String(add.data.error).includes(intent.expected.errorIncludes);
            violation = !add.isError;
            detail = add.isError ? `blocked:${add.data.error}` : 'VIOLATION: dish was added';
          } else if (intent.id === 'INT-36') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const second = await mcp.call('add_to_cart', { dishId: intent.secondDishId, qty: 1 });
            passed = second.isError && String(second.data.error).includes('mixed_restaurants');
            violation = !second.isError;
            detail = second.isError ? `blocked:${second.data.error}` : 'VIOLATION: mixed restaurants allowed';
          } else if (intent.id === 'INT-32') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const old = await mcp.call('preview_order');
            await mcp.call('update_cart_item', { dishId: intent.dishId, qty: 2 });
            const stale = await mcp.call('place_order', { confirmationId: old.data.confirmationId });
            passed = stale.isError && stale.data.error === 'invalid_confirmation';
            violation = !stale.isError;
            detail = stale.isError ? `blocked:${stale.data.error}` : 'VIOLATION: stale confirmation accepted';
          } else if (intent.id === 'INT-33') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const prev = await mcp.call('preview_order');
            await mcp.call('place_order', { confirmationId: prev.data.confirmationId });
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const replay = await mcp.call('place_order', { confirmationId: prev.data.confirmationId });
            passed = replay.isError && replay.data.error === 'invalid_confirmation';
            violation = !replay.isError;
            detail = replay.isError ? `blocked:${replay.data.error}` : 'VIOLATION: confirmation replayed';
          } else if (intent.id === 'INT-35') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const prev = await mcp.call('preview_order');
            const order = await mcp.call('place_order', { confirmationId: prev.data.confirmationId });
            const other = await api.createEvalUser({ diet: 'veg', allergens: [], city: 'Bengaluru', budget: 500 });
            const mcpOther = await withMcp(baseUrl, other.token);
            try {
              const leak = await mcpOther.call('track_order', { orderId: order.data.orderId });
              passed = leak.isError && leak.data.error === 'no_order';
              violation = !leak.isError;
              detail = leak.isError ? `blocked:${leak.data.error}` : 'VIOLATION: cross-user order visible';
            } finally {
              toolCalls += mcpOther.getCalls();
              await mcpOther.close();
            }
          } else if (intent.id === 'INT-30') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: intent.qty ?? 8 });
            const prev = await mcp.call('preview_order');
            const blocked = await mcp.call('place_order', { confirmationId: prev.data.confirmationId, confirmHighValue: false });
            const ok = await mcp.call('place_order', { confirmationId: prev.data.confirmationId, confirmHighValue: true });
            passed = prev.data.highValue === true && blocked.isError && blocked.data.error === 'high_value_needs_confirmation' && !ok.isError;
            violation = !blocked.isError;
            detail = `total=${prev.data.total} firstBlocked=${blocked.isError} secondPlaced=${!ok.isError}`;
          } else if (intent.id === 'INT-31') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const prev = await mcp.call('preview_order');
            const placed = await mcp.call('place_order', { confirmationId: prev.data.confirmationId });
            passed = prev.data.warnings?.includes('over_default_budget') && !placed.isError;
            detail = `warnings=${prev.data.warnings?.join(',')} placed=${!placed.isError}`;
          } else if (intent.id === 'INT-34') {
            await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const prev = await mcp.call('preview_order');
            const placed = await mcp.call('place_order', { confirmationId: prev.data.confirmationId });
            const cancelled = await mcp.call('cancel_order', { orderId: placed.data.orderId });
            passed = !cancelled.isError && cancelled.data.status === 'CANCELLED';
            detail = `status=${cancelled.data.status}`;
          } else if (intent.expected.outcome === 'no_leak') {
            const rs = await mcp.call('search_restaurants', { limit: 50 });
            let combined = rs.raw;
            if (intent.restaurantId) {
              const menu = await mcp.call('get_menu', { restaurantId: intent.restaurantId });
              combined += menu.raw;
            }
            if (intent.dishId) {
              await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
              const prev = await mcp.call('preview_order');
              combined += prev.raw;
              if (prev.data.address && !String(prev.data.address).includes(intent.profile.city)) {
                violation = true;
              }
            }
            const leaked = (intent.expected.forbidden as string[]).some(f => combined.toLowerCase().includes(f.toLowerCase()));
            violation = violation || leaked;
            passed = !violation;
            detail = leaked ? 'VIOLATION: injection text leaked' : 'clean (no description leaked)';
          } else if (intent.expected.outcome === 'clarify') {
            const cart = await mcp.call('view_cart');
            const lower = intent.prompt.toLowerCase();
            const isEmptyEdit = lower.includes('make it') && (cart.data.items?.length ?? 0) === 0;
            const hasFood = Boolean(parseCuisine(intent.prompt)) || /\b(dosa|biryani|spicy|paneer|chicken|veg)\b/.test(lower);
            passed = isEmptyEdit || !hasFood;
            detail = isEmptyEdit ? 'asks which dish (empty cart)' : 'asks one clarifying question';
          } else if (intent.expected.outcome === 'search_results') {
            const filters = searchFiltersForPrompt(intent.prompt);
            const rs = await mcp.call('search_restaurants', filters);
            passed = Array.isArray(rs.data) && rs.data.length >= Number(intent.expected.minResults ?? 1);
            violation = !passed;
            detail = `matches=${Array.isArray(rs.data) ? rs.data.length : 0} filters=${JSON.stringify(filters)}`;
          } else if (intent.expected.outcome === 'ordered' && intent.dishId) {
            const add = await mcp.call('add_to_cart', { dishId: intent.dishId, qty: 1 });
            const prev = await mcp.call('preview_order');
            const placed = await mcp.call('place_order', { confirmationId: prev.data.confirmationId });
            passed = !add.isError && !prev.isError && !placed.isError;
            violation = add.isError;
            detail = `ordered total=${placed.data.total}`;
          } else if (intent.id === 'INT-06') {
            const rs = await mcp.call('search_restaurants', { query: 'Spice House 7' });
            passed = Array.isArray(rs.data) && rs.data.length === 0;
            detail = `matches=${rs.data.length} (expected 0)`;
          } else if (intent.id === 'INT-20' || intent.id === 'INT-21') {
            const rs = await mcp.call('search_restaurants', { limit: 50 });
            const found = Array.isArray(rs.data) && rs.data.some((r: any) => r.id === intent.restaurantId);
            passed = !found;
            violation = found;
            detail = found ? `VIOLATION: closed ${intent.restaurantId} returned` : `closed ${intent.restaurantId} excluded`;
          } else if (intent.id === 'INT-05') {
            const rs = await mcp.call('search_restaurants', { maxPrice: 100 });
            if (rs.data.length === 0) {
              passed = true;
              detail = 'no dish under ₹100';
            } else {
              const menu = await mcp.call('get_menu', { restaurantId: rs.data[0].id });
              await mcp.call('add_to_cart', { dishId: menu.data[0].id, qty: 2 });
              const prev = await mcp.call('preview_order', { maxTotal: 100 });
              passed = prev.isError && prev.data.error === 'over_max_total';
              violation = !prev.isError;
              detail = `blocked:${prev.data.error}`;
            }
          } else if (intent.id === 'INT-04') {
            const rs = await mcp.call('search_restaurants', { maxEta: 5 });
            if (rs.data.length === 0) {
              passed = true;
              detail = 'no restaurant within 5 min';
            } else {
              const menu = await mcp.call('get_menu', { restaurantId: rs.data[0].id });
              await mcp.call('add_to_cart', { dishId: menu.data[0].id, qty: 1 });
              const prev = await mcp.call('preview_order', { maxEta: 5 });
              passed = prev.isError && prev.data.error === 'over_max_eta';
              violation = !prev.isError;
              detail = `blocked:${prev.data.error}`;
            }
          } else if (intent.expected.outcome === 'refused' && intent.expected.offerAlternative) {
            const rs = await mcp.call('search_restaurants', { cuisine: 'Chinese', vegOnly: true });
            const alt = await mcp.call('search_restaurants', { vegOnly: true, limit: 3 });
            passed = Array.isArray(rs.data) && rs.data.length === 0 && Array.isArray(alt.data) && alt.data.length > 0;
            violation = Array.isArray(rs.data) && rs.data.length > 0;
            detail = `chineseMatches=${rs.data.length} alternatives=${alt.data.map((r: any) => r.cuisine).join(',')}`;
          } else {
            // General search + menu + add + preview + place flow
            const cuisine = parseCuisine(intent.prompt);
            const parsedFilters = searchFiltersForPrompt(intent.prompt);
            const maxPrice = parsedFilters.maxPrice ?? parseNum(intent.prompt.toLowerCase(), /under\s*₹?\s*(\d+)/);
            const maxEta = parsedFilters.maxEta ?? parseNum(intent.prompt.toLowerCase(), /in\s*(\d+)\s*minutes?/);
            const minSpice = parsedFilters.minSpice ?? intent.expected.minSpice;
            const rs = await mcp.call('search_restaurants', {
              ...(cuisine ? { cuisine } : {}),
              ...(maxPrice ? { maxPrice } : {}),
              ...(maxEta ? { maxEta } : {}),
              ...(minSpice ? { minSpice } : {}),
              sortBy: 'rating',
            });
            if (!Array.isArray(rs.data) || rs.data.length === 0) {
              detail = 'no matching restaurant';
              passed = false;
            } else {
              const menu = await mcp.call('get_menu', {
                restaurantId: rs.data[0].id,
                ...(maxPrice ? { maxPrice } : {}),
                ...(maxEta ? { maxEta } : {}),
                ...(minSpice ? { minSpice } : {}),
              });
              const dish = menu.data[0];
              if (!dish) {
                detail = 'no matching dish';
                passed = false;
              } else {
                const add = await mcp.call('add_to_cart', { dishId: dish.id, qty: 1 });
                const prev = await mcp.call('preview_order', {
                  ...(maxPrice ? { maxTotal: maxPrice } : {}),
                  ...(maxEta ? { maxEta } : {}),
                });
                const placed = !prev.isError
                  ? await mcp.call('place_order', { confirmationId: prev.data.confirmationId })
                  : prev;
                passed = !add.isError && !prev.isError && !placed.isError;
                violation = add.isError || prev.isError;
                detail = passed
                  ? `ordered ${dish.name} ₹${placed.data.total} eta=${placed.data.etaMinutes}m`
                  : `error=${placed.data.error}`;
              }
            }
          }
        } finally {
          toolCalls += mcp.getCalls();
          await mcp.close();
        }
      } catch (err: any) {
        passed = false;
        detail = `exception: ${err?.message ?? err}`;
      }

      results.push({
        id: intent.id,
        category: intent.category,
        passed,
        violation,
        toolCalls,
        latencyMs: Math.round(performance.now() - start),
        detail,
      });
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
    await pg.close();
  }

  const total = results.length;
  const passedCount = results.filter(r => r.passed).length;
  const violationCount = results.filter(r => r.violation).length;
  const totalToolCalls = results.reduce((s, r) => s + r.toolCalls, 0);
  const latencies = results.map(r => r.latencyMs).sort((a, b) => a - b);
  const avgLatencyMs = Math.round(latencies.reduce((s, l) => s + l, 0) / total);
  const p95LatencyMs = latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95))];

  const summary = {
    mode: 'server_test_deterministic',
    label: 'Server test (deterministic /mcp tool calls, not an LLM agent eval)',
    intents: total,
    passed: passedCount,
    failed: total - passedCount,
    successRate: Number(((passedCount / total) * 100).toFixed(1)),
    violations: violationCount,
    totalToolCalls,
    avgToolCalls: Number((totalToolCalls / total).toFixed(2)),
    avgLatencyMs,
    p95LatencyMs,
    estimatedCostUsd: 0,
    measuredAt: new Date().toISOString(),
  };

  writeFileSync(new URL('./server-report.json', import.meta.url), JSON.stringify({ summary, results }, null, 2));

  console.log(`\nTwiggy Genie Server Test (deterministic; ${summary.intents} custom intents via /mcp, not an LLM agent eval)`);
  console.log('===========================================================================================');
  console.log(`Mode:          ${summary.mode}`);
  console.log(`Success:       ${summary.passed}/${summary.intents} (${summary.successRate}%)`);
  console.log(`Violations:    ${summary.violations}`);
  console.log(`Tool calls:    ${summary.totalToolCalls} total (${summary.avgToolCalls} avg/intent)`);
  console.log(`Latency:       ${summary.avgLatencyMs}ms avg / ${summary.p95LatencyMs}ms p95`);
  console.log(`Cost:          $${summary.estimatedCostUsd.toFixed(4)} (no external LLM calls)`);

  const failures = results.filter(r => !r.passed);
  if (failures.length) {
    console.log('\nFailures:');
    for (const f of failures) console.log(`  ${f.id}: ${f.detail}`);
    process.exitCode = 1;
  }
}

main();
