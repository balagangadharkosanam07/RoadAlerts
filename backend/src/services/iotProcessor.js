import mqtt from 'mqtt';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { logAudit } from './auditService.js';
import { notifyRole } from './notificationService.js';

// In-memory debounce/snapshot state per device_code to prevent 2s DB bloat & alert spam
const deviceRuntimeState = new Map();

function getRuntime(deviceCode) {
  if (!deviceRuntimeState.has(deviceCode)) {
    deviceRuntimeState.set(deviceCode, {
      consecutiveHazardCount: 0,
      consecutiveRecoveryCount: 0,
      lastSnapshotAt: 0,
      lastSeverity: 'normal'
    });
  }
  return deviceRuntimeState.get(deviceCode);
}

function classifyReading(waterDetected, waterLevelCm, thresholds) {
  if (!waterDetected || waterLevelCm === null || waterLevelCm === undefined) {
    return 'normal';
  }
  const lvl = Number(waterLevelCm);
  if (!Number.isFinite(lvl)) return 'normal';
  if (lvl >= Number(thresholds.critical_cm)) return 'critical';
  if (lvl >= Number(thresholds.warning_cm)) return 'high';
  return 'normal';
}

/**
 * Evaluates a validated sensor packet using configurable debounce & hysteresis.
 * Creates/updates at most ONE active IoT alert per incident and resolves on recovery.
 */
