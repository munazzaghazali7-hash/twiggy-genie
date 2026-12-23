import { readFileSync } from 'node:fs';
import type { Db } from './service.ts';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

export async function seed(db: Db, exec: (sql: string) => Promise<unknown>) {
  await exec(read('db/schema.sql'));
  for (const t of ['restaurants', 'dishes']) {
    await db.query(
      `insert into ${t} select * from json_populate_recordset(null::${t}, $1) on conflict (id) do nothing`,
      [read(`data/${t}.json`)],
    );
  }
}

if (process.argv[1]?.endsWith('seed.ts')) {
  const { default: pg } = await import('pg');
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
  }
  const c = new pg.Client(process.env.DATABASE_URL);
  await c.connect();
  try {
    await c.query('begin');
    await seed(c, s => c.query(s));
    await c.query('commit');
    console.log('Seed completed.');
  } catch (err) {
    await c.query('rollback');
    throw err;
  } finally {
    await c.end();
  }
}
