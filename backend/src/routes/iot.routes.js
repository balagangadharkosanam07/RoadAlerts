import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';
import { requireRole } from '../middleware/requireRole.js';
import { logAudit } from '../services/auditService.js';
import { processDeviceTelemetry } from '../services/iotProcessor.js';

const router = express.Router();

// Device-authenticated telemetry ingestion (separate from user JWT)
router.post('/devices/:deviceCode/telemetry', async (req, res, next) => {
  try {
    const { deviceCode } = req.params;
    const deviceSecret = req.headers['x-device-secret'];
    if (!deviceSecret) {
      return res.status(401).json({ error: 'Device authentication secret header is required.' });
    }

    const { rows } = await query(
      'SELECT id, device_secret_hash, is_enabled FROM iot_devices WHERE device_code = $1',
      [deviceCode]
    );
    const device = rows[0];
    if (!device) {
      return res.status(404).json({ error: 'IoT device not registered.' });
    }

    const validSecret = await bcrypt.compare(String(deviceSecret), device.device_secret_hash);
    if (!validSecret) {
      return res.status(401).json({ error: 'Invalid IoT device secret.' });
    }

    const { water_detected, water_level_cm } = req.body;
    if (typeof water_detected !== 'boolean') {
      return res.status(400).json({ error: 'Boolean field water_detected is required.' });
    }

    const result = await processDeviceTelemetry(deviceCode, { water_detected, water_level_cm });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
});

// Authenticated read-only summary of registered IoT devices (non-secret fields only)
router.get('/devices/public', authenticate, async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT d.id, d.device_code, d.device_name, d.college_name, d.location_name, d.address,
              d.latitude, d.longitude, d.is_enabled, d.status, d.last_seen_at,
              t.warning_cm, t.critical_cm, t.recovery_cm, t.offline_timeout_sec
       FROM iot_devices d
       LEFT JOIN device_thresholds t ON t.iot_device_id = d.id
       ORDER BY d.created_at ASC`
    );
    return res.json({ devices: rows });
  } catch (err) {
    return next(err);
  }
});

// Admin IoT Device Listing + Thresholds
router.get('/devices', authenticate, requireRole('admin'), async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT d.id, d.device_code, d.device_name, d.college_name, d.location_name, d.address,
              d.latitude, d.longitude, d.is_enabled, d.status, d.last_seen_at, d.last_error, d.created_at,
              t.warning_cm, t.critical_cm, t.recovery_cm, t.debounce_readings, t.offline_timeout_sec
       FROM iot_devices d
       LEFT JOIN device_thresholds t ON t.iot_device_id = d.id
       ORDER BY d.created_at ASC`
    );
    return res.json({ devices: rows });
  } catch (err) {
    return next(err);
  }
});

// Admin Registers a New IoT Device
router.post('/devices', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const {
      device_code,
      device_name,
      college_name,
      location_name,
      address,
      latitude = null,
      longitude = null,
      warning_cm = 5,
      critical_cm = 15,
      recovery_cm = 3,
      debounce_readings = 3,
      offline_timeout_sec = 10
    } = req.body;

    if (!device_code?.trim() || !device_name?.trim() || !location_name?.trim() || !address?.trim()) {
      return res.status(400).json({
        error: 'device_code, device_name, location_name, and address are required.'
      });
    }

    const rawSecret = crypto.randomBytes(24).toString('hex');
    const secretHash = await bcrypt.hash(rawSecret, 12);

    const device = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO iot_devices
           (device_code, device_name, college_name, location_name, address, latitude, longitude, device_secret_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, device_code, device_name, college_name, location_name, address, latitude, longitude, is_enabled, status`,
        [
          device_code.trim(),
          device_name.trim(),
          college_name?.trim() || null,
          location_name.trim(),
          address.trim(),
          latitude !== null && latitude !== '' ? Number(latitude) : null,
          longitude !== null && longitude !== '' ? Number(longitude) : null,
          secretHash
        ]
      );
      const created = rows[0];

      await client.query(
        `INSERT INTO device_thresholds
           (iot_device_id, warning_cm, critical_cm, recovery_cm, debounce_readings, offline_timeout_sec, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          created.id,
          Number(warning_cm),
          Number(critical_cm),
          Number(recovery_cm),
          Number(debounce_readings),
          Number(offline_timeout_sec),
          req.user.id
        ]
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: 'admin',
          action: 'IOT_DEVICE_REGISTERED',
          targetType: 'iot_device',
          targetId: created.id,
          metadata: { device_code: created.device_code }
        },
        client
      );

      return created;
    });

    return res.status(201).json({
      device,
      // Displayed once so admin can provision the ESP32 safely
      oneTimeDeviceSecret: rawSecret
    });
  } catch (err) {
    return next(err);
  }
});

