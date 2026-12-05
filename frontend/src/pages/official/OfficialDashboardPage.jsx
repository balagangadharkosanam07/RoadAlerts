import { useEffect, useState } from 'react';
import { ClipboardCheck, Megaphone } from 'lucide-react';
import RoadAlertsFeed from '../../components/alerts/RoadAlertsFeed';
import StatusCard from '../../components/iot/StatusCard';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function OfficialDashboardPage() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [citizenReports, setCitizenReports] = useState([]);

  useEffect(() => {
    document.title = 'Official Dashboard | Road Alerts';
    Promise.all([
      api.get('/announcements/mine', { params: { scope: 'mine' } }),
      api.get('/reports/queue', { params: { status: 'active' } })
    ])
      .then(([annRes, repRes]) => {
        setAnnouncements(annRes.data.announcements || []);
        setCitizenReports(repRes.data.reports || []);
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
            Monitor active road alerts and manage official advisories.
          </p>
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
          label="Active Citizen Reports"
          value={citizenReports.length}
          tone="amber"
          icon={ClipboardCheck}
        />
      </section>

      <RoadAlertsFeed heading="Road Alerts" />
    </div>
  );
}
