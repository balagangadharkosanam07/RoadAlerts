import express from 'express';
import { query, withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';
import { requireRole } from '../middleware/requireRole.js';
import { findDuplicateCandidates } from '../services/alertService.js';
import { logAudit } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

const router = express.Router();

// Paginated, backend-filtered alert listing (authentication required)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const {
      source, // comma-separated: iot,government,citizen
      status = 'active',
      category_id,
      department_id,
      severity,
      search,
      date_from,
      date_to,
      user_lat,
      user_lng,
      max_km,
      sort = 'newest',
      page = '1',
      limit = '12'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    const isPrivileged = req.user && ['official', 'admin'].includes(req.user.role);

    if (status === 'all') {
      if (!isPrivileged) {
        conditions.push(`a.status IN ('active', 'resolved')`);
      } else {
        conditions.push(`a.status <> 'removed'`);
      }
    } else if (status === 'history') {
      conditions.push(`a.status IN ('resolved', 'expired')`);
    } else {
      const requestedStatuses = String(status)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const allowedPublic = new Set(['active', 'resolved', 'expired']);
      const safeStatuses = isPrivileged
        ? requestedStatuses
        : requestedStatuses.filter((s) => allowedPublic.has(s));
      if (safeStatuses.length === 0) {
        conditions.push(`a.status = 'active'`);
      } else {
        conditions.push(`a.status = ANY(${addParam(safeStatuses)}::text[])`);
      }
    }

    // Never return expired active records even if scheduler is mid-minute
    conditions.push(`(a.status <> 'active' OR a.expires_at IS NULL OR a.expires_at > NOW())`);

    if (source) {
      const sources = String(source)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => ['iot', 'government', 'citizen'].includes(s));
      if (sources.length > 0) {
        conditions.push(`a.source_type = ANY(${addParam(sources)}::text[])`);
      }
    }

    if (category_id) {
      conditions.push(`a.category_id = ${addParam(category_id)}`);
    }

    if (department_id) {
      conditions.push(`a.department_id = ${addParam(department_id)}`);
    }

    if (severity) {
      conditions.push(`a.severity = ${addParam(severity)}`);
    }

    if (date_from) {
      conditions.push(`a.created_at >= ${addParam(date_from)}`);
    }
    if (date_to) {
      conditions.push(`a.created_at <= ${addParam(date_to)}`);
    }

    if (search?.trim()) {
      const pattern = `%${search.trim()}%`;
      const p = addParam(pattern);
      conditions.push(
        `(a.title ILIKE ${p} OR a.description ILIKE ${p} OR a.road_name ILIKE ${p} OR a.area ILIKE ${p})`
      );
    }

    const hasUserCoords =
      user_lat !== undefined &&
      user_lng !== undefined &&
      Number.isFinite(Number(user_lat)) &&
      Number.isFinite(Number(user_lng));

    let distanceSelect = 'NULL::double precision AS distance_km';
    if (hasUserCoords) {
      const latP = addParam(Number(user_lat));
      const lngP = addParam(Number(user_lng));
      distanceSelect = `
        CASE
          WHEN a.latitude IS NOT NULL AND a.longitude IS NOT NULL THEN
            6371 * acos(
              LEAST(1.0, GREATEST(-1.0,
                cos(radians(${latP})) * cos(radians(a.latitude)) *
                cos(radians(a.longitude) - radians(${lngP})) +
                sin(radians(${latP})) * sin(radians(a.latitude))
              ))
            )
          ELSE NULL
        END AS distance_km`;

      if (max_km && Number.isFinite(Number(max_km))) {
        const maxKmP = addParam(Number(max_km));
        conditions.push(
          `(a.latitude IS NOT NULL AND a.longitude IS NOT NULL AND
            6371 * acos(LEAST(1.0, GREATEST(-1.0,
              cos(radians(${latP})) * cos(radians(a.latitude)) *
              cos(radians(a.longitude) - radians(${lngP})) +
              sin(radians(${latP})) * sin(radians(a.latitude))
            ))) <= ${maxKmP})`
        );
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderClause = 'ORDER BY a.created_at DESC';
    if (sort === 'oldest') {
      orderClause = 'ORDER BY a.created_at ASC';
    } else if (sort === 'severity') {
      orderClause = `ORDER BY CASE a.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END ASC, a.created_at DESC`;
    } else if (sort === 'nearest' && hasUserCoords) {
      orderClause = 'ORDER BY distance_km ASC NULLS LAST, a.created_at DESC';
    }

    const countSql = `SELECT COUNT(*)::int AS total FROM alerts a ${whereClause}`;
    const { rows: countRows } = await query(countSql, params);
    const total = countRows[0]?.total || 0;

    const userVoteJoin = req.user
      ? `LEFT JOIN alert_votes uv ON uv.alert_id = a.id AND uv.user_id = ${addParam(req.user.id)}`
      : '';
    const userVoteSelect = req.user ? 'uv.vote_type AS user_vote' : 'NULL::text AS user_vote';

    const limitP = addParam(limitNum);
    const offsetP = addParam(offset);

    const dataSql = `
      SELECT a.*,
             c.name AS category_name,
             c.slug AS category_slug,
             d.name AS department_name,
             dev.device_code AS iot_device_code,
             dev.device_name AS iot_device_name,
             dev.status AS iot_device_status,
             dev.last_seen_at AS iot_last_seen_at,
             latest_sr.water_level_cm AS iot_water_level_cm,
             latest_sr.water_detected AS iot_water_detected,
             latest_sr.recorded_at AS iot_reading_at,
             u.full_name AS author_name,
             ${userVoteSelect},
             ${distanceSelect},
             (
               SELECT json_agg(json_build_object(
                 'id', img.id,
                 'public_url', img.public_url,
                 'mime_type', img.mime_type
               ))
               FROM alert_images img
               WHERE img.alert_id = a.id
             ) AS images
      FROM alerts a
      JOIN alert_categories c ON c.id = a.category_id
      LEFT JOIN departments d ON d.id = a.department_id
      LEFT JOIN iot_devices dev ON dev.id = a.iot_device_id
      LEFT JOIN LATERAL (
        SELECT sr.water_detected, sr.water_level_cm, sr.recorded_at
        FROM sensor_readings sr
        WHERE sr.iot_device_id = a.iot_device_id
        ORDER BY sr.recorded_at DESC
        LIMIT 1
      ) latest_sr ON a.source_type = 'iot' AND a.iot_device_id IS NOT NULL
      LEFT JOIN users u ON u.id = a.created_by
      ${userVoteJoin}
      ${whereClause}
      ${orderClause}
      LIMIT ${limitP} OFFSET ${offsetP}
    `;

    const { rows } = await query(dataSql, params);
    return res.json({
      alerts: rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      }
    });
  } catch (err) {
    return next(err);
  }
});

