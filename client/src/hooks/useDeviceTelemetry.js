import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_THRESHOLDS,
  DEVICE_METADATA,
  MQTT_CONFIG
} from '../config/iotConfig';
import { createMqttSubscriber, MQTT_STATUS } from '../services/mqtt';
import { evaluateRoadSeverity } from '../utils/severity';

export function useDeviceTelemetry() {
  const [mqttStatus, setMqttStatus] = useState(MQTT_STATUS.IDLE);
  const [mqttStatusMessage, setMqttStatusMessage] = useState('Initializing MQTT client…');
  const [latestReading, setLatestReading] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [payloadError, setPayloadError] = useState(null);
  const [totalPacketsReceived, setTotalPacketsReceived] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [thresholds, setThresholds] = useState(() => ({
    warningCm: DEFAULT_THRESHOLDS.warningCm,
    criticalCm: DEFAULT_THRESHOLDS.criticalCm,
    offlineTimeoutSec: DEFAULT_THRESHOLDS.offlineTimeoutSec
  }));

  const [sessionCredentials, setSessionCredentials] = useState(null);
  const [connectionEpoch, setConnectionEpoch] = useState(0);

  const activeConfig = useMemo(
    () => ({
      brokerUrl: sessionCredentials?.brokerUrl || MQTT_CONFIG.brokerUrl,
      topic: sessionCredentials?.topic || MQTT_CONFIG.topic,
      username: sessionCredentials?.username ?? MQTT_CONFIG.username,
      password: sessionCredentials?.password ?? MQTT_CONFIG.password
    }),
    [sessionCredentials]
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const subscriber = createMqttSubscriber({
      brokerUrl: activeConfig.brokerUrl,
      topic: activeConfig.topic,
      username: activeConfig.username,
      password: activeConfig.password,
      expectedDeviceId: DEVICE_METADATA.deviceId,
      onStatusChange: (status, message) => {
        setMqttStatus(status);
        setMqttStatusMessage(message);
      },
      onPayloadError: (errorMessage, timestamp) => {
        setPayloadError({ message: errorMessage, timestamp });
      },
      onMessage: (reading) => {
        setPayloadError(null);
        setLatestReading(reading);
        setTotalPacketsReceived((c) => c + 1);
        setRecentReadings((prev) =>
          [reading, ...prev].slice(0, DEFAULT_THRESHOLDS.maxRecentReadings)
        );
      }
    });

    return () => subscriber.disconnect();
  }, [activeConfig, connectionEpoch]);

  const isMqttConnected = mqttStatus === MQTT_STATUS.CONNECTED;

  const isDeviceOnline = useMemo(() => {
    if (!isMqttConnected || !latestReading) return false;
    return (nowMs - latestReading.receivedAt) / 1000 <= thresholds.offlineTimeoutSec;
  }, [isMqttConnected, latestReading, nowMs, thresholds.offlineTimeoutSec]);

  const dataFreshness = useMemo(() => {
    if (!latestReading) return 'none';
    if (!isMqttConnected) return 'stale_broker_disconnected';
    if (!isDeviceOnline) return 'stale_device_offline';
    if (latestReading.retained && totalPacketsReceived === 1) return 'retained_initial';
    return 'live';
  }, [latestReading, isMqttConnected, isDeviceOnline, totalPacketsReceived]);

  const severity = useMemo(
    () => evaluateRoadSeverity(latestReading, thresholds, isDeviceOnline),
    [latestReading, thresholds, isDeviceOnline]
  );

  const reconnect = useCallback(() => setConnectionEpoch((n) => n + 1), []);

  const connectWithSessionCredentials = useCallback((creds) => {
    setSessionCredentials({
      brokerUrl: creds.brokerUrl?.trim() || MQTT_CONFIG.brokerUrl,
      topic: creds.topic?.trim() || MQTT_CONFIG.topic,
      username: creds.username?.trim() || '',
      password: creds.password || ''
    });
    setConnectionEpoch((n) => n + 1);
  }, []);

  const clearSessionCredentials = useCallback(() => {
    setSessionCredentials(null);
    setConnectionEpoch((n) => n + 1);
  }, []);

  const updateThresholds = useCallback((nextPartial) => {
    setThresholds((prev) => {
      const warningCm = Math.max(0.5, Number(nextPartial.warningCm ?? prev.warningCm));
      const criticalCm = Math.max(
        warningCm + 0.5,
        Number(nextPartial.criticalCm ?? prev.criticalCm)
      );
      const offlineTimeoutSec = Math.max(
        4,
        Number(nextPartial.offlineTimeoutSec ?? prev.offlineTimeoutSec)
      );
      return { warningCm, criticalCm, offlineTimeoutSec };
    });
  }, []);

  const resetThresholds = useCallback(() => {
    setThresholds({
      warningCm: DEFAULT_THRESHOLDS.warningCm,
      criticalCm: DEFAULT_THRESHOLDS.criticalCm,
      offlineTimeoutSec: DEFAULT_THRESHOLDS.offlineTimeoutSec
    });
  }, []);

  return {
    mqttStatus,
    mqttStatusMessage,
    isMqttConnected,
    isDeviceOnline,
    dataFreshness,
    latestReading,
    recentReadings,
    severity,
    payloadError,
    totalPacketsReceived,
    nowMs,
    activeConfig: {
      brokerUrl: activeConfig.brokerUrl,
      topic: activeConfig.topic,
      hasCredentials: Boolean(activeConfig.username && activeConfig.password),
      usingSessionOverride: Boolean(sessionCredentials)
    },
    thresholds,
    reconnect,
    connectWithSessionCredentials,
    clearSessionCredentials,
    updateThresholds,
    resetThresholds
  };
}
