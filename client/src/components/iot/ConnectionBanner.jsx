import { useState } from 'react';
import { AlertTriangle, KeyRound, RefreshCw, WifiOff } from 'lucide-react';
import { MQTT_STATUS } from '../../services/mqtt';

export default function ConnectionBanner({
  mqttStatus,
  mqttStatusMessage,
  isDeviceOnline,
  hasLatestReading,
  payloadError,
  activeConfig,
  onReconnect,
  onConnectSession,
  onClearSession
}) {
  const [showCredForm, setShowCredForm] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [brokerUrl, setBrokerUrl] = useState(activeConfig.brokerUrl);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!username.trim() || !password) return;
    onConnectSession({ brokerUrl, topic: activeConfig.topic, username, password });
    setPassword('');
    setShowCredForm(false);
  };

  return (
    <>
      {mqttStatus === MQTT_STATUS.CONFIG_REQUIRED && (
        <div className="banner banner--warning" role="status">
          <div className="banner-body">
            <KeyRound size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <p className="banner-title">EMQX Read-Only Subscriber Credentials Required</p>
              <p className="banner-text">
                {mqttStatusMessage} No fake sensor readings are shown while disconnected.
              </p>

              {showCredForm && (
                <form onSubmit={handleSubmit} style={{ marginTop: '0.85rem' }}>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="session-broker-url">WSS Broker URL</label>
                      <input
                        id="session-broker-url"
                        className="input mono"
                        type="url"
                        value={brokerUrl}
                        onChange={(e) => setBrokerUrl(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="session-mqtt-user">Subscriber Username</label>
                      <input
                        id="session-mqtt-user"
                        className="input"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="session-mqtt-pass">Subscriber Password</label>
                      <input
                        id="session-mqtt-pass"
                        className="input"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn--primary">
                      Connect Session Only
                    </button>
                    <button type="button" className="btn" onClick={() => setShowCredForm(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {!showCredForm && (
            <button type="button" className="btn" onClick={() => setShowCredForm(true)}>
              <KeyRound size={16} aria-hidden="true" />
              Enter Session Credentials
            </button>
          )}
        </div>
      )}

      {(mqttStatus === MQTT_STATUS.ERROR ||
        mqttStatus === MQTT_STATUS.OFFLINE ||
        mqttStatus === MQTT_STATUS.DISCONNECTED) && (
        <div className="banner banner--danger" role="alert">
          <div className="banner-body">
            <WifiOff size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <p className="banner-title">MQTT Broker Connection Issue</p>
              <p className="banner-text">{mqttStatusMessage}</p>
            </div>
          </div>
          <div className="page-actions">
            <button type="button" className="btn" onClick={onReconnect}>
              <RefreshCw size={15} aria-hidden="true" />
              Retry Connection
            </button>
            {activeConfig.usingSessionOverride && (
              <button type="button" className="btn" onClick={onClearSession}>
                Clear Session Credentials
              </button>
            )}
          </div>
        </div>
      )}

      {mqttStatus === MQTT_STATUS.CONNECTED && !isDeviceOnline && (
        <div className="banner banner--info" role="status">
          <div className="banner-body">
            <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <p className="banner-title">
                {hasLatestReading
                  ? 'ESP32 Device Offline — Showing Last Known Reading'
                  : 'Connected to EMQX — Waiting for ESP32 Telemetry'}
              </p>
              <p className="banner-text">
                {hasLatestReading
                  ? 'No fresh 2-second packet arrived within the offline timeout.'
                  : `Subscribed to ${activeConfig.topic}. Waiting for retained or incoming telemetry.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {payloadError && (
        <div className="banner banner--warning" role="alert">
          <div className="banner-body">
            <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <p className="banner-title">Malformed Sensor Payload Ignored</p>
              <p className="banner-text">{payloadError.message}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
