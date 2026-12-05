import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MapPin,
  ThumbsDown,
  ThumbsUp,
  Trash2
} from 'lucide-react';
import MapView from '../../components/alerts/MapView';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { supabase } from '../../services/supabaseClient';
import { buildGoogleMapsLink, formatTimestamp } from '../../utils/formatters';
import {
  getAlertSeverityBadge,
  getAlertSourceMeta,
  getAlertStatusBadge
} from '../../utils/severity';

export default function AlertDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const dashboardHome =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'official'
        ? '/official'
        : '/citizen';
  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(dashboardHome);
  };
  const [alert, setAlert] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [resolveOpen, setResolveOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removalReason, setRemovalReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAlert = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/alerts/${id}`);
      setAlert(res.data.alert);
      setDuplicates(res.data.duplicateCandidates || []);
      document.title = `${res.data.alert.title} | Road Alerts`;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load alert details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAlert();
  }, [loadAlert]);

  useEffect(() => {
    if (!supabase || !id) return undefined;
    const channel = supabase
      .channel(`alert-detail-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'alerts', filter: `id=eq.${id}` },
        () => loadAlert()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, loadAlert]);

  const handleVote = async (voteType) => {
    if (!isAuthenticated) return;
    setActionError('');
    try {
      if (alert.user_vote === voteType) {
        const res = await api.delete(`/alerts/${id}/vote`);
        setAlert((prev) => ({ ...prev, ...res.data }));
      } else {
        const res = await api.put(`/alerts/${id}/vote`, { vote_type: voteType });
        setAlert((prev) => ({ ...prev, ...res.data }));
      }
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    }
  };

  const handleResolve = async () => {
    setBusy(true);
    setActionError('');
    try {
      await api.patch(`/alerts/${id}/resolve`, { resolution_note: resolutionNote });
      setResolveOpen(false);
      await loadAlert();
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!removalReason.trim()) return;
    setBusy(true);
    setActionError('');
    try {
      await api.patch(`/alerts/${id}/remove`, { removal_reason: removalReason });
      setRemoveOpen(false);
      await loadAlert();
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="card empty-state" role="status">
          <strong>Loading alert details…</strong>
        </div>
      </div>
    );
  }

  if (error || !alert) {
    return (
      <div>
        <div className="banner banner--danger" role="alert">
          <div className="banner-body">
            <div>
              <p className="banner-title">Alert Unavailable</p>
              <p className="banner-text">{error || 'Alert could not be found.'}</p>
            </div>
          </div>
          <button type="button" className="btn" onClick={handleBack}>
            Back
          </button>
        </div>
      </div>
    );
  }

  const sourceMeta = getAlertSourceMeta(alert.source_type);
  const severityMeta = getAlertSeverityBadge(alert.severity);
  const statusMeta = getAlertStatusBadge(alert.status);
  const gmapsLink = buildGoogleMapsLink(alert.latitude, alert.longitude);
  const canModerate = user && ['official', 'admin'].includes(user.role);

  return (
    <div>
      <div style={{ marginBlockEnd: '1rem' }}>
        <button type="button" className="btn btn--sm" onClick={handleBack}>
          <ArrowLeft size={14} aria-hidden="true" />
          Back
        </button>
      </div>

      {actionError && (
        <div className="banner banner--danger" role="alert">
          <div className="banner-body">
            <p className="banner-text">{actionError}</p>
          </div>
        </div>
      )}

      <div className="dashboard-split">
        <article className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBlockEnd: '0.75rem' }}>
            <span className={`badge ${sourceMeta.badgeClass}`}>{sourceMeta.label}</span>
            <span className={`badge ${severityMeta.badgeClass}`}>{severityMeta.label}</span>
            <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
          </div>

          <h1 className="page-title">{alert.title}</h1>
          <p style={{ marginTop: '0.75rem', lineHeight: 1.65 }}>{alert.description}</p>

          {alert.custom_category_detail && (
            <p className="muted" style={{ fontSize: '0.88rem' }}>
              <strong>Custom Detail:</strong> {alert.custom_category_detail}
            </p>
          )}

          {alert.images?.length > 0 && (
            <div style={{ marginBlock: '1rem', display: 'grid', gap: '0.75rem' }}>
              {alert.images.map((img) => (
                <img
                  key={img.id}
                  src={img.public_url}
                  alt={`Evidence for ${alert.title}`}
                  style={{
                    inlineSize: '100%',
                    maxBlockSize: '420px',
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-md)'
                  }}
                />
              ))}
            </div>
          )}

          {/* Voting Controls */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              paddingBlockStart: '1rem',
              marginBlockStart: '1rem',
              borderBlockStart: '1px solid var(--color-border)'
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                className={`btn btn--sm ${alert.user_vote === 'like' ? 'btn--primary' : ''}`}
                disabled={!isAuthenticated}
                onClick={() => handleVote('like')}
                aria-pressed={alert.user_vote === 'like'}
              >
                <ThumbsUp size={15} aria-hidden="true" />
                Helpful ({alert.like_count ?? 0})
              </button>
              <button
                type="button"
                className={`btn btn--sm ${alert.user_vote === 'dislike' ? 'btn--danger' : ''}`}
                disabled={!isAuthenticated}
                onClick={() => handleVote('dislike')}
                aria-pressed={alert.user_vote === 'dislike'}
              >
                <ThumbsDown size={15} aria-hidden="true" />
                Dislike ({alert.dislike_count ?? 0})
              </button>
              {!isAuthenticated && (
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  <Link to="/login">Log in</Link> to vote
                </span>
              )}
            </div>

            {canModerate && alert.status !== 'removed' && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {alert.status !== 'resolved' && (
                  <button
                    type="button"
                    className="btn btn--sm btn--green"
                    onClick={() => setResolveOpen(true)}
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Resolve
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--sm btn--danger"
                  onClick={() => setRemoveOpen(true)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Soft Remove
                </button>
              </div>
            )}
          </div>
        </article>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <section className="card">
            <h2 className="panel-title" style={{ marginBlockEnd: '0.75rem' }}>
              Location &amp; Metadata
            </h2>
            <dl className="meta-list">
              <div className="meta-row">
                <dt>Category</dt>
                <dd>{alert.category_name}</dd>
              </div>
              <div className="meta-row">
                <dt>Road / Street</dt>
                <dd>{alert.road_name}</dd>
              </div>
              <div className="meta-row">
                <dt>Area &amp; City</dt>
                <dd>
                  {alert.area}, {alert.city}
                </dd>
              </div>
              {alert.exact_location && (
                <div className="meta-row">
                  <dt>Landmark</dt>
                  <dd>{alert.exact_location}</dd>
                </div>
              )}
              <div className="meta-row">
                <dt>Coordinates</dt>
                <dd className="mono">
                  {alert.latitude !== null && alert.longitude !== null
                    ? `${alert.latitude}, ${alert.longitude}`
                    : 'Not assigned'}
                </dd>
              </div>
              <div className="meta-row">
                <dt>Published</dt>
                <dd>{formatTimestamp(alert.created_at)}</dd>
              </div>
              {alert.expires_at && (
                <div className="meta-row">
                  <dt>Expires At</dt>
                  <dd>{formatTimestamp(alert.expires_at)}</dd>
                </div>
              )}
              {alert.department_name && (
                <div className="meta-row">
                  <dt>Department</dt>
                  <dd>{alert.department_name}</dd>
                </div>
              )}
              {alert.author_name && (
                <div className="meta-row">
                  <dt>Reported By</dt>
                  <dd>{alert.author_name}</dd>
                </div>
              )}
              {alert.resolution_note && (
                <div className="meta-row">
                  <dt>Resolution Note</dt>
                  <dd>{alert.resolution_note}</dd>
                </div>
              )}
            </dl>

            {gmapsLink && (
              <div style={{ marginBlockStart: '0.85rem' }}>
                <a href={gmapsLink} target="_blank" rel="noreferrer" className="btn btn--sm">
                  <ExternalLink size={14} aria-hidden="true" />
                  Open in Google Maps
                </a>
              </div>
            )}
          </section>

          {alert.source_type === 'iot' && (
            <section className="card">
              <h2 className="panel-title" style={{ marginBlockEnd: '0.75rem' }}>
                IoT Sensor Details
              </h2>
              <dl className="meta-list">
                <div className="meta-row">
                  <dt>Device ID</dt>
                  <dd className="mono">{alert.iot_device_code || '—'}</dd>
                </div>
                <div className="meta-row">
                  <dt>Connectivity</dt>
                  <dd>{alert.iot_device_status || 'Unknown'}</dd>
                </div>
                <div className="meta-row">
                  <dt>Last Communication</dt>
                  <dd>{formatTimestamp(alert.iot_last_seen_at)}</dd>
                </div>
                {alert.latest_sensor_reading && (
                  <>
                    <div className="meta-row">
                      <dt>Water Detected</dt>
                      <dd>{alert.latest_sensor_reading.water_detected ? 'Yes' : 'No'}</dd>
                    </div>
                    <div className="meta-row">
                      <dt>Latest Level</dt>
                      <dd className="mono">
                        {alert.latest_sensor_reading.water_level_cm !== null
                          ? `${alert.latest_sensor_reading.water_level_cm} cm`
                          : 'Unavailable'}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </section>
          )}

          {alert.latitude !== null && alert.longitude !== null && (
            <section className="card">
              <h2 className="panel-title" style={{ marginBlockEnd: '0.65rem' }}>
                <MapPin size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                Location Map
              </h2>
              <MapView mode="display" markers={[alert]} />
            </section>
          )}

          {canModerate && duplicates.length > 0 && (
            <section className="card">
              <h2 className="panel-title">Possible Nearby Duplicates</h2>
              <ul style={{ paddingInlineStart: '1.1rem', margin: '0.5rem 0 0', fontSize: '0.85rem' }}>
                {duplicates.map((dup) => (
                  <li key={dup.id}>
                    <Link to={`/alerts/${dup.id}`}>{dup.title}</Link> ({Math.round(dup.distance_meters)}m)
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={resolveOpen}
        title="Resolve Road Alert"
        message="Mark this incident as resolved. It will remain preserved in historical records."
        confirmLabel="Mark Resolved"
        confirmTone="green"
        busy={busy}
        onConfirm={handleResolve}
        onCancel={() => setResolveOpen(false)}
      >
        <div className="field">
          <label htmlFor="resolve-note">Resolution Note</label>
          <textarea
            id="resolve-note"
            className="textarea"
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            placeholder="Describe action taken (e.g., water pumped, road cleared)."
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={removeOpen}
        title="Soft Remove Alert"
        message="This hides the alert from active public feeds while preserving audit history."
        confirmLabel="Remove Alert"
        confirmTone="danger"
        busy={busy}
        onConfirm={handleRemove}
        onCancel={() => setRemoveOpen(false)}
      >
        <div className="field">
          <label htmlFor="remove-reason">Removal Reason (Required)</label>
          <textarea
            id="remove-reason"
            className="textarea"
            value={removalReason}
            onChange={(e) => setRemovalReason(e.target.value)}
            placeholder="Reason for removing this alert from active view."
            required
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
