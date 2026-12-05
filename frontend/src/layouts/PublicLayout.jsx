import { useRef } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const { user, isAuthenticated } = useAuth();
  const drawerRef = useRef(null);

  const dashboardHome =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'official'
        ? '/official'
        : '/citizen';

  const openMenu = () => drawerRef.current?.showModal();
  const closeMenu = () => drawerRef.current?.close();

  return (
    <div className="public-shell">
      <a href="#public-main" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="public-header">
        <div className="public-header-inner">
          <Link to="/" className="brand-lockup">
            <span className="brand-icon" aria-hidden="true">
              <ShieldAlert size={20} />
            </span>
            <span className="brand-text">
              <span className="brand-name">Road Alerts</span>
              <span className="brand-tag">Smart Road Monitoring</span>
            </span>
          </Link>

          <div className="public-actions">
            {isAuthenticated ? (
              <Link to={dashboardHome} className="btn btn--primary btn--sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn--sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn--primary btn--sm">
                  Register
                </Link>
              </>
            )}

            <button
              type="button"
              className="icon-btn mobile-menu-trigger"
              onClick={openMenu}
              aria-label="Open menu"
              aria-controls="public-mobile-drawer"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={drawerRef}
        id="public-mobile-drawer"
        className="Drawer"
        aria-label="Public navigation menu"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeMenu();
        }}
      >
        <div className="Drawer-scroller">
          <nav className="Drawer-sheet" aria-label="Mobile public">
            <div className="sidebar-header">
              <span className="brand-name">Road Alerts</span>
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={closeMenu}
                aria-label="Close menu"
                autoFocus
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="sidebar-nav">
              <ul className="nav-list">
                <li>
                  <NavLink to="/" end className="nav-link" onClick={closeMenu}>
                    Home
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                    Login
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/register" className="nav-link" onClick={closeMenu}>
                    Register
                  </NavLink>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      </dialog>

      <main id="public-main" className="public-main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <div className="site-footer-grid">
            <div className="site-footer-brand">
              <strong style={{ color: 'var(--color-text)', fontSize: '0.98rem' }}>
                Road Alerts
              </strong>
              <p style={{ margin: 0, maxInlineSize: '34ch', lineHeight: 1.55 }}>
                Smart Road Monitoring and Alert System unifying sensor telemetry, municipal advisories,
                and community reports behind authenticated role dashboards.
              </p>
            </div>

            <div>
              <h2 className="site-footer-title">Monitoring Pillars</h2>
              <ul className="site-footer-list">
                <li>Automated IoT Sensor Telemetry</li>
                <li>Official Government Announcements</li>
                <li>Verified Citizen Road Reports</li>
              </ul>
            </div>

            <div>
              <h2 className="site-footer-title">Portal Access</h2>
              <ul className="site-footer-list">
                <li><Link to="/login">Citizen &amp; Official Login</Link></li>
                <li><Link to="/register">Create Account</Link></li>
                <li><Link to="/admin/login">Administrator Login</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="site-footer-title">Deployment Region</h2>
              <ul className="site-footer-list">
                <li>Vijayawada Urban Corridor</li>
                <li>VVIT University, Nambur</li>
                <li>Guntur District, Andhra Pradesh</li>
              </ul>
            </div>
          </div>

          <div className="site-footer-bottom">
            <span>&copy; {new Date().getFullYear()} Road Alerts — Smart Road Monitoring System</span>
            <span>Alerts, live telemetry &amp; reporting require an authenticated account.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
