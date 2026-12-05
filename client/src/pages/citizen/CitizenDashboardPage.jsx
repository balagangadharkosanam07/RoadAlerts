import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Clock, FilePlus2, MapPin } from 'lucide-react';
import AlertCard from '../../components/alerts/AlertCard';
import StatusCard from '../../components/iot/StatusCard';
import { api } from '../../services/api';

export default function CitizenDashboardPage() {
  const [myReports, setMyReports] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);

  useEffect(() => {
    document.title = 'Citizen Dashboard | Road Alerts';
    Promise.all([
      api.get('/reports/mine'),
      api.get('/alerts', { params: { status: 'active', limit: 3 } })
    ])
      .then(([repRes, alertRes]) => {
        setMyReports(repRes.data.reports || []);
        setActiveAlerts(alertRes.data.alerts || []);
      })
      .catch(() => {});
  }, []);

  const pendingCount = myReports.filter((r) => r.status === 'pending_review').length;
  const activeCount = myReports.filter((r) => r.status === 'active').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Citizen Dashboard</h1>
          <p className="page-description">
            Track your submitted road reports, view active city alerts, and monitor live IoT conditions.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/citizen/report/new" className="btn btn--orange">
            <FilePlus2 size={16} aria-hidden="true" />
            Report Road Issue
          </Link>
          <Link to="/iot-live" className="btn btn--primary">
            <Activity size={16} aria-hidden="true" />
            Live IoT Sensor
          </Link>
        </div>
      </div>

      <section className="status-grid">
        <StatusCard label="My Total Reports" value={myReports.length} tone="orange" icon={MapPin} />
        <StatusCard label="Pending Verification" value={pendingCount} tone="amber" icon={Clock} />
        <StatusCard label="Verified Active" value={activeCount} tone="green" icon={CheckCircle2} />
      </section>

      <div className="page-header">
        <h2 className="panel-title">Recent Active Road Alerts</h2>
        <Link to="/alerts" className="btn btn--sm">
          View Full Feed
        </Link>
      </div>

      {activeAlerts.length === 0 ? (
        <div className="card empty-state">
          <strong>No active alerts loaded</strong>
          <span>Check the public feed or Live IoT Monitor for real-time sensor readings.</span>
        </div>
      ) : (
        <div className="card-grid">
          {activeAlerts.map((a) => (
            <AlertCard key={a.id} alert={a} />
          ))}
        </div>
      )}
    </div>
  );
}
