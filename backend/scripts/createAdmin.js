import bcrypt from 'bcryptjs';
import { pool, query } from '../src/config/db.js';
import '../src/config/env.js';

async function main() {
  const email = (process.env.ADMIN_EMAIL || 'admin@roadalerts.local').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const fullName = process.env.ADMIN_NAME || 'Road Alerts Administrator';

  const passwordHash = await bcrypt.hash(password, 12);

  await query(
    `INSERT INTO users (email, password_hash, full_name, role, approval_status, is_active)
     VALUES ($1, $2, $3, 'admin', 'approved', TRUE)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           role = 'admin',
           approval_status = 'approved',
           is_active = TRUE,
           updated_at = NOW()`,
    [email, passwordHash, fullName]
  );

  console.log(`Administrator ready: ${email}`);
  await pool?.end();
}

main().catch((err) => {
  console.error('Failed to bootstrap admin:', err.message);
  process.exit(1);
});
