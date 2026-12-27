import type { Pool, PoolClient } from 'pg';
import type { Tx } from './service.ts';

/** Hosted Postgres (Neon) closes idle connections. Log it; never let it crash the server. */
export function guardPool(pool: Pool, log: (message: string) => void = console.error): Pool {
  const report = (err: Error) => log(`database connection error: ${err.message}`);
  pool.on('error', report);
  // Also covers a connection that drops while a request is holding it.
  pool.on('connect', (client: PoolClient) => {
    client.on('error', report);
  });
  return pool;
}

export function createTx(pool: Pool): Tx {
  return async fn => {
    const client = await pool.connect();
    let broken = false;
    try {
      await client.query('begin');
      const out = await fn(client);
      await client.query('commit');
      return out;
    } catch (error) {
      // Keep the original error, and discard a connection that cannot roll back.
      await client.query('rollback').catch(() => {
        broken = true;
      });
      throw error;
    } finally {
      client.release(broken);
    }
  };
}
