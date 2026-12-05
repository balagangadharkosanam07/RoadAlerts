import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Cpu,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Plus,
  ShieldAlert,
  User,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { supabase } from '../services/supabaseClient';

function getSidebarItems(role) {
  if (role === 'admin') {
    return [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/profile', label: 'My Profile', icon: User },
      { to: '/admin/citizens', label: 'Citizen Management', icon: Users },
      { to: '/admin/officials', label: 'Government Users', icon: UserCheck },
      { to: '/admin/approvals', label: 'Official Approvals', icon: ClipboardCheck },
      { to: '/admin/departments', label: 'Department Management', icon: Building2 },
      { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/admin/reports', label: 'Citizen Reports', icon: FileText },
      { to: '/alerts', label: 'Road Alerts', icon: MapPin },
      { to: '/admin/iot', label: 'IoT Device Management', icon: Cpu },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: History }
    ];
  }

  if (role === 'official') {
    return [
      { to: '/official', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/official/profile', label: 'My Profile', icon: User },
      { to: '/official/announcements/new', label: 'Create Announcement', icon: FilePlus2 },
      { to: '/official/announcements', label: 'My Announcements', icon: Megaphone, end: true },
      { to: '/official/manage', label: 'Manage Announcements', icon: ClipboardCheck },
      { to: '/official/reports', label: 'Citizen Reports', icon: FileText },
      { to: '/alerts', label: 'Road Alerts', icon: MapPin },
      { to: '/official/notifications', label: 'Notifications', icon: Bell }
    ];
  }

  return [
    { to: '/citizen', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/citizen/profile', label: 'My Profile', icon: User },
    { to: '/citizen/reports', label: 'My Reports', icon: FileText },
    { to: '/alerts', label: 'Road Alerts', icon: MapPin },
    { to: '/citizen/notifications', label: 'Notifications', icon: Bell }
  ];
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const drawerRef = useRef(null);

  const navItems = getSidebarItems(user?.role);
  const notifRoute =
    user?.role === 'admin'
      ? '/admin/notifications'
      : user?.role === 'official'
        ? '/official/notifications'
        : '/citizen/notifications';

  useEffect(() => {
    drawerRef.current?.close();
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const res = await api.get('/notifications/unread-count');
        if (active) setUnreadCount(res.data.unread || 0);
      } catch {
        // Ignore when offline
      }
    }
    if (user?.id) {
      fetchUnread();
    }

    if (!supabase || !user?.id) return () => { active = false; };

    const channel = supabase
      .channel(`notif-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${user.id}` },
        () => fetchUnread()
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id, location.pathname]);

  const dashboardHome =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'official'
        ? '/official'
        : '/citizen';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={`app-shell ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
      <a href="#dashboard-main" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <aside className="desktop-sidebar" aria-label="Dashboard navigation">
        <div className="sidebar-header">
          <Link to={dashboardHome} className="brand-lockup">
            <span className="brand-icon" aria-hidden="true">
              <ShieldAlert size={20} />
            </span>
            <span className="brand-text">
              <span className="brand-name">Road Alerts</span>
              <span className="brand-tag" style={{ textTransform: 'capitalize' }}>
                {user?.role} Portal
              </span>
            </span>
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <ChevronRight size={16} aria-hidden="true" />
            ) : (
              <ChevronLeft size={16} aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Role navigation">
          <p className="nav-section-label">{user?.role} Menu</p>
          <ul className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className="nav-link"
                    aria-label={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span className="nav-link-text">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-link sidebar-logout-btn"
            onClick={handleLogout}
            aria-label={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} aria-hidden="true" />
            <span className="nav-link-text">Logout</span>
          </button>
        </div>
      </aside>

      <dialog
        ref={drawerRef}
        id="dashboard-mobile-drawer"
        className="Drawer"
        aria-label="Mobile dashboard menu"
        onClick={(e) => {
          if (e.target === drawerRef.current) drawerRef.current.close();
        }}
      >
        <div className="Drawer-scroller">
          <nav className="Drawer-sheet" aria-label="Mobile role navigation">
            <div className="sidebar-header">
              <span className="brand-name">Road Alerts ({user?.role})</span>
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={() => drawerRef.current?.close()}
                aria-label="Close navigation"
                autoFocus
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="sidebar-nav">
              <ul className="nav-list">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className="nav-link"
                        onClick={() => drawerRef.current?.close()}
                      >
                        <Icon size={18} aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="sidebar-footer">
              <button
                type="button"
                className="nav-link sidebar-logout-btn"
                onClick={handleLogout}
              >
                <LogOut size={18} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </nav>
        </div>
      </dialog>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-trigger"
              onClick={() => drawerRef.current?.showModal()}
              aria-label="Open menu"
              aria-controls="dashboard-mobile-drawer"
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <div className="topbar-title-group">
              <span className="topbar-brand-mobile">{user?.full_name || 'Road Alerts'}</span>
              <span className="topbar-subtitle">
                {user?.department_name
                  ? `${user.department_name} · Official`
                  : `${user?.role?.toUpperCase()} · ${user?.email}`}
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <Link
              to={notifRoute}
              className="icon-btn"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell size={18} aria-hidden="true" />
              {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
            </Link>

            <Link to="/alerts" className="btn btn--sm">
              Road Alerts
            </Link>
          </div>
        </header>

        <main id="dashboard-main" className="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      {user?.role === 'citizen' &&
        (location.pathname === '/citizen' || location.pathname === '/citizen/reports') && (
          <Link
            to="/citizen/report/new"
            className="fab-create"
            aria-label="Report a Road Problem"
          >
            <Plus size={20} aria-hidden="true" />
            <span>Report Issue</span>
          </Link>
        )}
    </div>
  );
}
