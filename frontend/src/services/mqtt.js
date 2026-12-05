import mqtt from 'mqtt';

export const MQTT_STATUS = Object.freeze({
  IDLE: 'idle',
  CONFIG_REQUIRED: 'config_required',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  OFFLINE: 'offline',
  ERROR: 'error',
  DISCONNECTED: 'disconnected'
});

export function parseTelemetryPayload(rawBuffer, expectedDeviceId = 'device01') {
  let rawString;
  try {
    rawString = typeof rawBuffer === 'string' ? rawBuffer : rawBuffer.toString('utf8');
  } catch {
    return { ok: false, error: 'Unable to decode MQTT payload bytes as UTF-8.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawString);
  } catch {
    return { ok: false, error: `Invalid JSON payload received: "${rawString.slice(0, 80)}"` };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Sensor payload must be a JSON object.' };
  }

  if (typeof parsed.device_id !== 'string' || !parsed.device_id.trim()) {
    return { ok: false, error: 'Missing required field: device_id.' };
  }

  if (expectedDeviceId && parsed.device_id !== expectedDeviceId) {
    return {
      ok: false,
      error: `Unexpected device_id "${parsed.device_id}" (expected "${expectedDeviceId}").`
    };
  }

  if (typeof parsed.water_detected !== 'boolean') {
    return { ok: false, error: 'Missing or invalid boolean field: water_detected.' };
  }

  let waterLevelCm = null;
  if (parsed.water_level_cm !== null && parsed.water_level_cm !== undefined) {
    const numericLevel = Number(parsed.water_level_cm);
    if (!Number.isFinite(numericLevel) || numericLevel < 0) {
      return {
        ok: false,
        error: `Invalid water_level_cm reading: ${String(parsed.water_level_cm)}`
      };
    }
    waterLevelCm = Number(numericLevel.toFixed(2));
  }

  return {
    ok: true,
    data: {
      device_id: parsed.device_id,
      water_detected: parsed.water_detected,
      water_level_cm: waterLevelCm
    }
  };
}

export function createMqttSubscriber({
  brokerUrl,
  topic,
  username,
  password,
  expectedDeviceId = 'device01',
  onStatusChange,
  onMessage,
  onPayloadError
}) {
  if (!brokerUrl || !topic) {
    onStatusChange?.(MQTT_STATUS.CONFIG_REQUIRED, 'Broker URL or topic is not configured.');
    return { disconnect: () => {} };
  }

  if (!username || !password) {
    onStatusChange?.(
      MQTT_STATUS.CONFIG_REQUIRED,
      'EMQX read-only subscriber credentials are not set in frontend/.env (VITE_MQTT_USERNAME / VITE_MQTT_PASSWORD).'
    );
    return { disconnect: () => {} };
  }

  const clientId = `roadalerts-web-${Math.random().toString(16).slice(2, 10)}`;
  let isClosing = false;

  onStatusChange?.(MQTT_STATUS.CONNECTING, `Connecting to ${brokerUrl}…`);

  const client = mqtt.connect(brokerUrl, {
    clientId,
    username,
    password,
    clean: true,
    protocolVersion: 4,
    keepalive: 30,
    reconnectPeriod: 4000,
    connectTimeout: 10000
  });

  client.on('connect', () => {
    if (isClosing) return;
    onStatusChange?.(MQTT_STATUS.CONNECTED, `Connected via WSS; subscribing to ${topic}`);
    client.subscribe(topic, { qos: 0 }, (err) => {
      if (err) {
        onStatusChange?.(
          MQTT_STATUS.ERROR,
          `Subscription failed for "${topic}": ${err.message}`
        );
      }
    });
  });

  client.on('reconnect', () => {
    if (isClosing) return;
    onStatusChange?.(MQTT_STATUS.RECONNECTING, 'Connection lost. Attempting automatic reconnect…');
  });

  client.on('offline', () => {
    if (isClosing) return;
    onStatusChange?.(MQTT_STATUS.OFFLINE, 'MQTT client offline. Waiting for network/broker.');
  });

  client.on('close', () => {
    if (isClosing) return;
    onStatusChange?.(MQTT_STATUS.DISCONNECTED, 'Disconnected from EMQX broker.');
  });

  client.on('error', (err) => {
    if (isClosing) return;
    onStatusChange?.(MQTT_STATUS.ERROR, `MQTT error: ${err?.message || 'Unknown error'}`);
  });

  client.on('message', (incomingTopic, payload, packet) => {
    if (incomingTopic !== topic) return;
    const receivedAt = Date.now();
    const validation = parseTelemetryPayload(payload, expectedDeviceId);
    if (!validation.ok) {
      onPayloadError?.(validation.error, receivedAt);
      return;
    }
    onMessage?.({
      ...validation.data,
      receivedAt,
      retained: Boolean(packet?.retain)
    });
  });

  return {
    disconnect: () => {
      isClosing = true;
      try {
        client.end(true);
      } catch {
        // Ignore teardown error
      }
      onStatusChange?.(MQTT_STATUS.DISCONNECTED, 'Disconnected.');
    }
  };
}
