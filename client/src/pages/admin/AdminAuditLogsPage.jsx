import { useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../../services/api';
import { formatTimestamp } from '../../utils/formatters';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Audit Logs | Road Alerts Admin';
    api
      .get('/admin/audit-logs')
      .then((res) => setLogs(res.data.logs || []))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Immutable Audit Logs</h1>
          <p className="page-description">Chronological record of governance, moderation, and IoT events.</p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading audit logs…</strong>
        </div>
      ) : logs.length === 0 ? (
        <div className="card empty-state">
          <strong>No audit log entries recorded yet</strong>
        </div>
      ) : (
        <div className="card">
          <div tabIndex={0} role="region" aria-label="Audit logs" className="table-wrapper">
            <table className="data-table">
              <caption>Recent system audit trail</caption>
              <thead>
                <tr>
                  <th scope="col">Timestamp</th>
                  <th scope="col">Action</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Transition</th>
                  <th scope="col">Reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <th scope="row" className="mono">
                      {formatTimestamp(l.created_at)}
                    </th>
                    <td data-label="Action" className="mono">
                      {l.action}
                    </td>
                    <td data-label="Actor">
                      {l.actor_name || l.actor_role}
                    </td>
                    <td data-label="Transition">
                      {l.previous_status || l.new_status
                        ? `${l.previous_status || '—'} → ${l.new_status || '—'}`
                        : '—'}
                    </td>
                    <td data-label="Reason">{l.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
