import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, query } from '../src/config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(__dirname, '../../supabase/migrations');

async function main() {
  const { rows } = await query('SELECT NOW() AS connected_at');
  console.log('Connected to Supabase PostgreSQL at:', rows[0].connected_at);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    console.log(`Running migration: ${file}...`);
    await query(sql);
    console.log(`Completed: ${file}`);
  }

  await pool?.end();
}

main().catch(async (err) => {
  console.error('Migration failed:', err.code || '', err.message);
  await pool?.end();
  process.exit(1);
});
