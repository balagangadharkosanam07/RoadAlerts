import express from 'express';
import { query, withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';
import { requireRole } from '../middleware/requireRole.js';
import { uploadSingleEvidenceImage } from '../middleware/uploadImage.js';
import { findDuplicateCandidates } from '../services/alertService.js';
import { logAudit } from '../services/auditService.js';
import { createNotification, notifyRole } from '../services/notificationService.js';
import { deleteStoredImage, uploadAlertImage } from '../services/storageService.js';

const router = express.Router();

// Citizen submits an image-backed report (publishes immediately as 'active')
router.post(
  '/',
  authenticate,
  requireRole('citizen', 'admin'),
  uploadSingleEvidenceImage,
  async (req, res, next) => {
    let uploadedImage = null;
    try {
      const {
        title,
        category_id,
        description,
        custom_category_detail,
        road_name,
        area,
        city = 'Vijayawada',
        exact_location,
        latitude,
        longitude,
        severity = 'medium'
      } = req.body;

      if (!title?.trim() || !category_id || !description?.trim() || !road_name?.trim() || !area?.trim()) {
        return res.status(400).json({
          error: 'Title, category, description, road name, and area are required.'
        });
      }

      const latNum = Number(latitude);
      const lngNum = Number(longitude);
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
        return res.status(400).json({
          error: 'Valid numerical latitude and longitude coordinates are required.'
        });
      }

      const { rows: catRows } = await query(
        'SELECT * FROM alert_categories WHERE id = $1 AND is_active = TRUE',
        [category_id]
      );
      const category = catRows[0];
      if (!category) {
        return res.status(400).json({ error: 'Selected issue category is invalid.' });
      }
      if (category.requires_custom_detail && !custom_category_detail?.trim()) {
        return res.status(400).json({
          error: 'Custom problem detail is mandatory when selecting "Other".'
        });
      }

      uploadedImage = await uploadAlertImage(req.file, `citizen/${req.user.id}`);

      const duplicates = await findDuplicateCandidates({
        categoryId: category_id,
        latitude: latNum,
        longitude: lngNum
      });

      const created = await withTransaction(async (client) => {
        const { rows: alertRows } = await client.query(
          `INSERT INTO alerts (
             source_type, title, description, custom_category_detail, category_id,
             created_by, road_name, area, city, exact_location,
             latitude, longitude, severity, status
           ) VALUES (
             'citizen', $1, $2, $3, $4,
             $5, $6, $7, $8, $9,
             $10, $11, $12, 'active'
           ) RETURNING *`,
          [
            title.trim(),
            description.trim(),
            custom_category_detail?.trim() || null,
            category_id,
            req.user.id,
            road_name.trim(),
            area.trim(),
            city.trim(),
            exact_location?.trim() || null,
            latNum,
            lngNum,
            ['low', 'medium', 'high', 'critical'].includes(severity) ? severity : 'medium'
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
            action: 'CITIZEN_REPORT_PUBLISHED',
            targetType: 'alert',
            targetId: alert.id,
            newStatus: 'active',
            metadata: { duplicateCandidateCount: duplicates.length }
          },
          client
        );

        await notifyRole(
          'citizen',
          {
            title: `New Citizen Road Report: ${alert.title}`,
            message: `${alert.road_name}, ${alert.area} — reported by a commuter.`,
            type: 'citizen_report_published',
            relatedAlertId: alert.id
          },
          client
        );

        await notifyRole(
          'official',
          {
            title: 'New Citizen Road Alert Published',
            message: `${alert.title} at ${alert.road_name}, ${alert.area}.`,
            type: 'citizen_report_published',
            relatedAlertId: alert.id
          },
          client
        );

        await notifyRole(
          'admin',
          {
            title: 'New Citizen Road Alert Published',
            message: `${alert.title} (${alert.area}) submitted by ${req.user.full_name}.`,
            type: 'citizen_report_published',
            relatedAlertId: alert.id
          },
          client
        );

        return alert;
      });

      return res.status(201).json({
        alert: { ...created, images: [uploadedImage] },
        possibleDuplicates: duplicates
      });
    } catch (err) {
      if (uploadedImage) {
        await deleteStoredImage(uploadedImage.storageBucket, uploadedImage.storagePath);
      }
      return next(err);
    }
  }
);

