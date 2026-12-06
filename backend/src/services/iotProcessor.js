import mqtt from 'mqtt';
import { env } from '../config/env.js';
import { withTransaction } from '../config/db.js';
import { logAudit } from './auditService.js';
import { notifyRole } from './notificationService.js';
import { broadcastAlertEvent } from './wsHub.js';

// In-memory debounce/snapshot state per device_code to prevent 2s DB bloat & alert spam
const deviceRuntimeState = new Map();

const emqxStatus = {
  enabled: env.emqxEnabled,
  configured: Boolean(env.emqxEnabled && env.emqxUsername && env.emqxPassword),
  connected: false,
  brokerUrl: env.emqxBrokerUrl,
  topic: env.emqxTopic,
  lastConnectAt: null,
  lastMessageAt: null,
  lastError: null
};

export function getEmqxBridgeStatus() {
  return { ...emqxStatus };
}

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  }
  return null;
}

function getRuntime(deviceCode) {
  if (!deviceRuntimeState.has(deviceCode)) {
    deviceRuntimeState.set(deviceCode, {
      consecutiveHazardCount: 0,
      consecutiveRecoveryCount: 0,
      lastSnapshotAt: 0,
      lastSeverity: 'normal',
      lastWaterLevelCm: null
    });
  }
  return deviceRuntimeState.get(deviceCode);
}

function classifyReading(waterDetected, waterLevelCm, thresholds) {
  if (!waterDetected) {
    return 'normal';
  }
  if (waterLevelCm !== null && waterLevelCm !== undefined) {
    const lvl = Number(waterLevelCm);
    if (Number.isFinite(lvl) && lvl >= Number(thresholds.critical_cm)) {
      return 'critical';
    }
  }
  return 'high';
}

/**
 * Evaluates a validated sensor packet using configurable debounce & hysteresis.
 * Creates/updates at most ONE active IoT alert per incident and resolves on recovery.
 */
