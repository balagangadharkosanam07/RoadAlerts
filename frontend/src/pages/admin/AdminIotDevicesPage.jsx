import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../../services/api';
import { formatTimestamp } from '../../utils/formatters';

export default function AdminIotDevicesPage() {
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState('');
  const [newSecret, setNewSecret] = useState('');
  const [form, setForm] = useState({
    device_code: '',
    device_name: '',
    college_name: '',
    location_name: '',
    address: '',
    warning_cm: 5,
    critical_cm: 15,
    recovery_cm: 3,
    offline_timeout_sec: 10
  });

  const loadDevices = useCallback(async () => {
    try {
      const res = await api.get('/iot/devices');
      setDevices(res.data.devices || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    document.title = 'IoT Device Management | Road Alerts Admin';
    loadDevices();
  }, [loadDevices]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setNewSecret('');
    try {
      const res = await api.post('/iot/devices', form);
      setNewSecret(res.data.oneTimeDeviceSecret || '');
      setForm({
        device_code: '',
        device_name: '',
        college_name: '',
        location_name: '',
        address: '',
        warning_cm: 5,
        critical_cm: 15,
        recovery_cm: 3,
        offline_timeout_sec: 10
      });
      await loadDevices();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const toggleDevice = async (dev) => {
    try {
      await api.patch(`/iot/devices/${dev.id}`, { is_enabled: !dev.is_enabled });
      await loadDevices();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">IoT Device Management</h1>
          <p className="page-description">
            Manage ESP32 monitoring nodes, thresholds, and device authentication.
          </p>
        </div>
        <Link to="/iot-live" className="btn btn--primary">
          Open Live 2s Monitor
        </Link>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {newSecret && (
        <div className="banner banner--success" role="status">
          <div className="banner-body">
            <div>
              <p className="banner-title">Device Registered — Save This Secret Once</p>
              <p className="banner-text mono">{newSecret}</p>
            </div>
          </div>
        </div>
      )}

      <form className="card" onSubmit={handleRegister} style={{ marginBlockEnd: '1.25rem' }}>
        <h2 className="panel-title" style={{ marginBlockEnd: '0.75rem' }}>
          Register New IoT Device
        </h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="dev-code">Device ID</label>
            <input
              id="dev-code"
              className="input mono"
              placeholder="e.g., device02"
              value={form.device_code}
              onChange={(e) => setForm((f) => ({ ...f, device_code: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dev-name">Device Name</label>
            <input
              id="dev-name"
              className="input"
              value={form.device_name}
              onChange={(e) => setForm((f) => ({ ...f, device_name: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dev-loc">Location Name</label>
            <input
              id="dev-loc"
              className="input"
              value={form.location_name}
              onChange={(e) => setForm((f) => ({ ...f, location_name: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dev-addr">Address</label>
            <input
              id="dev-addr"
              className="input"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dev-warn">Warning (cm)</label>
            <input
              id="dev-warn"
              className="input mono"
              type="number"
              step="0.5"
              value={form.warning_cm}
              onChange={(e) => setForm((f) => ({ ...f, warning_cm: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="dev-crit">Critical (cm)</label>
            <input
              id="dev-crit"
              className="input mono"
              type="number"
              step="0.5"
              value={form.critical_cm}
              onChange={(e) => setForm((f) => ({ ...f, critical_cm: e.target.value }))}
            />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Register Device
          </button>
        </div>
      </form>

      <div className="card-grid">
        {devices.map((d) => (
          <article key={d.id} className="card status-card status-card--blue">
            <div className="panel-header" style={{ marginBlockEnd: '0.4rem' }}>
              <strong className="mono">{d.device_code}</strong>
              <span className={`badge ${d.status === 'online' ? 'badge--green' : 'badge--neutral'}`}>
                {d.status}
              </span>
            </div>
            <h2 className="panel-title">{d.device_name}</h2>
            <p className="panel-subtitle">
              {d.location_name} — {d.address}
            </p>
            <dl className="meta-list" style={{ marginBlock: '0.6rem' }}>
              <div className="meta-row">
                <dt>Thresholds</dt>
                <dd className="mono">
                  Warn {d.warning_cm} cm / Crit {d.critical_cm} cm / Rec {d.recovery_cm} cm
                </dd>
              </div>
              <div className="meta-row">
                <dt>Last Seen</dt>
                <dd>{formatTimestamp(d.last_seen_at)}</dd>
              </div>
            </dl>
            <button type="button" className="btn btn--sm" onClick={() => toggleDevice(d)}>
              {d.is_enabled ? 'Disable Device' : 'Enable Device'}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
