import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { api, getApiErrorMessage } from '../../services/api';
import { formatShortDateTime } from '../../utils/formatters';

export default function AdminApprovalsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/official-requests', { params: { status: 'all' } });
      setRequests(res.data.requests || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Official Approvals | Road Alerts Admin';
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async (reqItem) => {
    try {
      await api.patch(`/admin/official-requests/${reqItem.id}`, { decision: 'approved' });
      await loadRequests();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    setBusy(true);
    try {
      await api.patch(`/admin/official-requests/${rejectTarget.id}`, {
        decision: 'rejected',
        rejection_reason: rejectReason
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadRequests();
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
          <h1 className="page-title">Government Official Registration Approvals</h1>
          <p className="page-description">
            Verify department credentials before granting official announcement permissions.
          </p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading requests…</strong>
        </div>
      ) : requests.length === 0 ? (
        <div className="card empty-state">
          <strong>No official registration requests yet</strong>
        </div>
      ) : (
        <div className="card-grid">
          {requests.map((r) => (
            <article key={r.id} className="card">
              <div className="panel-header" style={{ marginBlockEnd: '0.4rem' }}>
                <strong>{r.full_name}</strong>
                <span
                  className={`badge ${
                    r.status === 'approved'
                      ? 'badge--green'
                      : r.status === 'pending'
                        ? 'badge--amber'
                        : 'badge--red'
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <dl className="meta-list">
                <div className="meta-row">
                  <dt>Email</dt>
                  <dd>{r.email}</dd>
                </div>
                {r.phone && (
                  <div className="meta-row">
                    <dt>Phone</dt>
                    <dd className="mono">{r.phone}</dd>
                  </div>
                )}
                <div className="meta-row">
                  <dt>Location</dt>
                  <dd>{r.area ? `${r.area}, ${r.city || 'Vijayawada'}` : r.city || 'Vijayawada'}</dd>
                </div>
                <div className="meta-row">
                  <dt>Department</dt>
                  <dd>{r.department_name}</dd>
                </div>
                {r.official_role && (
                  <div className="meta-row">
                    <dt>Official Role</dt>
                    <dd>{r.official_role}</dd>
                  </div>
                )}
                <div className="meta-row">
                  <dt>Badge / Employee ID</dt>
                  <dd className="mono">{r.employee_badge_id}</dd>
                </div>
                <div className="meta-row">
                  <dt>Submitted</dt>
                  <dd>{formatShortDateTime(r.created_at)}</dd>
                </div>
              </dl>

              {r.status === 'pending' && (
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn--sm btn--green"
                    onClick={() => handleApprove(r)}
                  >
                    Approve Official
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--danger"
                    onClick={() => {
                      setRejectTarget(r);
                      setRejectReason('');
                    }}
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject Official Application"
        confirmLabel="Reject"
        confirmTone="danger"
        busy={busy}
        onConfirm={handleReject}
        onCancel={() => setRejectTarget(null)}
      >
        <div className="field">
          <label htmlFor="off-rej-reason">Rejection Reason (Required)</label>
          <textarea
            id="off-rej-reason"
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
