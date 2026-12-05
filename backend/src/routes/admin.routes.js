import express from 'express';
import { query, withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';
import { requireRole } from '../middleware/requireRole.js';
import { logAudit } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

// Dashboard Overview Statistics
router.get('/stats', async (_req, res, next) => {
  try {
    const [alertsRes, usersRes, pendingRes, iotRes] = await Promise.all([
      query(`SELECT source_type, status, COUNT(*)::int AS count FROM alerts GROUP BY source_type, status`),
      query(`SELECT role, is_active, COUNT(*)::int AS count FROM users GROUP BY role, is_active`),
      query(`SELECT COUNT(*)::int AS count FROM official_registration_requests WHERE status = 'pending'`),
      query(`SELECT status, COUNT(*)::int AS count FROM iot_devices GROUP BY status`)
    ]);

    return res.json({
      alertBreakdown: alertsRes.rows,
      userBreakdown: usersRes.rows,
      pendingOfficialRequests: pendingRes.rows[0]?.count || 0,
      iotBreakdown: iotRes.rows
    });
  } catch (err) {
    return next(err);
  }
});

// List Users (Citizens / Officials)
router.get('/users', async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const searchPattern = search?.trim() ? `%${search.trim()}%` : null;
    const { rows } = await query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.city, u.area,
              u.role, u.department_id, d.name AS department_name,
              u.official_role, u.employee_badge_id,
              u.is_active, u.approval_status, u.created_at
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE ($1::text IS NULL OR u.role = $1)
         AND (
           $2::text IS NULL OR
           u.full_name ILIKE $2 OR
           u.email ILIKE $2 OR
           COALESCE(u.area, '') ILIKE $2 OR
           COALESCE(u.official_role, '') ILIKE $2 OR
           COALESCE(d.name, '') ILIKE $2
         )
       ORDER BY u.created_at DESC`,
      [role || null, searchPattern]
    );
    return res.json({ users: rows });
  } catch (err) {
    return next(err);
  }
});

// Activate / Deactivate User
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ error: 'is_active boolean is required.' });
    }
    if (req.params.id === req.user.id && !is_active) {
      return res.status(400).json({ error: 'Administrators cannot deactivate their own account.' });
    }

    const { rows } = await query(
      `UPDATE users SET is_active = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, email, full_name, role, is_active, approval_status`,
      [is_active, req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: 'admin',
      action: is_active ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      targetType: 'user',
      targetId: req.params.id,
      newStatus: is_active ? 'active' : 'deactivated'
    });

    return res.json({ user: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// Official Registration Requests
router.get('/official-requests', async (req, res, next) => {
  try {
    const { status = 'pending' } = req.query;
    const { rows } = await query(
      `SELECT r.*, u.email, u.full_name, u.phone, u.city, u.area, d.name AS department_name
       FROM official_registration_requests r
       JOIN users u ON u.id = r.user_id
       JOIN departments d ON d.id = r.department_id
       WHERE ($1 = 'all' OR r.status = $1)
       ORDER BY r.created_at DESC`,
      [status]
    );
    return res.json({ requests: rows });
  } catch (err) {
    return next(err);
  }
});

// Approve or Reject Government Official Registration
router.patch('/official-requests/:id', async (req, res, next) => {
  try {
    const { decision, rejection_reason } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ error: 'decision must be "approved" or "rejected".' });
    }
    if (decision === 'rejected' && !rejection_reason?.trim()) {
      return res.status(400).json({ error: 'rejection_reason is required when rejecting.' });
    }

    const result = await withTransaction(async (client) => {
      const { rows } = await client.query(
        'SELECT * FROM official_registration_requests WHERE id = $1',
        [req.params.id]
      );
      const request = rows[0];
      if (!request) {
        const err = new Error('Official registration request not found.');
        err.status = 404;
        throw err;
      }

      await client.query(
        `UPDATE official_registration_requests
         SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $3
         WHERE id = $4`,
        [decision, req.user.id, rejection_reason?.trim() || null, request.id]
      );

      await client.query(
        `UPDATE users SET approval_status = $1, updated_at = NOW() WHERE id = $2`,
        [decision, request.user_id]
      );

      await createNotification(
        {
          recipientId: request.user_id,
          title:
            decision === 'approved'
              ? 'Government Official Account Approved'
              : 'Government Official Application Rejected',
          message:
            decision === 'approved'
              ? 'Your official account has been verified. You may now log in and publish advisories.'
              : `Your application was rejected: ${rejection_reason.trim()}`,
          type: 'official_approval_result'
        },
        client
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: 'admin',
          action: decision === 'approved' ? 'OFFICIAL_APPROVED' : 'OFFICIAL_REJECTED',
          targetType: 'user',
          targetId: request.user_id,
          previousStatus: request.status,
          newStatus: decision,
          reason: rejection_reason?.trim() || null
        },
        client
      );

      return { requestId: request.id, status: decision };
    });

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Department Management
router.get('/departments', async (_req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM departments ORDER BY name ASC');
    return res.json({ departments: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/departments', async (req, res, next) => {
  try {
    const { name, code, description } = req.body;
    if (!name?.trim() || !code?.trim()) {
      return res.status(400).json({ error: 'Department name and code are required.' });
    }
    const { rows } = await query(
      `INSERT INTO departments (name, code, description)
       VALUES ($1, $2, $3) RETURNING *`,
      [name.trim(), code.trim().toUpperCase(), description?.trim() || null]
    );
    await logAudit({
      actorId: req.user.id,
      actorRole: 'admin',
      action: 'DEPARTMENT_CREATED',
      targetType: 'department',
      targetId: rows[0].id
    });
    return res.status(201).json({ department: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/departments/:id', async (req, res, next) => {
  try {
    const { name, description, is_active } = req.body;
    const { rows } = await query(
      `UPDATE departments
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           is_active = COALESCE($3, is_active),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [
        name?.trim() || null,
        description?.trim() || null,
        typeof is_active === 'boolean' ? is_active : null,
        req.params.id
      ]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Department not found.' });
    }
    await logAudit({
      actorId: req.user.id,
      actorRole: 'admin',
      action: 'DEPARTMENT_UPDATED',
      targetType: 'department',
      targetId: req.params.id
    });
    return res.json({ department: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// Immutable Audit Logs (essentials with resolved target labels & filtering)
router.get('/audit-logs', async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(10, parseInt(req.query.limit || '100', 10)));
    const targetType = req.query.target_type?.trim() || null;
    const search = req.query.search?.trim() ? `%${req.query.search.trim()}%` : null;

    const { rows } = await query(
      `SELECT l.id,
              l.created_at,
              l.action,
              l.actor_role,
              u.full_name AS actor_name,
              u.email AS actor_email,
              l.target_type,
              COALESCE(
                a.title,
                tu.full_name,
                d.name,
                dev.device_code
              ) AS target_label,
              l.previous_status,
              l.new_status,
              l.reason
       FROM audit_logs l
       LEFT JOIN users u ON u.id = l.actor_id
       LEFT JOIN alerts a ON l.target_type = 'alert' AND a.id = l.target_id
       LEFT JOIN users tu ON l.target_type = 'user' AND tu.id = l.target_id
       LEFT JOIN departments d ON l.target_type = 'department' AND d.id = l.target_id
       LEFT JOIN iot_devices dev ON l.target_type = 'iot_device' AND dev.id = l.target_id
       WHERE ($1::text IS NULL OR l.target_type = $1)
         AND (
           $2::text IS NULL OR
           l.action ILIKE $2 OR
           COALESCE(u.full_name, '') ILIKE $2 OR
           COALESCE(u.email, '') ILIKE $2 OR
           COALESCE(a.title, tu.full_name, d.name, dev.device_code, '') ILIKE $2 OR
           COALESCE(l.reason, '') ILIKE $2
         )
       ORDER BY l.created_at DESC
       LIMIT $3`,
      [targetType, search, limit]
    );
    return res.json({ logs: rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
