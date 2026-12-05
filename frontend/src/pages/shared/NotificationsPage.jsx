import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { supabase } from '../../services/supabaseClient';
import { formatTimestamp } from '../../utils/formatters';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Notifications | Road Alerts';
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!supabase || !user?.id) return undefined;
    const channel = supabase
      .channel(`notif-page-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${user.id}` },
        () => loadNotifications()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadNotifications]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // Ignore transient error
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Ignore transient error
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-description">Real-time alerts, verification updates, and system notices.</p>
        </div>
        <button type="button" className="btn" onClick={markAllRead}>
          <CheckCheck size={16} aria-hidden="true" />
          Mark All Read
        </button>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading notifications…</strong>
        </div>
      ) : notifications.length === 0 ? (
        <div className="card empty-state">
          <Bell size={26} aria-hidden="true" />
          <strong>No notifications yet</strong>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {notifications.map((n) => (
            <article
              key={n.id}
              className={`card ${!n.is_read ? 'status-card status-card--blue' : ''}`}
            >
              <div className="panel-header" style={{ marginBlockEnd: '0.35rem' }}>
                <strong style={{ fontSize: '0.95rem' }}>{n.title}</strong>
                <span className={`badge ${n.is_read ? 'badge--neutral' : 'badge--blue'}`}>
                  {n.is_read ? 'Read' : 'Unread'}
                </span>
              </div>
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem' }}>{n.message}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                <span className="muted" style={{ fontSize: '0.78rem' }}>
                  {formatTimestamp(n.created_at)}
                </span>
                {n.related_alert_id &&
                  n.type !== 'primary_iot_alert' &&
                  n.alert_source_type !== 'iot' && (
                    <Link to={`/alerts/${n.related_alert_id}`} className="btn btn--sm">
                      View Related Alert
                    </Link>
                  )}
                {!n.is_read && (
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => markRead(n.id)}
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
