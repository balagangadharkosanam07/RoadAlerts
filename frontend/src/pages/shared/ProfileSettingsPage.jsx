import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

export default function ProfileSettingsPage() {
  const { user, settings, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Vijayawada');
  const [area, setArea] = useState(user?.area || '');
  const [inAppAlerts, setInAppAlerts] = useState(settings?.in_app_alerts ?? true);
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState(settings?.nearby_radius_km ?? 10);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'My Profile | Road Alerts';
  }, []);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    setCity(user?.city || 'Vijayawada');
    setArea(user?.area || '');
    setInAppAlerts(settings?.in_app_alerts ?? true);
    setNearbyRadiusKm(settings?.nearby_radius_km ?? 10);
  }, [user, settings]);

  const handleCancel = () => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    setCity(user?.city || 'Vijayawada');
    setArea(user?.area || '');
    setInAppAlerts(settings?.in_app_alerts ?? true);
    setNearbyRadiusKm(settings?.nearby_radius_km ?? 10);
    setError('');
    setIsEditing(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved('');
    try {
      await api.patch('/auth/me', {
        full_name: fullName,
        phone,
        city,
        area,
        in_app_alerts: inAppAlerts,
        nearby_radius_km: Number(nearbyRadiusKm)
      });
      await refreshProfile();
      setIsEditing(false);
      setSaved('Profile updated successfully.');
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
          <h1 className="page-title">My Profile</h1>
          <p className="page-description">View your account details and update your information.</p>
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

      {!isEditing ? (
        <section className="card" style={{ maxInlineSize: '640px' }} aria-label="Profile details">
          <dl className="meta-list">
            <div className="meta-row">
              <dt>Full Name</dt>
              <dd>{user?.full_name || '—'}</dd>
            </div>
            <div className="meta-row">
              <dt>Email Address</dt>
              <dd>{user?.email || '—'}</dd>
            </div>
            <div className="meta-row">
              <dt>Phone Number</dt>
              <dd>{user?.phone || 'Not provided'}</dd>
            </div>
            <div className="meta-row">
              <dt>City</dt>
              <dd>{user?.city || 'Vijayawada'}</dd>
            </div>
            <div className="meta-row">
              <dt>Area / Locality</dt>
              <dd>{user?.area || 'Not provided'}</dd>
            </div>
            <div className="meta-row">
              <dt>Account Role</dt>
              <dd style={{ textTransform: 'capitalize' }}>{user?.role || '—'}</dd>
            </div>
            {user?.department_name && (
              <div className="meta-row">
                <dt>Department</dt>
                <dd>{user.department_name}</dd>
              </div>
            )}
            {user?.official_role && (
              <div className="meta-row">
                <dt>Official Role / Designation</dt>
                <dd>{user.official_role}</dd>
              </div>
            )}
            {user?.employee_badge_id && (
              <div className="meta-row">
                <dt>Employee / Badge ID</dt>
                <dd className="mono">{user.employee_badge_id}</dd>
              </div>
            )}
            <div className="meta-row">
              <dt>In-App Notifications</dt>
              <dd>{settings?.in_app_alerts ? 'Enabled' : 'Disabled'}</dd>
            </div>
            <div className="meta-row">
              <dt>Nearby Alert Radius</dt>
              <dd className="mono">{settings?.nearby_radius_km ?? 10} km</dd>
            </div>
          </dl>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setSaved('');
                setIsEditing(true);
              }}
            >
              <Pencil size={15} aria-hidden="true" />
              Edit
            </button>
          </div>
        </section>
      ) : (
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
              <label htmlFor="prof-city">City</label>
              <input
                id="prof-city"
                className="input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="prof-area">Area / Locality</label>
              <input
                id="prof-area"
                className="input"
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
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
            <button type="button" className="btn" onClick={handleCancel} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
