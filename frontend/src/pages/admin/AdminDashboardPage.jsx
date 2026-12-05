import { useEffect, useState } from 'react';
import { ClipboardCheck, Cpu, ShieldAlert, Users } from 'lucide-react';
import RoadAlertsFeed from '../../components/alerts/RoadAlertsFeed';
import StatusCard from '../../components/iot/StatusCard';
import { api, getApiErrorMessage } from '../../services/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Admin Dashboard | Road Alerts';
    api
      .get('/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  const totalAlerts = (stats?.alertBreakdown || []).reduce((acc, r) => acc + r.count, 0);
  const totalUsers = (stats?.userBreakdown || []).reduce((acc, r) => acc + r.count, 0);
  const onlineDevices =
    (stats?.iotBreakdown || []).find((r) => r.status === 'online')?.count || 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Overview</h1>
          <p className="page-description">
            System-wide governance across citizens, government officials, IoT devices, and alerts.
          </p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      <section className="status-grid">
        <StatusCard label="Total Alerts" value={totalAlerts} tone="blue" icon={ShieldAlert} />
        <StatusCard label="Registered Users" value={totalUsers} tone="green" icon={Users} />
        <StatusCard
          label="Pending Official Approvals"
          value={stats?.pendingOfficialRequests ?? 0}
          tone="amber"
          icon={ClipboardCheck}
        />
        <StatusCard label="Online IoT Devices" value={onlineDevices} tone="blue" icon={Cpu} />
      </section>

      <RoadAlertsFeed heading="Road Alerts" />
    </div>
  );
}
