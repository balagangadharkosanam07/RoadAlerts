import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';
import { logAudit } from '../services/auditService.js';
import { notifyRole } from '../services/notificationService.js';

const router = express.Router();

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessTtl }
  );
}

function setRefreshCookie(res, rawToken) {
  res.cookie('ra_refresh', rawToken, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    maxAge: env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000
  });
}

async function issueSessionTokens(user, res, dbClient = null) {
  const accessToken = signAccessToken(user);
  const rawRefresh = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000);
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;

  await exec(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, hashToken(rawRefresh), expiresAt]
  );

  setRefreshCookie(res, rawRefresh);
  return accessToken;
}

function sanitizeUser(row) {
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    city: row.city || 'Vijayawada',
    area: row.area || null,
    role: row.role,
    department_id: row.department_id,
    department_name: row.department_name || null,
    official_role: row.official_role || null,
    employee_badge_id: row.employee_badge_id || null,
    is_active: row.is_active,
    approval_status: row.approval_status,
    created_at: row.created_at
  };
}

// Citizen Registration
router.post('/register/citizen', async (req, res, next) => {
  try {
    const { email, password, full_name, phone, city = 'Vijayawada', area } = req.body;
    if (!email?.trim() || !password || password.length < 8 || !full_name?.trim() || !area?.trim()) {
      return res.status(400).json({
        error: 'Full name, email, area/locality, and password (minimum 8 characters) are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { rows: existing } = await query('SELECT id FROM users WHERE email = $1', [
      normalizedEmail
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO users (email, password_hash, full_name, phone, city, area, role, approval_status)
         VALUES ($1, $2, $3, $4, $5, $6, 'citizen', 'approved')
         RETURNING *`,
        [
          normalizedEmail,
          passwordHash,
          full_name.trim(),
          phone?.trim() || null,
          city?.trim() || 'Vijayawada',
          area.trim()
        ]
      );
      const created = rows[0];
      await client.query(`INSERT INTO user_settings (user_id) VALUES ($1)`, [created.id]);
      await logAudit(
        {
          actorId: created.id,
          actorRole: 'citizen',
          action: 'USER_REGISTERED',
          targetType: 'user',
          targetId: created.id,
          newStatus: 'approved'
        },
        client
      );
      return created;
    });

    const accessToken = await issueSessionTokens(user, res);
    return res.status(201).json({ accessToken, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

// Government Official Registration (Requires Admin Approval)
router.post('/register/official', async (req, res, next) => {
  try {
    const {
      email,
      password,
      full_name,
      phone,
      city = 'Vijayawada',
      area,
      department_id,
      employee_badge_id,
      official_role
    } = req.body;

    if (
      !email?.trim() ||
      !password ||
      password.length < 8 ||
      !full_name?.trim() ||
      !area?.trim() ||
      !department_id ||
      !employee_badge_id?.trim() ||
      !official_role?.trim()
    ) {
      return res.status(400).json({
        error:
          'Full name, email, area/locality, password (8+ chars), department, official role, and employee/badge ID are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { rows: existing } = await query('SELECT id FROM users WHERE email = $1', [
      normalizedEmail
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const { rows: deptRows } = await query(
      'SELECT id, name FROM departments WHERE id = $1 AND is_active = TRUE',
      [department_id]
    );
    if (deptRows.length === 0) {
      return res.status(400).json({ error: 'Selected department is invalid or inactive.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO users (
           email, password_hash, full_name, phone, city, area,
           role, department_id, official_role, employee_badge_id, approval_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'official', $7, $8, $9, 'pending')
         RETURNING *`,
        [
          normalizedEmail,
          passwordHash,
          full_name.trim(),
          phone?.trim() || null,
          city?.trim() || 'Vijayawada',
          area.trim(),
          department_id,
          official_role.trim(),
          employee_badge_id.trim()
        ]
      );
      const created = rows[0];

      await client.query(`INSERT INTO user_settings (user_id) VALUES ($1)`, [created.id]);

      await client.query(
        `INSERT INTO official_registration_requests (user_id, department_id, employee_badge_id, official_role)
         VALUES ($1, $2, $3, $4)`,
        [created.id, department_id, employee_badge_id.trim(), official_role.trim()]
      );

      await notifyRole(
        'admin',
        {
          title: 'New Government Official Registration Request',
          message: `${created.full_name} (${deptRows[0].name}) requested official account approval.`,
          type: 'official_approval_request'
        },
        client
      );

      await logAudit(
        {
          actorId: created.id,
          actorRole: 'official',
          action: 'OFFICIAL_REGISTRATION_REQUESTED',
          targetType: 'user',
          targetId: created.id,
          newStatus: 'pending',
          metadata: { department: deptRows[0].name }
        },
        client
      );

      return created;
    });

    return res.status(201).json({
      message:
        'Registration submitted. Your government official account is pending Administrator verification.',
      user: sanitizeUser({ ...user, department_name: deptRows[0].name })
    });
  } catch (err) {
    return next(err);
  }
});

