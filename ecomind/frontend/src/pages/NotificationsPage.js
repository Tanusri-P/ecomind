import React, { useState, useEffect } from 'react';
import { notificationsAPI } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

const TYPE_ICONS = {
  pickup_accepted: '✅', pickup_on_way: '🚛', pickup_completed: '🎉', pickup_rejected: '❌',
  pickup_new_request: '📦', points_earned: '⭐', level_up: '🏆', challenge_complete: '🎯',
  announcement: '📢', system: '⚙️', aqi_alert: '🌫️'
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { setUnreadCount: setSocketUnread } = useSocket();

  useEffect(() => { loadNotifications(); }, []);

  const loadNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll({ limit: 50 });
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const markRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(c => Math.max(0, c - 1));
      setSocketUnread(c => Math.max(0, c - 1));
    } catch (e) { console.error(e); }
  };

  const markAllRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      setSocketUnread(0);
      toast.success('All notifications marked as read');
    } catch (e) { toast.error('Failed'); }
  };

  const deleteNotif = async (id) => {
    try {
      await notificationsAPI.delete(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (e) { console.error(e); }
  };

  if (loading) return <div className="page-loader"><div className="loading-spinner" /></div>;

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 className="page-title">🔔 Notifications</h1>
          <p className="page-subtitle">{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn btn-secondary btn-sm">✅ Mark All Read</button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔕</div>
          <h3>No notifications yet</h3>
          <p>You're all caught up! Notifications will appear here</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {notifications.map(n => (
            <div key={n._id} style={{
              display: 'flex', gap: 14, padding: '16px 20px',
              background: n.isRead ? 'var(--bg-card)' : 'rgba(34,197,94,0.06)',
              border: `1px solid ${n.isRead ? 'var(--border)' : 'rgba(34,197,94,0.2)'}`,
              borderRadius: 14, cursor: !n.isRead ? 'pointer' : 'default',
              transition: 'var(--transition)'
            }}
              onClick={() => !n.isRead && markRead(n._id)}>
              <div style={{
                width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, background: n.isRead ? 'var(--bg-secondary)' : 'rgba(34,197,94,0.1)'
              }}>
                {TYPE_ICONS[n.type] || '🔔'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{ fontWeight: n.isRead ? 500 : 700, fontSize: 14 }}>{n.title}</span>
                  {!n.isRead && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)', flexShrink: 0 }} />}
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>{n.message}</p>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <button onClick={(e) => { e.stopPropagation(); deleteNotif(n._id); }}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, flexShrink: 0, padding: '4px 8px', borderRadius: 6 }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
