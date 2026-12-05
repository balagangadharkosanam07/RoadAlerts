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

          <nav className="public-nav-links" aria-label="Primary">
            <NavLink to="/" end className="public-nav-link">
              Home
            </NavLink>
            <a href="/#about" className="public-nav-link">
              About
            </a>
            <a href="/#how-it-works" className="public-nav-link">
              How It Works
            </a>
            <a href="/#alert-categories" className="public-nav-link">
              Alert Categories
            </a>
          </nav>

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
                <Link to="/register/citizen" className="btn btn--primary btn--sm">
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
                  <a href="/#about" className="nav-link" onClick={closeMenu}>
                    About
                  </a>
                </li>
                <li>
                  <a href="/#how-it-works" className="nav-link" onClick={closeMenu}>
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#alert-categories" className="nav-link" onClick={closeMenu}>
                    Alert Categories
                  </a>
                </li>
                <li>
                  <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                    Citizen / Official Login
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/register/citizen" className="nav-link" onClick={closeMenu}>
                    Citizen Registration
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/register/official" className="nav-link" onClick={closeMenu}>
                    Official Registration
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
          <div>
            <strong>Road Alerts</strong> — Smart Road Monitoring and Alert System
            <div className="muted">
              Service Area: Vijayawada &amp; VVIT University, Nambur, Guntur District, AP
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <a href="/#about">About</a>
            <a href="/#alert-categories">Alert Categories</a>
            <a href="/#how-it-works">How It Works</a>
            <Link to="/register/official">Official Portal</Link>
            <Link to="/admin/login">Admin Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
