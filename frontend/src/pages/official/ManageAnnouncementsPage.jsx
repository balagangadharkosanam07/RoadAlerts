import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FilePlus2, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { api, getApiErrorMessage } from '../../services/api';
import { formatShortDateTime } from '../../utils/formatters';
import { getAlertStatusBadge } from '../../utils/severity';

export default function ManageAnnouncementsPage({ scope = 'mine', title = 'My Announcements' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState(null);
  const [mode, setMode] = useState(null); // 'resolve' | 'remove'
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/announcements/mine', { params: { scope } });
      setItems(res.data.announcements || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    document.title = `${title} | Road Alerts`;
    loadItems();
  }, [title, loadItems]);

  const handleConfirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      if (mode === 'resolve') {
        await api.patch(`/alerts/${target.id}/resolve`, { resolution_note: note });
      } else {
        await api.patch(`/alerts/${target.id}/remove`, { removal_reason: note });
      }
      setTarget(null);
      setMode(null);
      setNote('');
      await loadItems();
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
          <h1 className="page-title">{title}</h1>
          <p className="page-description">Resolve cleared advisories or soft-remove outdated notices.</p>
        </div>
        <Link to="/official/announcements/new" className="btn btn--green">
          <FilePlus2 size={16} aria-hidden="true" />
          New Announcement
        </Link>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading announcements…</strong>
        </div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <strong>No announcements found</strong>
        </div>
      ) : (
        <div className="card-grid">
          {items.map((a) => {
            const st = getAlertStatusBadge(a.status);
            return (
              <article key={a.id} className="card alert-card alert-card--government">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span className={`badge ${st.badgeClass}`}>{st.label}</span>
                  <span className="muted" style={{ fontSize: '0.78rem' }}>
                    {formatShortDateTime(a.created_at)}
                  </span>
                </div>
                <h2 className="alert-card-title">
                  <Link to={`/alerts/${a.id}`}>{a.title}</Link>
                </h2>
                <div className="status-card-meta">
                  {a.road_name}, {a.area}
                </div>
                <div className="alert-card-footer">
                  <Link to={`/alerts/${a.id}`} className="btn btn--sm">
                    View Details
                  </Link>
                  {a.status === 'active' && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn--sm btn--green"
                        onClick={() => {
                          setTarget(a);
                          setMode('resolve');
                          setNote('');
                        }}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Resolve
                      </button>
                      <button
                        type="button"
                        className="btn btn--sm btn--danger"
                        onClick={() => {
                          setTarget(a);
                          setMode('remove');
                          setNote('');
                        }}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={mode === 'resolve' ? 'Resolve Announcement' : 'Soft Remove Announcement'}
        confirmLabel={mode === 'resolve' ? 'Resolve' : 'Remove'}
        confirmTone={mode === 'resolve' ? 'green' : 'danger'}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => {
          setTarget(null);
          setMode(null);
        }}
      >
        <div className="field">
          <label htmlFor="ann-action-note">
            {mode === 'resolve' ? 'Resolution Note' : 'Removal Reason (Required)'}
          </label>
          <textarea
            id="ann-action-note"
            className="textarea"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required={mode === 'remove'}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
