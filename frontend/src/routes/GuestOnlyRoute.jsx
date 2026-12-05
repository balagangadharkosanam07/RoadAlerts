import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Prevents authenticated users from accessing public Home/Auth pages
 * until they explicitly log out first.
 */
export default function GuestOnlyRoute() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="container">
        <div className="card empty-state" role="status">
          <strong>Loading…</strong>
        </div>
      </div>
    );
  }

  if (isAuthenticated && user) {
    const dashboardHome =
      user.role === 'admin'
        ? '/admin'
        : user.role === 'official'
          ? '/official'
          : '/citizen';
    return <Navigate to={dashboardHome} replace />;
  }

  return <Outlet />;
}