// Citizen & Government Official Login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const { rows } = await query(
      `SELECT u.*, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.email = $1`,
      [email.trim().toLowerCase()]
    );
    const user = rows[0];
    if (!user || user.role === 'admin') {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated.' });
    }

    if (user.role === 'official' && user.approval_status !== 'approved') {
      return res.status(403).json({
        error:
          user.approval_status === 'pending'
            ? 'Your official account is awaiting Administrator approval.'
            : 'Your official account application was rejected.'
      });
    }

    const accessToken = await issueSessionTokens(user, res);
    return res.json({ accessToken, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

// Separate Administrator Login Route
router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Administrator email and password are required.' });
    }

    const { rows } = await query(
      `SELECT * FROM users WHERE email = $1 AND role = 'admin'`,
      [email.trim().toLowerCase()]
    );
    const admin = rows[0];
    if (!admin) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid || !admin.is_active) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const accessToken = await issueSessionTokens(admin, res);
    await logAudit({
      actorId: admin.id,
      actorRole: 'admin',
      action: 'ADMIN_LOGIN',
      targetType: 'user',
      targetId: admin.id
    });

    return res.json({ accessToken, user: sanitizeUser(admin) });
  } catch (err) {
    return next(err);
  }
});

// Refresh Access Token via HTTP-only Cookie
router.post('/refresh', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.ra_refresh;
    if (!rawRefresh) {
      return res.status(401).json({ error: 'No refresh token cookie present.' });
    }

    const tokenHash = hashToken(rawRefresh);
    const result = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT rt.*, u.id AS uid, u.email, u.full_name, u.phone, u.city, u.area,
                u.role, u.department_id, u.official_role, u.employee_badge_id,
                u.is_active, u.approval_status, u.created_at, d.name AS department_name
         FROM refresh_tokens rt
         JOIN users u ON u.id = rt.user_id
         LEFT JOIN departments d ON d.id = u.department_id
         WHERE rt.token_hash = $1
         FOR UPDATE OF rt`,
        [tokenHash]
      );

      const record = rows[0];
      if (!record || record.revoked_at || new Date(record.expires_at) <= new Date()) {
        return { errorStatus: 401, error: 'Refresh token is invalid or expired.' };
      }
      if (!record.is_active) {
        return { errorStatus: 403, error: 'Account deactivated.' };
      }

      await client.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [record.id]);
      const userObj = {
        id: record.uid,
        email: record.email,
        full_name: record.full_name,
        phone: record.phone,
        city: record.city,
        area: record.area,
        role: record.role,
        department_id: record.department_id,
        department_name: record.department_name,
        official_role: record.official_role,
        employee_badge_id: record.employee_badge_id,
        is_active: record.is_active,
        approval_status: record.approval_status,
        created_at: record.created_at
      };
      const accessToken = await issueSessionTokens(userObj, res, client);
      return { accessToken, user: sanitizeUser(userObj) };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ error: result.error });
    }
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Logout
router.post('/logout', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.ra_refresh;
    if (rawRefresh) {
      await query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1', [
        hashToken(rawRefresh)
      ]);
    }
    res.clearCookie('ra_refresh', {
      httpOnly: true,
      secure: env.isProd,
      sameSite: env.isProd ? 'none' : 'lax',
      path: '/api/v1/auth'
    });
    return res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const { rows } = await query('SELECT id FROM users WHERE email = $1 AND is_active = TRUE', [
      email.trim().toLowerCase()
    ]);

    let devResetToken = null;
    if (rows[0]) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [rows[0].id, hashToken(rawToken), expiresAt]
      );
      if (!env.isProd) {
        devResetToken = rawToken;
      }
    }

    return res.json({
      message: 'If an active account matches that email, a password reset link has been issued.',
      ...(devResetToken ? { devResetToken } : {})
    });
  } catch (err) {
    return next(err);
  }
});

// Reset Password
router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, new_password } = req.body;
    if (!token || !new_password || new_password.length < 8) {
      return res.status(400).json({
        error: 'Valid reset token and new password (minimum 8 characters) are required.'
      });
    }

    const tokenHash = hashToken(token);
    const { rows } = await query(
      `SELECT * FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()`,
      [tokenHash]
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    }

    const passwordHash = await bcrypt.hash(new_password, 12);
    await withTransaction(async (client) => {
      await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
        passwordHash,
        rows[0].user_id
      ]);
      await client.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [
        rows[0].id
      ]);
      await client.query(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
        [rows[0].user_id]
      );
    });

    return res.json({ message: 'Password updated successfully. You may now log in.' });
  } catch (err) {
    return next(err);
  }
});

// Current User & Profile Management
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { rows: settings } = await query(
      'SELECT in_app_alerts, nearby_radius_km FROM user_settings WHERE user_id = $1',
      [req.user.id]
    );
    return res.json({
      user: req.user,
      settings: settings[0] || { in_app_alerts: true, nearby_radius_km: 10 }
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/me', authenticate, async (req, res, next) => {
  try {
    const { full_name, phone, city, area, in_app_alerts, nearby_radius_km } = req.body;
    await withTransaction(async (client) => {
      if (full_name?.trim()) {
        await client.query(
          `UPDATE users
           SET full_name = $1,
               phone = $2,
               city = COALESCE($3, city),
               area = COALESCE($4, area),
               updated_at = NOW()
           WHERE id = $5`,
          [
            full_name.trim(),
            phone?.trim() || null,
            city?.trim() || null,
            area?.trim() || null,
            req.user.id
          ]
        );
      }
      if (in_app_alerts !== undefined || nearby_radius_km !== undefined) {
        await client.query(
          `INSERT INTO user_settings (user_id, in_app_alerts, nearby_radius_km, updated_at)
           VALUES ($1, COALESCE($2, TRUE), COALESCE($3, 10), NOW())
           ON CONFLICT (user_id) DO UPDATE
             SET in_app_alerts = COALESCE($2, user_settings.in_app_alerts),
                 nearby_radius_km = COALESCE($3, user_settings.nearby_radius_km),
                 updated_at = NOW()`,
          [
            req.user.id,
            typeof in_app_alerts === 'boolean' ? in_app_alerts : null,
            nearby_radius_km ? Number(nearby_radius_km) : null
          ]
        );
      }
    });

    const { rows } = await query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.city, u.area, u.role,
              u.department_id, u.official_role, u.employee_badge_id,
              u.is_active, u.approval_status, d.name AS department_name
       FROM users u LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    return res.json({ user: rows[0] });
  } catch (err) {
    return next(err);
  }
});

export default router;
