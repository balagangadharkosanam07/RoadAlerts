import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { formatShortDateTime } from '../../utils/formatters';
import { getAlertStatusBadge } from '../../utils/severity';

export default function MyReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'My Reports | Road Alerts';
    api
      .get('/reports/mine')
      .then((res) => setReports(res.data.reports || []))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Submitted Reports</h1>
          <p className="page-description">Track verification, resolution, or feedback on your reports.</p>
        </div>
        <Link to="/citizen/report/new" className="btn btn--orange">
          <FilePlus2 size={16} aria-hidden="true" />
          New Report
        </Link>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading your reports…</strong>
        </div>
      ) : reports.length === 0 ? (
        <div className="card empty-state">
          <strong>You haven&apos;t submitted any road reports yet</strong>
          <Link to="/citizen/report/new" className="btn btn--orange">
            Submit First Report
          </Link>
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
                    alt={`Report evidence for ${r.title}`}
                    className="alert-card-img"
                  />
                )}
                <h2 className="alert-card-title">
                  <Link to={`/alerts/${r.id}`}>{r.title}</Link>
                </h2>
                <p className="alert-card-desc">{r.description}</p>
                {r.rejection_reason && (
                  <p className="field-hint" style={{ color: 'var(--color-red-700)' }}>
                    Rejection reason: {r.rejection_reason}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