// Duplicate Check Endpoint (used before submission or during review)
router.get('/duplicates/check', authenticate, async (req, res, next) => {
  try {
    const { category_id, latitude, longitude } = req.query;
    if (!category_id || latitude === undefined || longitude === undefined) {
      return res.json({ candidates: [] });
    }
    const candidates = await findDuplicateCandidates({
      categoryId: category_id,
      latitude,
      longitude
    });
    return res.json({ candidates });
  } catch (err) {
    return next(err);
  }
});

// Single Alert Details (authentication required)
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const isPrivileged = req.user && ['official', 'admin'].includes(req.user.role);

    const { rows } = await query(
      `SELECT a.*,
              c.name AS category_name,
              c.slug AS category_slug,
              d.name AS department_name,
              dev.device_code AS iot_device_code,
              dev.device_name AS iot_device_name,
              dev.college_name AS iot_college_name,
              dev.location_name AS iot_location_name,
              dev.status AS iot_device_status,
              dev.last_seen_at AS iot_last_seen_at,
              u.full_name AS author_name,
              ru.full_name AS resolved_by_name
       FROM alerts a
       JOIN alert_categories c ON c.id = a.category_id
       LEFT JOIN departments d ON d.id = a.department_id
       LEFT JOIN iot_devices dev ON dev.id = a.iot_device_id
       LEFT JOIN users u ON u.id = a.created_by
       LEFT JOIN users ru ON ru.id = a.resolved_by
       WHERE a.id = $1`,
      [id]
    );

    const alert = rows[0];
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found.' });
    }

    const isOwner = req.user && alert.created_by === req.user.id;
    if (!isPrivileged && !isOwner && !['active', 'resolved'].includes(alert.status)) {
      return res.status(403).json({ error: 'This alert is not publicly accessible.' });
    }

    const { rows: images } = await query(
      'SELECT id, public_url, mime_type, size_bytes, created_at FROM alert_images WHERE alert_id = $1',
      [id]
    );

    let userVote = null;
    if (req.user) {
      const { rows: vRows } = await query(
        'SELECT vote_type FROM alert_votes WHERE alert_id = $1 AND user_id = $2',
        [id, req.user.id]
      );
      userVote = vRows[0]?.vote_type || null;
    }

    let latestSensorReading = null;
    if (alert.source_type === 'iot' && alert.iot_device_id) {
      const { rows: sRows } = await query(
        'SELECT water_detected, water_level_cm, recorded_at FROM sensor_readings WHERE iot_device_id = $1 ORDER BY recorded_at DESC LIMIT 1',
        [alert.iot_device_id]
      );
      latestSensorReading = sRows[0] || null;
    }

    let duplicateCandidates = [];
    if (isPrivileged && alert.latitude !== null && alert.longitude !== null) {
      duplicateCandidates = await findDuplicateCandidates({
        categoryId: alert.category_id,
        latitude: alert.latitude,
        longitude: alert.longitude,
        excludeAlertId: alert.id
      });
    }

    return res.json({
      alert: { ...alert, images, user_vote: userVote, latest_sensor_reading: latestSensorReading },
      duplicateCandidates
    });
  } catch (err) {
    return next(err);
  }
});