// Admin Edits Device Details / Enable-Disable
router.patch('/devices/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { device_name, location_name, address, latitude, longitude, is_enabled } = req.body;

    const { rows } = await query(
      `UPDATE iot_devices
       SET device_name = COALESCE($1, device_name),
           location_name = COALESCE($2, location_name),
           address = COALESCE($3, address),
           latitude = CASE WHEN $4::boolean THEN $5::numeric ELSE latitude END,
           longitude = CASE WHEN $6::boolean THEN $7::numeric ELSE longitude END,
           is_enabled = COALESCE($8, is_enabled),
           updated_at = NOW()
       WHERE id = $9
       RETURNING id, device_code, device_name, college_name, location_name, address, latitude, longitude, is_enabled, status, last_seen_at`,
      [
        device_name?.trim() || null,
        location_name?.trim() || null,
        address?.trim() || null,
        latitude !== undefined,
        latitude !== null && latitude !== '' ? Number(latitude) : null,
        longitude !== undefined,
        longitude !== null && longitude !== '' ? Number(longitude) : null,
        typeof is_enabled === 'boolean' ? is_enabled : null,
        id
      ]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Device not found.' });
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: 'admin',
      action: 'IOT_DEVICE_UPDATED',
      targetType: 'iot_device',
      targetId: id
    });

    return res.json({ device: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// Admin Updates Device Thresholds
router.patch('/devices/:id/thresholds', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { warning_cm, critical_cm, recovery_cm, debounce_readings, offline_timeout_sec } =
      req.body;

    if (Number(critical_cm) <= Number(warning_cm)) {
      return res.status(400).json({ error: 'critical_cm must be greater than warning_cm.' });
    }

    const { rows } = await query(
      `UPDATE device_thresholds
       SET warning_cm = COALESCE($1, warning_cm),
           critical_cm = COALESCE($2, critical_cm),
           recovery_cm = COALESCE($3, recovery_cm),
           debounce_readings = COALESCE($4, debounce_readings),
           offline_timeout_sec = COALESCE($5, offline_timeout_sec),
           updated_by = $6,
           updated_at = NOW()
       WHERE iot_device_id = $7
       RETURNING *`,
      [
        warning_cm !== undefined ? Number(warning_cm) : null,
        critical_cm !== undefined ? Number(critical_cm) : null,
        recovery_cm !== undefined ? Number(recovery_cm) : null,
        debounce_readings !== undefined ? Number(debounce_readings) : null,
        offline_timeout_sec !== undefined ? Number(offline_timeout_sec) : null,
        req.user.id,
        id
      ]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Device threshold record not found.' });
    }

    await logAudit({
      actorId: req.user.id,
      actorRole: 'admin',
      action: 'IOT_THRESHOLDS_UPDATED',
      targetType: 'iot_device',
      targetId: id,
      metadata: rows[0]
    });

    return res.json({ thresholds: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// Recent Stored Snapshots for Device
router.get('/devices/:id/readings', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, water_detected, water_level_cm, linked_alert_id, recorded_at
       FROM sensor_readings
       WHERE iot_device_id = $1
       ORDER BY recorded_at DESC
       LIMIT 50`,
      [req.params.id]
    );
    return res.json({ readings: rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
