import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import AlertCard from '../../components/alerts/AlertCard';
import { api, getApiErrorMessage } from '../../services/api';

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
          <p className="page-description">
            Click any report card to view full details, uploaded photo evidence, and status.
          </p>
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
          {reports.map((r) => (
            <AlertCard key={r.id} alert={r} />
          ))}
        </div>
      )}
    </div>
  );
}
