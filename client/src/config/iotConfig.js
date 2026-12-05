function parsePositiveNumber(rawValue, fallback) {
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const DEVICE_METADATA = Object.freeze({
  deviceId: 'device01',
  deviceName: 'VVIT Campus Monitoring Device',
  projectName: 'Road Alerts',
  collegeName: 'Vasireddy Venkatadri Institute of Technology (VVIT)',
  locationName: 'VVIT Campus',
  address: 'Nambur, Pedakakani Mandal, Guntur District, Andhra Pradesh 522508, India',
  serviceArea: 'Vijayawada – Guntur Corridor (Fixed Prototype)',
  hardware: {
    mcu: 'ESP32 DevKit',
    waterPresenceSensor: 'HW-038 Water Sensor (threshold > 1800)',
    waterLevelSensor: 'AJ-SR04M Waterproof Ultrasonic (median-filtered)',
    publishIntervalSec: 2,
    protocol: 'MQTT over TLS (port 8883)',
    retainedMessages: true
  },
  coordinatesAvailable: false,
  latitude: null,
  longitude: null
});

export const MQTT_CONFIG = Object.freeze({
  brokerUrl:
    import.meta.env.VITE_MQTT_BROKER_URL?.trim() ||
    'wss://c3b77a27.ala.asia-southeast1.emqxsl.com:8084/mqtt',
  topic:
    import.meta.env.VITE_MQTT_TOPIC?.trim() ||
    'roadalerts/device01/waterlevel',
  username: import.meta.env.VITE_MQTT_USERNAME?.trim() || '',
  password: import.meta.env.VITE_MQTT_PASSWORD || ''
});

export const DEFAULT_THRESHOLDS = Object.freeze({
  warningCm: parsePositiveNumber(import.meta.env.VITE_WATER_WARNING_CM, 5),
  criticalCm: parsePositiveNumber(import.meta.env.VITE_WATER_CRITICAL_CM, 15),
  offlineTimeoutSec: parsePositiveNumber(
    import.meta.env.VITE_DEVICE_OFFLINE_TIMEOUT_SEC,
    10
  ),
  maxRecentReadings: parsePositiveNumber(
    import.meta.env.VITE_MAX_RECENT_READINGS,
    30
  )
});
