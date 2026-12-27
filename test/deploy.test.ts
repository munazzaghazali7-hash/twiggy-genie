import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createTx, guardPool } from '../src/db.ts';
import { createApiServer } from '../src/server.ts';

test('a dropped database connection is logged, not thrown', () => {
  const pool = new EventEmitter();
  const logs: string[] = [];
  guardPool(pool as any, m => logs.push(m));
  const client = new EventEmitter();
  pool.emit('connect', client);
  pool.emit('error', new Error('idle drop'));
  client.emit('error', new Error('busy drop'));
  assert.deepEqual(logs, ['database connection error: idle drop', 'database connection error: busy drop']);
});

test('a failed rollback keeps the first error and discards the connection', async () => {
  let released: unknown;
  const client = {
    query: async (sql: string) => {
      if (sql === 'rollback') throw new Error('rollback failed');
    },
    release: (broken: boolean) => { released = broken; },
  };
  const tx = createTx({ connect: async () => client } as any);
  await assert.rejects(tx(async () => { throw new Error('first'); }), /first/);
  assert.equal(released, true);
});

async function statuses(headers: (i: number) => Record<string, string>) {
  const api = { createEvalUser: async () => ({ token: 't' }) } as any;
  const server = createApiServer(api, { rateLimitMax: 2 });
  await new Promise<void>(resolve => server.listen(0, resolve));
  const url = `http://127.0.0.1:${(server.address() as any).port}/api/eval/token`;
  const out: number[] = [];
  for (let i = 0; i < 3; i++) {
    out.push((await fetch(url, { method: 'POST', body: '{}', headers: headers(i) })).status);
  }
  server.close();
  return out;
}

test('a forged x-forwarded-for does not reset the rate limit', async () => {
  delete process.env.RENDER;
  assert.deepEqual(await statuses(i => ({ 'x-forwarded-for': `10.0.0.${i}` })), [200, 200, 429]);
});

test('on Render each cf-connecting-ip gets its own limit', async () => {
  process.env.RENDER = 'true';
  try {
    assert.deepEqual(await statuses(i => ({ 'cf-connecting-ip': `203.0.113.${i}` })), [200, 200, 200]);
    assert.deepEqual(
      await statuses(i => ({ 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': `10.0.0.${i}` })),
      [200, 200, 429],
    );
  } finally {
    delete process.env.RENDER;
  }
});
