import express from 'express';
import { query, withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';
import { requireRole } from '../middleware/requireRole.js';
import { uploadSingleEvidenceImage } from '../middleware/uploadImage.js';
import { logAudit } from '../services/auditService.js';
import { notifyRole } from '../services/notificationService.js';
import { deleteStoredImage, uploadAlertImage } from '../services/storageService.js';

const router = express.Router();

// Official or Admin publishes a Secondary Government Announcement (mandatory image)
router.post(
  '/',
  authenticate,
  requireRole('official', 'admin'),
  uploadSingleEvidenceImage,
  async (req, res, next) => {
    let uploadedImage = null;
    try {
      const {
        title,
        description,
        category_id,
        department_id,
        road_name,
        area,
        city = 'Vijayawada',
        exact_location,
        latitude,
        longitude,
        severity = 'high',
        expires_at
      } = req.body;

      if (!title?.trim() || !description?.trim() || !category_id || !road_name?.trim() || !area?.trim()) {
        return res.status(400).json({
          error: 'Title, description, category, road name, and area are required.'
        });
      }

      const latNum = Number(latitude);
      const lngNum = Number(longitude);
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
        return res.status(400).json({
          error: 'Valid numerical latitude and longitude coordinates are required.'
        });
      }

      const effectiveDepartmentId =
        req.user.role === 'official' ? req.user.department_id : department_id || null;

      let parsedExpiresAt = null;
      if (expires_at) {
        const d = new Date(expires_at);
        if (Number.isNaN(d.getTime()) || d <= new Date()) {
          return res.status(400).json({ error: 'Expiry time must be a valid future UTC timestamp.' });
        }
        parsedExpiresAt = d.toISOString();
      }

      uploadedImage = await uploadAlertImage(req.file, `government/${req.user.id}`);

      const created = await withTransaction(async (client) => {
        const { rows: alertRows } = await client.query(
          `INSERT INTO alerts (
             source_type, title, description, category_id, created_by, department_id,
             road_name, area, city, exact_location, latitude, longitude,
             severity, status, expires_at, verified_by, verified_at
           ) VALUES (
             'government', $1, $2, $3, $4, $5,
             $6, $7, $8, $9, $10, $11,
             $12, 'active', $13, $4, NOW()
           ) RETURNING *`,
          [
            title.trim(),
            description.trim(),
            category_id,
            req.user.id,
            effectiveDepartmentId,
            road_name.trim(),
            area.trim(),
            city.trim(),
            exact_location?.trim() || null,
            latNum,
            lngNum,
            ['low', 'medium', 'high', 'critical'].includes(severity) ? severity : 'high',
            parsedExpiresAt
          ]
        );
        const alert = alertRows[0];

        await client.query(
          `INSERT INTO alert_images (alert_id, storage_bucket, storage_path, public_url, mime_type, size_bytes, uploaded_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            alert.id,
            uploadedImage.storageBucket,
            uploadedImage.storagePath,
            uploadedImage.publicUrl,
            uploadedImage.mimeType,
            uploadedImage.sizeBytes,
            req.user.id
          ]
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'GOVERNMENT_ANNOUNCEMENT_CREATED',
            targetType: 'alert',
            targetId: alert.id,
            newStatus: 'active'
          },
          client
        );

        await notifyRole(
          'citizen',
          {
            title: `Official Road Advisory: ${alert.title}`,
            message: `${alert.road_name}, ${alert.area} — ${alert.description.slice(0, 120)}`,
            type: 'government_announcement',
            relatedAlertId: alert.id
          },
          client
        );

        return alert;
      });

      return res.status(201).json({ alert: { ...created, images: [uploadedImage] } });
    } catch (err) {
      if (uploadedImage) {
        await deleteStoredImage(uploadedImage.storageBucket, uploadedImage.storagePath);
      }
      return next(err);
    }
  }
);

// List official's own or department announcements
router.get(
  '/mine',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { scope = 'mine' } = req.query;
      const whereSql =
        req.user.role === 'admin' && scope === 'all'
          ? `a.source_type = 'government'`
          : scope === 'department' && req.user.department_id
            ? `a.source_type = 'government' AND a.department_id = $1`
            : `a.source_type = 'government' AND a.created_by = $1`;
      const params = req.user.role === 'admin' && scope === 'all'
        ? []
        : [scope === 'department' && req.user.department_id ? req.user.department_id : req.user.id];

      const { rows } = await query(
        `SELECT a.*, c.name AS category_name, d.name AS department_name,
                (SELECT json_agg(json_build_object('id', i.id, 'public_url', i.public_url))
                 FROM alert_images i WHERE i.alert_id = a.id) AS images
         FROM alerts a
         JOIN alert_categories c ON c.id = a.category_id
         LEFT JOIN departments d ON d.id = a.department_id
         WHERE ${whereSql}
         ORDER BY a.created_at DESC`,
        params
      );
      return res.json({ announcements: rows });
    } catch (err) {
      return next(err);
    }
  }
);

// Update own announcement
router.patch(
  '/:id',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { title, description, severity, expires_at } = req.body;

      const { rows: existingRows } = await query(
        `SELECT * FROM alerts WHERE id = $1 AND source_type = 'government'`,
        [id]
      );
      const current = existingRows[0];
      if (!current) {
        return res.status(404).json({ error: 'Announcement not found.' });
      }
      if (req.user.role !== 'admin' && current.created_by !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own announcements.' });
      }

      const { rows } = await query(
        `UPDATE alerts
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             severity = COALESCE($3, severity),
             expires_at = CASE WHEN $4::boolean THEN $5::timestamptz ELSE expires_at END,
             updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [
          title?.trim() || null,
          description?.trim() || null,
          ['low', 'medium', 'high', 'critical'].includes(severity) ? severity : null,
          expires_at !== undefined,
          expires_at ? new Date(expires_at).toISOString() : null,
          id
        ]
      );

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'GOVERNMENT_ANNOUNCEMENT_UPDATED',
        targetType: 'alert',
        targetId: id
      });

      return res.json({ alert: rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
