import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, FilePlus2, Megaphone } from 'lucide-react';
import StatusCard from '../../components/iot/StatusCard';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function OfficialDashboardPage() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [pendingReports, setPendingReports] = useState([]);

  useEffect(() => {
    document.title = 'Official Dashboard | Road Alerts';
    Promise.all([
      api.get('/announcements/mine', { params: { scope: 'mine' } }),
      api.get('/reports/queue', { params: { status: 'pending_review' } })
    ])
      .then(([annRes, repRes]) => {
        setAnnouncements(annRes.data.announcements || []);
        setPendingReports(repRes.data.reports || []);
      })
      .catch(() => {});
  }, []);

  const activeCount = announcements.filter((a) => a.status === 'active').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Government Official Dashboard</h1>
          <p className="page-description">
            Department: <strong>{user?.department_name || 'Authorized Official'}</strong>.
            Publish official road advisories and review citizen reports.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/official/announcements/new" className="btn btn--green">
            <FilePlus2 size={16} aria-hidden="true" />
            Create Announcement
          </Link>
          <Link to="/official/reports" className="btn btn--primary">
            Review Citizen Reports
          </Link>
        </div>
      </div>

      <section className="status-grid">
        <StatusCard label="My Active Advisories" value={activeCount} tone="green" icon={Megaphone} />
        <StatusCard
          label="Total My Announcements"
          value={announcements.length}
          tone="blue"
          icon={Megaphone}
        />
        <StatusCard
          label="Pending Citizen Reports"
          value={pendingReports.length}
          tone="amber"
          icon={ClipboardCheck}
        />
      </section>
    </div>
  );
}
