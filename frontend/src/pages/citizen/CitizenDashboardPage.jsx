import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, MapPin } from 'lucide-react';
import RoadAlertsFeed from '../../components/alerts/RoadAlertsFeed';
import StatusCard from '../../components/iot/StatusCard';
import { api } from '../../services/api';

export default function CitizenDashboardPage() {
  const [myReports, setMyReports] = useState([]);

  useEffect(() => {
    document.title = 'Citizen Dashboard | Road Alerts';
    api
      .get('/reports/mine')
      .then((res) => setMyReports(res.data.reports || []))
      .catch(() => {});
  }, []);

  const activeCount = myReports.filter((r) => r.status === 'active').length;
  const resolvedCount = myReports.filter((r) => r.status === 'resolved').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Citizen Dashboard</h1>
          <p className="page-description">
            Track your submitted reports and browse active IoT, Government, and Citizen road alerts.
          </p>
        </div>
      </div>

      <section className="status-grid">
        <StatusCard label="My Total Reports" value={myReports.length} tone="orange" icon={MapPin} />
        <StatusCard label="Active Reports" value={activeCount} tone="blue" icon={Clock} />
        <StatusCard label="Resolved Reports" value={resolvedCount} tone="green" icon={CheckCircle2} />
      </section>

      <RoadAlertsFeed heading="Road Alerts" />
    </div>
  );
}
