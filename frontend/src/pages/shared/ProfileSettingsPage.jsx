import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

export default function ProfileSettingsPage({ mode = 'profile' }) {
  const { user, settings, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [inAppAlerts, setInAppAlerts] = useState(settings?.in_app_alerts ?? true);
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState(settings?.nearby_radius_km ?? 10);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title =
      mode === 'settings' ? 'Settings | Road Alerts' : 'My Profile | Road Alerts';
  }, [mode]);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved('');
    try {
      await api.patch('/auth/me', {
        full_name: fullName,
        phone,
        in_app_alerts: inAppAlerts,
        nearby_radius_km: Number(nearbyRadiusKm)
      });
      await refreshProfile();
      setSaved('Changes saved successfully.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{mode === 'settings' ? 'Settings' : 'My Profile'}</h1>
          <p className="page-description">Manage your account details and notification preferences.</p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}
      {saved && (
        <div className="banner banner--success" role="status">
          <p className="banner-text">{saved}</p>
        </div>
      )}

      <form className="card" onSubmit={handleSave} style={{ maxInlineSize: '640px' }}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="prof-email">Email Address</label>
            <input id="prof-email" className="input" type="email" value={user?.email || ''} disabled />
          </div>

          <div className="field">
            <label htmlFor="prof-role">Account Role</label>
            <input
              id="prof-role"
              className="input"
              type="text"
              value={user?.role?.toUpperCase() || ''}
              disabled
            />
          </div>

          <div className="field">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              className="input"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              className="input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="prof-radius">Nearby Alert Radius (km)</label>
            <input
              id="prof-radius"
              className="input mono"
              type="number"
              min="1"
              max="100"
              value={nearbyRadiusKm}
              onChange={(e) => setNearbyRadiusKm(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginBlockStart: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            id="prof-notif"
            type="checkbox"
            checked={inAppAlerts}
            onChange={(e) => setInAppAlerts(e.target.checked)}
          />
          <label htmlFor="prof-notif">Receive in-app road alert notifications</label>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
