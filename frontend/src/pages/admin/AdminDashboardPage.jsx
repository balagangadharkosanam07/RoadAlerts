import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Cpu, History, ShieldAlert, Users } from 'lucide-react';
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
        <div className="page-actions">
          <Link to="/admin/approvals" className="btn btn--primary">
            Official Approvals
          </Link>
          <Link to="/admin/audit-logs" className="btn">
            Audit Logs
          </Link>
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

      <div className="card-grid">
        <Link to="/admin/approvals" className="card">
          <h2 className="panel-title">Official Registration Approvals</h2>
          <p className="panel-subtitle">Verify badge IDs and approve or reject department officials.</p>
        </Link>
        <Link to="/admin/iot" className="card">
          <h2 className="panel-title">IoT Device Registry &amp; Thresholds</h2>
          <p className="panel-subtitle">Manage ESP32 nodes, water-level thresholds, and timeouts.</p>
        </Link>
        <Link to="/admin/audit-logs" className="card">
          <h2 className="panel-title">
            <History size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
            Immutable Audit Logs
          </h2>
          <p className="panel-subtitle">Inspect verification, resolution, removal, and user actions.</p>
        </Link>
      </div>
    </div>
  );
}