export async function processDeviceTelemetry(deviceCode, payload) {
  const { water_detected: waterDetected, water_level_cm: rawLevel } = payload;
  const waterLevelCm =
    rawLevel !== null && rawLevel !== undefined ? Number(Number(rawLevel).toFixed(2)) : null;

  const outcome = await withTransaction(async (client) => {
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

    const wasOffline = device.status !== 'online';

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
    let wsEventType = null;

    if (readingSeverity !== 'normal') {
      runtime.consecutiveHazardCount += 1;
      runtime.consecutiveRecoveryCount = 0;

      if (!activeAlert && runtime.consecutiveHazardCount >= device.debounce_readings) {
        const { rows: catRows } = await client.query(
          `SELECT id FROM alert_categories WHERE slug = 'waterlogging' LIMIT 1`
        );
        const categoryId = catRows[0]?.id;
        if (categoryId) {
          const levelText =
            waterLevelCm !== null && Number.isFinite(waterLevelCm)
              ? `${waterLevelCm.toFixed(2)} cm`
              : 'detected';
          const title =
            readingSeverity === 'critical'
              ? `Critical Road Waterlogging at ${device.location_name}`
              : `Waterlogging Alert at ${device.location_name}`;
          const description = `Automated IoT alert from ${device.device_name} (${device.device_code}). Water level: ${levelText}.`;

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
          wsEventType = 'iot_alert_created';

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
      } else if (
        activeAlert &&
        (activeAlert.severity !== readingSeverity || runtime.lastWaterLevelCm !== waterLevelCm)
      ) {
        const levelText =
          waterLevelCm !== null && Number.isFinite(waterLevelCm)
            ? `${waterLevelCm.toFixed(2)} cm`
            : 'detected';
        await client.query(
          `UPDATE alerts
           SET severity = $1,
               description = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [
            readingSeverity,
            `Automated IoT alert from ${device.device_name} (${device.device_code}). Water level: ${levelText}.`,
            activeAlert.id
          ]
        );
        stateChanged = true;
        wsEventType = 'iot_alert_updated';
      }
    } else {
      runtime.consecutiveHazardCount = 0;

      if (activeAlert && !waterDetected) {
        runtime.consecutiveRecoveryCount += 1;
        if (runtime.consecutiveRecoveryCount >= device.debounce_readings) {
          await client.query(
            `UPDATE alerts
             SET status = 'resolved',
                 resolved_at = NOW(),
                 resolution_note = 'No water detected — cleared automatically.',
                 updated_at = NOW()
             WHERE id = $1`,
            [activeAlert.id]
          );
          stateChanged = true;
          wsEventType = 'iot_alert_recovered';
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

    // Store snapshot in PostgreSQL on state/level change or once every 60 seconds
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
    runtime.lastWaterLevelCm = waterLevelCm;
    return {
      deviceCode,
      severity: readingSeverity,
      activeAlertId: linkedAlertId,
      stateChanged,
      wasOffline,
      wsEventType
    };
  });

  if (outcome.wsEventType) {
    broadcastAlertEvent({
      type: outcome.wsEventType,
      deviceCode: outcome.deviceCode,
      alertId: outcome.activeAlertId,
      severity: outcome.severity,
      waterLevelCm
    });
  } else if (outcome.wasOffline) {
    broadcastAlertEvent({
      type: 'iot_device_online',
      deviceCode: outcome.deviceCode
    });
  }

  return {
    deviceCode: outcome.deviceCode,
    severity: outcome.severity,
    activeAlertId: outcome.activeAlertId,
    stateChanged: outcome.stateChanged
  };
}

/**
 * Optional backend EMQX Cloud bridge: listens to device01 2s messages and
 * translates threshold crossings into persistent Primary Alerts in Supabase.
 */
export function startEmqxBridge() {
  if (!env.emqxEnabled || !env.emqxUsername || !env.emqxPassword) {
    console.warn(
      `[EMQX Bridge] Disabled or missing credentials (enabled=${env.emqxEnabled}, userSet=${Boolean(env.emqxUsername)}, passSet=${Boolean(env.emqxPassword)})`
    );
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
    emqxStatus.connected = true;
    emqxStatus.lastConnectAt = new Date().toISOString();
    emqxStatus.lastError = null;
    console.log(`[EMQX Bridge] Connected; subscribing to ${env.emqxTopic}`);
    client.subscribe(env.emqxTopic, { qos: 0 });
  });

  client.on('close', () => {
    emqxStatus.connected = false;
  });

  client.on('offline', () => {
    emqxStatus.connected = false;
  });

  client.on('message', async (topic, buf) => {
    try {
      const payload = JSON.parse(buf.toString('utf8'));
      const rawDetected =
        payload?.water_detected !== undefined ? payload.water_detected : payload?.water_present;
      const waterDetected = parseBooleanFlag(rawDetected);
      const topicDevice = String(topic || '').split('/')[1];
      const deviceCode = String(
        payload?.device_id || payload?.device_code || topicDevice || ''
      ).trim();

      if (!deviceCode || waterDetected === null) return;

      const rawLevel =
        payload?.water_level_cm !== undefined ? payload.water_level_cm : payload?.water_depth_cm;
      const waterLevelCm =
        rawLevel !== null && rawLevel !== undefined && rawLevel !== '' ? Number(rawLevel) : null;

      emqxStatus.lastMessageAt = new Date().toISOString();
      await processDeviceTelemetry(deviceCode, {
        water_detected: waterDetected,
        water_level_cm: Number.isFinite(waterLevelCm) ? waterLevelCm : null
      });
    } catch (err) {
      emqxStatus.lastError = err.message;
      console.error('[EMQX Bridge] Telemetry handling error:', err.message);
    }
  });

  client.on('error', (err) => {
    emqxStatus.connected = false;
    emqxStatus.lastError = err.message;
    console.error('[EMQX Bridge] MQTT error:', err.message);
  });

  return client;
}

/**
 * Marks devices offline when telemetry stops within offline_timeout_sec,
 * and auto-clears any active IoT alerts for offline devices so no stale
 * IoT alert remains displayed when no data is arriving.
 */
export async function checkOfflineDevices() {
  try {
    const result = await withTransaction(async (client) => {
      const { rows: offlinedDevices } = await client.query(
        `UPDATE iot_devices d
         SET status = 'offline', updated_at = NOW()
         FROM device_thresholds t
         WHERE t.iot_device_id = d.id
           AND d.status = 'online'
           AND d.last_seen_at IS NOT NULL
           AND d.last_seen_at < NOW() - (t.offline_timeout_sec || ' seconds')::interval
         RETURNING d.id, d.device_code`
      );

      for (const dev of offlinedDevices) {
        deviceRuntimeState.delete(dev.device_code);
      }

      const { rows: clearedAlerts } = await client.query(
        `UPDATE alerts a
         SET status = 'resolved',
             resolved_at = NOW(),
             resolution_note = 'IoT telemetry stopped — device offline.',
             updated_at = NOW()
         FROM iot_devices d
         WHERE a.source_type = 'iot'
           AND a.iot_device_id = d.id
           AND d.status = 'offline'
           AND a.status = 'active'
         RETURNING a.id, d.device_code`
      );

      for (const cleared of clearedAlerts) {
        deviceRuntimeState.delete(cleared.device_code);
        await logAudit(
          {
            actorRole: 'iot',
            action: 'IOT_DEVICE_OFFLINE_CLEARED',
            targetType: 'alert',
            targetId: cleared.id,
            previousStatus: 'active',
            newStatus: 'resolved',
            metadata: { deviceCode: cleared.device_code }
          },
          client
        );
      }

      return { offlinedDevices, clearedAlerts };
    });

    if (result.clearedAlerts.length > 0) {
      broadcastAlertEvent({
        type: 'iot_alert_cleared',
        alerts: result.clearedAlerts
      });
    } else if (result.offlinedDevices.length > 0) {
      broadcastAlertEvent({
        type: 'iot_device_offline',
        devices: result.offlinedDevices
      });
    }
  } catch {
    // Ignore when DB is not configured
  }
}
