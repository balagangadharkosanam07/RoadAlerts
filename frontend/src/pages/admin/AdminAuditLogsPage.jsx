import { useCallback, useEffect, useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { formatTimestamp } from '../../utils/formatters';

const ACTION_META = {
  USER_REGISTERED: { label: 'Citizen Registered', badgeClass: 'badge--blue' },
  OFFICIAL_REGISTRATION_REQUESTED: { label: 'Official Applied', badgeClass: 'badge--amber' },
  OFFICIAL_APPROVED: { label: 'Official Approved', badgeClass: 'badge--green' },
  OFFICIAL_REJECTED: { label: 'Official Rejected', badgeClass: 'badge--red' },
  ADMIN_LOGIN: { label: 'Admin Signed In', badgeClass: 'badge--neutral' },
  USER_ACTIVATED: { label: 'User Activated', badgeClass: 'badge--green' },
  USER_DEACTIVATED: { label: 'User Deactivated', badgeClass: 'badge--red' },
  CITIZEN_REPORT_PUBLISHED: { label: 'Citizen Alert Published', badgeClass: 'badge--orange' },
  CITIZEN_REPORT_SUBMITTED: { label: 'Citizen Report Submitted', badgeClass: 'badge--orange' },
  CITIZEN_REPORT_VERIFIED: { label: 'Citizen Report Verified', badgeClass: 'badge--green' },
  CITIZEN_REPORT_REJECTED: { label: 'Citizen Report Rejected', badgeClass: 'badge--red' },
  GOVERNMENT_ANNOUNCEMENT_CREATED: { label: 'Official Advisory Created', badgeClass: 'badge--green' },
  GOVERNMENT_ANNOUNCEMENT_UPDATED: { label: 'Official Advisory Updated', badgeClass: 'badge--blue' },
  ALERT_RESOLVED: { label: 'Alert Resolved', badgeClass: 'badge--green' },
  ALERT_SOFT_REMOVED: { label: 'Alert Removed', badgeClass: 'badge--red' },
  ALERT_EXPIRED: { label: 'Alert Expired', badgeClass: 'badge--neutral' },
  DUPLICATE_REPORT_LINKED: { label: 'Duplicate Linked', badgeClass: 'badge--amber' },
  DEPARTMENT_CREATED: { label: 'Department Created', badgeClass: 'badge--blue' },
  DEPARTMENT_UPDATED: { label: 'Department Updated', badgeClass: 'badge--blue' },
  IOT_DEVICE_REGISTERED: { label: 'IoT Device Registered', badgeClass: 'badge--blue' },
  IOT_DEVICE_UPDATED: { label: 'IoT Device Updated', badgeClass: 'badge--blue' },
  IOT_THRESHOLDS_UPDATED: { label: 'IoT Thresholds Updated', badgeClass: 'badge--amber' },
  IOT_ALERT_CREATED: { label: 'IoT Alert Triggered', badgeClass: 'badge--red' },
  IOT_ALERT_RECOVERED: { label: 'IoT Alert Recovered', badgeClass: 'badge--green' }
};

const TARGET_TYPE_LABELS = {
  alert: 'Alert',
  user: 'User',
  department: 'Department',
  iot_device: 'IoT Device'
};

function formatAction(action) {
  if (ACTION_META[action]) return ACTION_META[action];
  return {
    label: String(action || 'Event')
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()),
    badgeClass: 'badge--neutral'
  };
}

function formatDetails(log) {
  const parts = [];
  if (log.previous_status && log.new_status) {
    parts.push(`${log.previous_status} → ${log.new_status}`);
  } else if (log.new_status) {
    parts.push(`Status: ${log.new_status}`);
  }
  if (log.reason) {
    parts.push(log.reason);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Completed';
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [targetType, setTargetType] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (targetType) params.target_type = targetType;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/admin/audit-logs', { params });
      setLogs(res.data.logs || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [targetType, search]);

  useEffect(() => {
    document.title = 'Audit Logs | Road Alerts Admin';
    loadLogs();
  }, [loadLogs]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-description">
            Essential record of alert moderation, user approvals, departments, and IoT events.
          </p>
        </div>
      </div>

      <section className="card" style={{ marginBlockEnd: '1rem' }} aria-label="Filter audit logs">
        <div className="form-grid">
          <div className="field">
            <label htmlFor="audit-search">Search Actor, Target, or Reason</label>
            <input
              id="audit-search"
              className="input"
              type="search"
              placeholder="Search user, alert title, device…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="audit-target">Category</label>
            <select
              id="audit-target"
              className="select"
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="alert">Alerts &amp; Reports</option>
              <option value="user">Users &amp; Approvals</option>
              <option value="department">Departments</option>
              <option value="iot_device">IoT Devices</option>
            </select>
          </div>
        </div>

        {(search || targetType) && (
          <div className="form-actions">
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                setSearch('');
                setTargetType('');
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset Filters
            </button>
          </div>
        )}
      </section>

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
          <History size={26} aria-hidden="true" />
          <strong>No audit log entries found</strong>
        </div>
      ) : (
        <div className="card">
          <div tabIndex={0} role="region" aria-label="Audit logs" className="table-wrapper">
            <table className="data-table">
              <caption>System activity audit log</caption>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Event</th>
                  <th scope="col">Performed By</th>
                  <th scope="col">Target</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => {
                  const actionInfo = formatAction(l.action);
                  const targetLabel = TARGET_TYPE_LABELS[l.target_type] || l.target_type;
                  return (
                    <tr key={l.id}>
                      <th scope="row" className="mono">
                        {formatTimestamp(l.created_at)}
                      </th>
                      <td data-label="Event">
                        <span className={`badge ${actionInfo.badgeClass}`}>
                          {actionInfo.label}
                        </span>
                      </td>
                      <td data-label="Performed By">
                        <div>{l.actor_name || 'System'}</div>
                        <div className="muted" style={{ fontSize: '0.76rem', textTransform: 'capitalize' }}>
                          {l.actor_role}
                          {l.actor_email ? ` · ${l.actor_email}` : ''}
                        </div>
                      </td>
                      <td data-label="Target">
                        <div>{l.target_label || targetLabel}</div>
                        <div className="muted" style={{ fontSize: '0.76rem' }}>
                          {targetLabel}
                        </div>
                      </td>
                      <td data-label="Details">{formatDetails(l)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
