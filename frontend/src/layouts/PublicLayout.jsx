import { useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const { user, isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  const drawerRef = useRef(null);
  const showFooter = pathname === '/';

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

      {showFooter && (
        <footer className="app-footer">
          <div className="footer-inner">
            <div className="footer-brand-line">
              <strong>Road Alerts</strong>
              <span>Smart Road Monitoring &middot; Vijayawada &amp; VVIT University, Nambur</span>
            </div>

            <nav className="footer-links" aria-label="Footer navigation">
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
              <Link to="/admin/login">Admin Portal</Link>
              <span style={{ color: '#94a3b8' }}>&copy; {new Date().getFullYear()} Road Alerts</span>
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}
