import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

async function loadActiveUser(userId) {
  const { rows } = await query(
    `SELECT u.id, u.email, u.full_name, u.phone, u.city, u.area, u.role,
            u.department_id, u.official_role, u.employee_badge_id,
            u.is_active, u.approval_status, d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.id = $1`,
    [userId]
  );
  return rows[0] || null;
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication token is required.' });
    }

    const payload = jwt.verify(token, env.jwtAccessSecret);
    const user = await loadActiveUser(payload.sub);

    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account has been deactivated by an administrator.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Access token expired.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
}

export async function optionalAuthenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return next();

    const payload = jwt.verify(token, env.jwtAccessSecret);
    const user = await loadActiveUser(payload.sub);
    if (user && user.is_active) {
      req.user = user;
    }
  } catch {
    // Public endpoint: ignore invalid/expired optional token
  }
  return next();
}