export async function processDeviceTelemetry(deviceCode, payload) {
  const { water_detected: waterDetected, water_level_cm: rawLevel } = payload;
  const waterLevelCm =
    rawLevel !== null && rawLevel !== undefined ? Number(Number(rawLevel).toFixed(2)) : null;

  return withTransaction(async (client) => {
    const { rows: devRows } = await client.query(
      `SELECT d.*, t.warning_cm, t.critical_cm, t.recovery_cm, t.debounce_readings, t.offline_timeout_sec
       FROM iot_devices d
       JOIN device_thresholds t ON t.iot_device_id = d.id
       WHERE d.device_code = $1`,
      [deviceCode]
    );

    const device = devRows[0];
    if (!device) {
      const err = new Error(`IoT device "${deviceCode}" is not registered.`);
      err.status = 404;
      throw err;
    }

    if (!device.is_enabled) {
      const err = new Error(`IoT device "${deviceCode}" is currently disabled.`);
      err.status = 403;
      throw err;
    }

    await client.query(
      `UPDATE iot_devices
       SET status = 'online', last_seen_at = NOW(), last_error = NULL, updated_at = NOW()
       WHERE id = $1`,
      [device.id]
    );

    const runtime = getRuntime(deviceCode);
    const readingSeverity = classifyReading(waterDetected, waterLevelCm, device);

    const { rows: activeAlerts } = await client.query(
      `SELECT * FROM alerts
       WHERE source_type = 'iot'
         AND iot_device_id = $1
         AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 1`,
      [device.id]
    );
    const activeAlert = activeAlerts[0] || null;

    let linkedAlertId = activeAlert?.id || null;
    let stateChanged = false;

    if (readingSeverity !== 'normal') {
      runtime.consecutiveHazardCount += 1;
      runtime.consecutiveRecoveryCount = 0;

      if (!activeAlert && runtime.consecutiveHazardCount >= device.debounce_readings) {
        const { rows: catRows } = await client.query(
          `SELECT id FROM alert_categories WHERE slug = 'waterlogging' LIMIT 1`
        );
        const categoryId = catRows[0]?.id;
        if (categoryId) {
          const title =
            readingSeverity === 'critical'
              ? `Critical Road Waterlogging at ${device.location_name}`
              : `Road Waterlogging Warning at ${device.location_name}`;
          const description = `Automated IoT alert from ${device.device_name} (${device.device_code}). Water level reached ${waterLevelCm?.toFixed(2)} cm.`;

          const { rows: inserted } = await client.query(
            `INSERT INTO alerts (
               source_type, title, description, category_id, iot_device_id,
               road_name, area, city, exact_location, latitude, longitude,
               severity, status
             ) VALUES (
               'iot', $1, $2, $3, $4,
               $5, $6, $7, $8, $9, $10,
               $11, 'active'
             ) RETURNING id`,
            [
              title,
              description,
              categoryId,
              device.id,
              device.location_name,
              device.location_name,
              device.college_name || 'Guntur / Vijayawada Corridor',
              device.address,
              device.latitude,
              device.longitude,
              readingSeverity
            ]
          );

          linkedAlertId = inserted[0].id;
          stateChanged = true;

          await logAudit(
            {
              actorRole: 'iot',
              action: 'IOT_ALERT_CREATED',
              targetType: 'alert',
              targetId: linkedAlertId,
              newStatus: 'active',
              metadata: { deviceCode, waterLevelCm, severity: readingSeverity }
            },
            client
          );

          await notifyRole(
            'citizen',
            {
              title,
              message: description,
              type: 'primary_iot_alert',
              relatedAlertId: linkedAlertId
            },
            client
          );
          await notifyRole(
            'admin',
            {
              title,
              message: description,
              type: 'primary_iot_alert',
              relatedAlertId: linkedAlertId
            },
            client
          );
        }
      } else if (activeAlert && activeAlert.severity !== readingSeverity) {
        await client.query(
          `UPDATE alerts
           SET severity = $1,
               description = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [
            readingSeverity,
            `Automated IoT alert from ${device.device_name} (${device.device_code}). Latest water level: ${waterLevelCm?.toFixed(2)} cm.`,
            activeAlert.id
          ]
        );
        stateChanged = true;
      }
    } else {
      runtime.consecutiveHazardCount = 0;

      // Apply hysteresis recovery threshold before auto-resolving active alert
      const belowRecovery =
        !waterDetected || waterLevelCm === null || waterLevelCm <= Number(device.recovery_cm);

      if (activeAlert && belowRecovery) {
        runtime.consecutiveRecoveryCount += 1;
        if (runtime.consecutiveRecoveryCount >= device.debounce_readings) {
          await client.query(
            `UPDATE alerts
             SET status = 'resolved',
                 resolved_at = NOW(),
                 resolution_note = 'Water level recovered below configured hysteresis threshold.',
                 updated_at = NOW()
             WHERE id = $1`,
            [activeAlert.id]
          );
          stateChanged = true;
          runtime.consecutiveRecoveryCount = 0;

          await logAudit(
            {
              actorRole: 'iot',
              action: 'IOT_ALERT_RECOVERED',
              targetType: 'alert',
              targetId: activeAlert.id,
              previousStatus: 'active',
              newStatus: 'resolved',
              metadata: { deviceCode, waterLevelCm }
            },
            client
          );
        }
      }
    }

    // Store snapshot in PostgreSQL ONLY on state transition or once every 60 seconds
    const now = Date.now();
    if (stateChanged || now - runtime.lastSnapshotAt >= 60_000) {
      await client.query(
        `INSERT INTO sensor_readings (iot_device_id, water_detected, water_level_cm, linked_alert_id)
         VALUES ($1, $2, $3, $4)`,
        [device.id, waterDetected, waterLevelCm, linkedAlertId]
      );
      runtime.lastSnapshotAt = now;
    }

    runtime.lastSeverity = readingSeverity;
    return {
      deviceCode,
      severity: readingSeverity,
      activeAlertId: linkedAlertId,
      stateChanged
    };
  });
}

/**
 * Optional backend EMQX Cloud bridge: listens to device01 2s messages and
 * translates threshold crossings into persistent Primary Alerts in Supabase.
 */
export function startEmqxBridge() {
  if (!env.emqxEnabled || !env.emqxUsername || !env.emqxPassword) {
    return null;
  }

  const client = mqtt.connect(env.emqxBrokerUrl, {
    clientId: `roadalerts-api-bridge-${Math.random().toString(16).slice(2, 8)}`,
    username: env.emqxUsername,
    password: env.emqxPassword,
    clean: true,
    reconnectPeriod: 5000
  });

  client.on('connect', () => {
    console.log(`[EMQX Bridge] Connected; subscribing to ${env.emqxTopic}`);
    client.subscribe(env.emqxTopic, { qos: 0 });
  });

  client.on('message', async (_topic, buf) => {
    try {
      const payload = JSON.parse(buf.toString('utf8'));
      if (!payload?.device_id || typeof payload.water_detected !== 'boolean') return;
      await processDeviceTelemetry(payload.device_id, payload);
    } catch (err) {
      console.error('[EMQX Bridge] Telemetry handling error:', err.message);
    }
  });

  client.on('error', (err) => {
    console.error('[EMQX Bridge] MQTT error:', err.message);
  });

  return client;
}

/**
 * Marks devices offline if they haven't communicated within offline_timeout_sec.
 */
export async function checkOfflineDevices() {
  try {
    await query(
      `UPDATE iot_devices d
       SET status = 'offline', updated_at = NOW()
       FROM device_thresholds t
       WHERE t.iot_device_id = d.id
         AND d.status = 'online'
         AND d.last_seen_at IS NOT NULL
         AND d.last_seen_at < NOW() - (t.offline_timeout_sec || ' seconds')::interval`
    );
  } catch {
    // Ignore when DB is not configured
  }
}
