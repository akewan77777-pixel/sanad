import { Pool } from 'pg';

const globalForPool = globalThis as unknown as { __c1pool?: Pool };

export const pool =
  globalForPool.__c1pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 4,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 12_000,
  });

if (!globalForPool.__c1pool) globalForPool.__c1pool = pool;

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool.query(text, params as never[]);
  return res.rows as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

export async function exec(text: string, params: unknown[] = []): Promise<number> {
  const res = await pool.query(text, params as never[]);
  return res.rowCount ?? 0;
}