// Resolve Alert (Official or Admin only)
router.patch(
  '/:id/resolve',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { resolution_note } = req.body;

      const updated = await withTransaction(async (client) => {
        const { rows } = await client.query('SELECT * FROM alerts WHERE id = $1', [id]);
        const current = rows[0];
        if (!current) {
          const err = new Error('Alert not found.');
          err.status = 404;
          throw err;
        }
        if (current.status === 'removed') {
          const err = new Error('Removed alerts cannot be resolved.');
          err.status = 400;
          throw err;
        }

        const { rows: nextRows } = await client.query(
          `UPDATE alerts
           SET status = 'resolved',
               resolved_by = $1,
               resolved_at = NOW(),
               resolution_note = $2,
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [req.user.id, resolution_note?.trim() || 'Resolved by authorized authority.', id]
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'ALERT_RESOLVED',
            targetType: 'alert',
            targetId: id,
            previousStatus: current.status,
            newStatus: 'resolved',
            reason: resolution_note?.trim() || null
          },
          client
        );

        if (current.created_by && current.created_by !== req.user.id) {
          await createNotification(
            {
              recipientId: current.created_by,
              title: 'Road Alert Resolved',
              message: `Your reported alert "${current.title}" has been marked as resolved.`,
              type: 'alert_resolved',
              relatedAlertId: id
            },
            client
          );
        }

        return nextRows[0];
      });

      return res.json({ alert: updated });
    } catch (err) {
      return next(err);
    }
  }
);

// Soft-Remove Alert (Official or Admin only — preserves record & audit history)
router.patch(
  '/:id/remove',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { removal_reason } = req.body;
      if (!removal_reason?.trim()) {
        return res.status(400).json({ error: 'A removal reason is required for audit history.' });
      }

      const updated = await withTransaction(async (client) => {
        const { rows } = await client.query('SELECT * FROM alerts WHERE id = $1', [id]);
        const current = rows[0];
        if (!current) {
          const err = new Error('Alert not found.');
          err.status = 404;
          throw err;
        }

        const { rows: nextRows } = await client.query(
          `UPDATE alerts
           SET status = 'removed',
               removed_by = $1,
               removed_at = NOW(),
               removal_reason = $2,
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [req.user.id, removal_reason.trim(), id]
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'ALERT_SOFT_REMOVED',
            targetType: 'alert',
            targetId: id,
            previousStatus: current.status,
            newStatus: 'removed',
            reason: removal_reason.trim()
          },
          client
        );

        return nextRows[0];
      });

      return res.json({ alert: updated });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
