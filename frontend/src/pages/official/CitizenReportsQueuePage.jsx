import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { api, getApiErrorMessage } from '../../services/api';
import { formatShortDateTime } from '../../utils/formatters';
import { getAlertStatusBadge } from '../../utils/severity';

export default function CitizenReportsQueuePage() {
  const [statusFilter, setStatusFilter] = useState('pending_review');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/queue', { params: { status: statusFilter } });
      setReports(res.data.reports || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    document.title = 'Citizen Report Review | Road Alerts';
    loadReports();
  }, [loadReports]);

  const handleVerify = async (report) => {
    try {
      await api.patch(`/reports/${report.id}/verify`, { severity: report.severity });
      await loadReports();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    setBusy(true);
    try {
      await api.patch(`/reports/${rejectTarget.id}/reject`, { rejection_reason: rejectReason });
      setRejectTarget(null);
      setRejectReason('');
      await loadReports();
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
          <h1 className="page-title">Citizen Report Verification</h1>
          <p className="page-description">
            Review citizen-submitted image evidence before activating public road alerts.
          </p>
        </div>

        <select
          aria-label="Filter report status"
          className="select"
          style={{ maxInlineSize: '220px' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="pending_review">Pending Review</option>
          <option value="active">Verified &amp; Active</option>
          <option value="rejected">Rejected</option>
          <option value="all">All Citizen Reports</option>
        </select>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading citizen reports…</strong>
        </div>
      ) : reports.length === 0 ? (
        <div className="card empty-state">
          <strong>No citizen reports in this queue</strong>
        </div>
      ) : (
        <div className="card-grid">
          {reports.map((r) => {
            const st = getAlertStatusBadge(r.status);
            return (
              <article key={r.id} className="card alert-card alert-card--citizen">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span className={`badge ${st.badgeClass}`}>{st.label}</span>
                  <span className="muted" style={{ fontSize: '0.78rem' }}>
                    {formatShortDateTime(r.created_at)}
                  </span>
                </div>
                {r.images?.[0]?.public_url && (
                  <img
                    src={r.images[0].public_url}
                    alt={`Citizen evidence for ${r.title}`}
                    className="alert-card-img"
                  />
                )}
                <h2 className="alert-card-title">
                  <Link to={`/alerts/${r.id}`}>{r.title}</Link>
                </h2>
                <p className="alert-card-desc">{r.description}</p>
                <div className="status-card-meta">
                  {r.road_name}, {r.area} · By {r.author_name || 'Citizen'}
                </div>

                <div className="alert-card-footer">
                  <Link to={`/alerts/${r.id}`} className="btn btn--sm">
                    Inspect
                  </Link>
                  {['pending_review', 'unverified'].includes(r.status) && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn--sm btn--green"
                        onClick={() => handleVerify(r)}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Verify
                      </button>
                      <button
                        type="button"
                        className="btn btn--sm btn--danger"
                        onClick={() => {
                          setRejectTarget(r);
                          setRejectReason('');
                        }}
                      >
                        <XCircle size={14} aria-hidden="true" />
                        Reject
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
        open={Boolean(rejectTarget)}
        title="Reject Citizen Report"
        confirmLabel="Confirm Rejection"
        confirmTone="danger"
        busy={busy}
        onConfirm={handleReject}
        onCancel={() => setRejectTarget(null)}
      >
        <div className="field">
          <label htmlFor="reject-reason">Rejection Reason (Required)</label>
          <textarea
            id="reject-reason"
            className="textarea"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            required
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
