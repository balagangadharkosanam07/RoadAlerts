import dns from 'node:dns';
import pg from 'pg';
import { env } from './env.js';

// Prefer IPv4 when resolving database hosts on platforms without IPv6 routing (e.g., Render)
dns.setDefaultResultOrder('ipv4first');

const { Pool } = pg;

export const pool = env.databaseUrl
  ? new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false }
    })
  : null;

export function assertDbConfigured() {
  if (!pool) {
    const err = new Error(
      'Database is not configured. Set DATABASE_URL in backend/.env to connect to Supabase PostgreSQL.'
    );
    err.status = 503;
    throw err;
  }
}

export async function query(text, params = []) {
  assertDbConfigured();
  return pool.query(text, params);
}

export async function withTransaction(callback) {
  assertDbConfigured();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