// Citizen's own reports
router.get('/mine', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT a.*, c.name AS category_name,
              (SELECT json_agg(json_build_object('id', i.id, 'public_url', i.public_url))
               FROM alert_images i WHERE i.alert_id = a.id) AS images
       FROM alerts a
       JOIN alert_categories c ON c.id = a.category_id
       WHERE a.source_type = 'citizen' AND a.created_by = $1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    return res.json({ reports: rows });
  } catch (err) {
    return next(err);
  }
});

// Moderation Queue for Officials & Admins
router.get(
  '/queue',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { status = 'pending_review' } = req.query;
      const { rows } = await query(
        `SELECT a.*, c.name AS category_name, u.full_name AS author_name, u.email AS author_email,
                (SELECT json_agg(json_build_object('id', i.id, 'public_url', i.public_url))
                 FROM alert_images i WHERE i.alert_id = a.id) AS images
         FROM alerts a
         JOIN alert_categories c ON c.id = a.category_id
         LEFT JOIN users u ON u.id = a.created_by
         WHERE a.source_type = 'citizen'
           AND ($1 = 'all' OR a.status = $1)
         ORDER BY a.created_at DESC`,
        [status]
      );
      return res.json({ reports: rows });
    } catch (err) {
      return next(err);
    }
  }
);

// Verify Citizen Report -> becomes Active Public Alert
router.patch(
  '/:id/verify',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { severity } = req.body;

      const updated = await withTransaction(async (client) => {
        const { rows } = await client.query(
          `SELECT * FROM alerts WHERE id = $1 AND source_type = 'citizen'`,
          [id]
        );
        const current = rows[0];
        if (!current) {
          const err = new Error('Citizen report not found.');
          err.status = 404;
          throw err;
        }

        const nextSeverity = ['low', 'medium', 'high', 'critical'].includes(severity)
          ? severity
          : current.severity;

        const { rows: nextRows } = await client.query(
          `UPDATE alerts
           SET status = 'active',
               severity = $1,
               verified_by = $2,
               verified_at = NOW(),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [nextSeverity, req.user.id, id]
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'CITIZEN_REPORT_VERIFIED',
            targetType: 'alert',
            targetId: id,
            previousStatus: current.status,
            newStatus: 'active'
          },
          client
        );

        if (current.created_by) {
          await createNotification(
            {
              recipientId: current.created_by,
              title: 'Your Report Was Verified',
              message: `"${current.title}" has been verified and is now an active road alert.`,
              type: 'report_verified',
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

// Reject Citizen Report
router.patch(
  '/:id/reject',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { rejection_reason } = req.body;
      if (!rejection_reason?.trim()) {
        return res.status(400).json({ error: 'Rejection reason is required.' });
      }

      const updated = await withTransaction(async (client) => {
        const { rows } = await client.query(
          `SELECT * FROM alerts WHERE id = $1 AND source_type = 'citizen'`,
          [id]
        );
        const current = rows[0];
        if (!current) {
          const err = new Error('Citizen report not found.');
          err.status = 404;
          throw err;
        }

        const { rows: nextRows } = await client.query(
          `UPDATE alerts
           SET status = 'rejected',
               rejection_reason = $1,
               verified_by = $2,
               verified_at = NOW(),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [rejection_reason.trim(), req.user.id, id]
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'CITIZEN_REPORT_REJECTED',
            targetType: 'alert',
            targetId: id,
            previousStatus: current.status,
            newStatus: 'rejected',
            reason: rejection_reason.trim()
          },
          client
        );

        if (current.created_by) {
          await createNotification(
            {
              recipientId: current.created_by,
              title: 'Report Not Approved',
              message: `"${current.title}" was marked rejected: ${rejection_reason.trim()}`,
              type: 'report_rejected',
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

// Link Duplicate Report to Primary Alert (preserves original submission)
router.patch(
  '/:id/link-duplicate',
  authenticate,
  requireRole('official', 'admin'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { parent_alert_id } = req.body;
      if (!parent_alert_id || parent_alert_id === id) {
        return res.status(400).json({ error: 'A valid different parent_alert_id is required.' });
      }

      const { rows } = await query(
        `UPDATE alerts
         SET parent_alert_id = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [parent_alert_id, id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Report not found.' });
      }

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'DUPLICATE_REPORT_LINKED',
        targetType: 'alert',
        targetId: id,
        metadata: { parent_alert_id }
      });

      return res.json({ alert: rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
