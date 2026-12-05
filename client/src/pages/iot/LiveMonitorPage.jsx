import { useEffect } from 'react';
import {
  Activity,
  Clock,
  Droplets,
  Gauge,
  MapPin,
  Radio,
  RefreshCw,
  ShieldAlert,
  Wifi
} from 'lucide-react';
import ConnectionBanner from '../../components/iot/ConnectionBanner';
import DeviceMetadataCard from '../../components/iot/DeviceMetadataCard';
import ReadingsTable from '../../components/iot/ReadingsTable';
import StatusCard from '../../components/iot/StatusCard';
import ThresholdConfigPanel from '../../components/iot/ThresholdConfigPanel';
import WaterLevelChart from '../../components/iot/WaterLevelChart';
import { DEVICE_METADATA } from '../../config/iotConfig';
import { useDeviceTelemetry } from '../../hooks/useDeviceTelemetry';
import { MQTT_STATUS } from '../../services/mqtt';
import {
  formatElapsedSeconds,
  formatTimestamp,
  formatWaterLevel
} from '../../utils/formatters';
import { SEVERITY_LEVELS } from '../../utils/severity';

function mapSeverityTone(level) {
  switch (level) {
    case SEVERITY_LEVELS.CRITICAL:
      return 'red';
    case SEVERITY_LEVELS.WARNING:
      return 'amber';
    case SEVERITY_LEVELS.NORMAL:
      return 'green';
    default:
      return 'neutral';
  }
}

function mapMqttTone(status) {
  switch (status) {
    case MQTT_STATUS.CONNECTED:
      return 'green';
    case MQTT_STATUS.CONNECTING:
    case MQTT_STATUS.RECONNECTING:
    case MQTT_STATUS.CONFIG_REQUIRED:
      return 'amber';
    case MQTT_STATUS.ERROR:
      return 'red';
    default:
      return 'neutral';
  }
}

function formatMqttLabel(status) {
  switch (status) {
    case MQTT_STATUS.CONNECTED:
      return 'Connected';
    case MQTT_STATUS.CONNECTING:
      return 'Connecting…';
    case MQTT_STATUS.RECONNECTING:
      return 'Reconnecting…';
    case MQTT_STATUS.CONFIG_REQUIRED:
      return 'Not Configured';
    case MQTT_STATUS.ERROR:
      return 'Connection Error';
    case MQTT_STATUS.OFFLINE:
      return 'Client Offline';
    default:
      return 'Disconnected';
  }
}

export default function LiveMonitorPage() {
  const telemetry = useDeviceTelemetry();

  useEffect(() => {
    document.title = 'Live IoT Monitor | Road Alerts';
  }, []);

  const {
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
    activeConfig,
    thresholds,
    reconnect,
    connectWithSessionCredentials,
    clearSessionCredentials,
    updateThresholds,
    resetThresholds
  } = telemetry;

  const waterDetectionValue = !latestReading
    ? 'Awaiting Data'
    : latestReading.water_detected
      ? 'Detected'
      : 'Not Detected';

  const waterDetectionTone = !latestReading
    ? 'neutral'
    : !isDeviceOnline
      ? 'neutral'
      : latestReading.water_detected
        ? 'amber'
        : 'green';

  const freshnessBadge =
    dataFreshness === 'live'
      ? 'Live 2s Stream'
      : dataFreshness === 'retained_initial'
        ? 'Retained Initial'
        : dataFreshness === 'none'
          ? 'No Packets Yet'
          : 'Last Known (Stale)';

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Live IoT Road Monitoring Dashboard</h1>
          <p className="page-description">
            Real-time 2-second telemetry from <strong>{DEVICE_METADATA.deviceId}</strong> at{' '}
            {DEVICE_METADATA.locationName} ({DEVICE_METADATA.collegeName}) via EMQX Cloud
            Secure WebSockets.
          </p>
        </div>

        <div className="page-actions">
          <button type="button" className="btn" onClick={reconnect}>
            <RefreshCw size={15} aria-hidden="true" />
            Reconnect WSS
          </button>
        </div>
      </div>

      <ConnectionBanner
        mqttStatus={mqttStatus}
        mqttStatusMessage={mqttStatusMessage}
        isDeviceOnline={isDeviceOnline}
        hasLatestReading={Boolean(latestReading)}
        payloadError={payloadError}
        activeConfig={activeConfig}
        onReconnect={reconnect}
        onConnectSession={connectWithSessionCredentials}
        onClearSession={clearSessionCredentials}
      />

      <section aria-label="Live device status cards" className="status-grid">
        <StatusCard
          label="Device Status"
          value={isDeviceOnline ? 'Online' : 'Offline'}
          tone={isDeviceOnline ? 'blue' : 'neutral'}
          icon={Radio}
          badgeText={DEVICE_METADATA.deviceId}
          meta={`Timeout: ${thresholds.offlineTimeoutSec}s · ${totalPacketsReceived} packets`}
        />

        <StatusCard
          label="MQTT Broker Status"
          value={formatMqttLabel(mqttStatus)}
          tone={mapMqttTone(mqttStatus)}
          icon={Wifi}
          badgeText={isMqttConnected ? 'WSS Active' : 'EMQX WSS'}
          meta={mqttStatusMessage}
        />

        <StatusCard
          label="Water Detection (HW-038)"
          value={waterDetectionValue}
          tone={waterDetectionTone}
          icon={Droplets}
          badgeText={freshnessBadge}
          meta={
            latestReading
              ? latestReading.water_detected
                ? 'Surface moisture sensor triggered'
                : 'Surface moisture sensor dry'
              : 'Waiting for valid JSON payload'
          }
        />

        <StatusCard
          label="Current Water Level (AJ-SR04M)"
          value={formatWaterLevel(latestReading)}
          valueMono
          tone={mapSeverityTone(severity.level)}
          icon={Gauge}
          meta={
            latestReading && !latestReading.water_detected
              ? 'Ultrasonic level omitted (null) when dry'
              : `Warn ≥ ${thresholds.warningCm} cm · Crit ≥ ${thresholds.criticalCm} cm`
          }
        />

        <StatusCard
          label="Road Hazard Severity"
          value={severity.label}
          tone={mapSeverityTone(severity.level)}
          icon={ShieldAlert}
          meta={severity.summary}
        />

        <StatusCard
          label="Monitoring Location"
          value={DEVICE_METADATA.locationName}
          tone="blue"
          icon={MapPin}
          meta="VVIT · Nambur, Guntur District, AP"
        />

        <StatusCard
          label="Last Received Update"
          value={formatElapsedSeconds(latestReading?.receivedAt, nowMs)}
          valueMono
          tone={isDeviceOnline ? 'green' : 'neutral'}
          icon={Clock}
          meta={formatTimestamp(latestReading?.receivedAt)}
        />

        <StatusCard
          label="Publish Cadence"
          value="Every 2s"
          tone="blue"
          icon={Activity}
          meta="ESP32 MQTT over TLS → EMQX Cloud"
        />
      </section>

      <div className="dashboard-split">
        <WaterLevelChart recentReadings={recentReadings} thresholds={thresholds} />
        <DeviceMetadataCard activeConfig={activeConfig} />
      </div>

      <div style={{ marginBlockEnd: '1.25rem' }}>
        <ReadingsTable recentReadings={recentReadings} thresholds={thresholds} />
      </div>

      <ThresholdConfigPanel
        thresholds={thresholds}
        onUpdateThresholds={updateThresholds}
        onResetThresholds={resetThresholds}
      />
    </div>
  );
}
