import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { carbonAPI, wasteAPI, gameAPI, aqiAPI, collectorAPI, adminAPI } from '../utils/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        if (user.role === 'user') {
          const [carbon, waste, game, aqi] = await Promise.allSettled([
            carbonAPI.getStats(),
            wasteAPI.getMyRequests({ limit: 3 }),
            gameAPI.getState(),
            aqiAPI.getByCity('Coimbatore')
          ]);
          setData({
            carbon: carbon.status === 'fulfilled' ? carbon.value.data.stats : null,
            waste: waste.status === 'fulfilled' ? waste.value.data : null,
            game: game.status === 'fulfilled' ? game.value.data : null,
            aqi: aqi.status === 'fulfilled' ? aqi.value.data.data : null
          });
        } else if (user.role === 'collector') {
          const stats = await collectorAPI.getStats();
          setData({ collectorStats: stats.data });
        } else if (user.role === 'admin') {
          const analytics = await adminAPI.getAnalytics();
          setData({ analytics: analytics.data.analytics });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user.role]);

  if (loading) return <div className="page-loader"><div className="loading-spinner" /><span>Loading dashboard...</span></div>;

  if (user.role === 'user') return <UserDashboard user={user} data={data} />;
  if (user.role === 'collector') return <CollectorDashboard user={user} data={data} />;
  return <AdminDashboard user={user} data={data} />;
}

function UserDashboard({ user, data }) {
  const { carbon, waste, game, aqi } = data;
  const aqiColor = aqi?.color || '#22c55e';

  return (
    <div className="animate-fade">
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 className="page-title">Good {getGreeting()}, {user.name.split(' ')[0]}! 🌿</h1>
        <p className="page-subtitle">Here's your environmental impact summary</p>
      </div>

      {/* Streak + Level banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(34,197,94,0.12), rgba(16,185,129,0.06))',
        border: '1px solid rgba(34,197,94,0.2)', borderRadius: 16, padding: '20px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12
      }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Your Current Level</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--accent-green)' }}>{user.level}</div>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: '#fbbf24' }}>🔥 {user.streak}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Day Streak</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'var(--accent-green)' }}>{user.ecoPoints}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Eco Points</div>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="stat-icon">🌡️</div>
          <div className="stat-value">{carbon?.monthlyTotal || '0'}<span style={{ fontSize: 16 }}> kg</span></div>
          <div className="stat-label">CO₂ This Month</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">♻️</div>
          <div className="stat-value">{waste?.total || 0}</div>
          <div className="stat-label">Pickup Requests</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🌿</div>
          <div className="stat-value">{carbon?.avgEcoScore || 0}</div>
          <div className="stat-label">Eco Score</div>
        </div>
        <div className="stat-card" style={{ borderColor: aqiColor + '44' }}>
          <div className="stat-icon">🌫️</div>
          <div className="stat-value" style={{ color: aqiColor }}>{aqi?.aqi || '--'}</div>
          <div className="stat-label">AQI Now</div>
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Quick Actions</h2>
        <div className="grid-3">
          {[
            { to: '/carbon', icon: '🌡️', label: 'Log Carbon', color: '#22c55e' },
            { to: '/waste', icon: '♻️', label: 'Request Pickup', color: '#10b981' },
            { to: '/game', icon: '🎮', label: 'Play EcoLife', color: '#84cc16' },
            { to: '/chat', icon: '🤖', label: 'Ask EcoBot', color: '#14b8a6' },
            { to: '/aqi', icon: '🌫️', label: 'Check AQI', color: '#3b82f6' },
            { to: '/reports', icon: '📊', label: 'View Reports', color: '#8b5cf6' },
          ].map(a => (
            <Link key={a.to} to={a.to} style={{
              display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px',
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 14, textDecoration: 'none', color: 'var(--text-primary)',
              transition: 'var(--transition)', fontWeight: 600, fontSize: 15
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = a.color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <span style={{
                fontSize: 22, width: 44, height: 44, borderRadius: 10, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: a.color + '1a'
              }}>{a.icon}</span>
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent pickups & daily challenges */}
      <div className="grid-2">
        {/* Recent pickups */}
        <div className="card">
          <div className="flex-between" style={{ marginBottom: 16 }}>
            <h3 style={{ fontWeight: 700, fontSize: 16 }}>Recent Pickups</h3>
            <Link to="/waste" style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 600 }}>View All →</Link>
          </div>
          {waste?.requests?.length > 0 ? waste.requests.map(r => (
            <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
              <span>{r.wasteType} waste</span>
              <span className={`status-${r.status}`} style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.status.replace('_', ' ')}</span>
            </div>
          )) : <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No pickup requests yet. <Link to="/waste" style={{ color: 'var(--accent-green)' }}>Create one →</Link></p>}
        </div>

        {/* Daily challenges */}
        <div className="card">
          <div className="flex-between" style={{ marginBottom: 16 }}>
            <h3 style={{ fontWeight: 700, fontSize: 16 }}>Daily Challenges</h3>
            <Link to="/game" style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 600 }}>View All →</Link>
          </div>
          {game?.gameState?.currentChallenges?.slice(0, 3).map(c => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: 18 }}>{c.completed ? '✅' : '⭕'}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: c.completed ? 'var(--text-muted)' : 'var(--text-primary)' }}>{c.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.current}/{c.target} • +{c.reward} pts</div>
              </div>
            </div>
          )) || <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No challenges available</p>}
        </div>
      </div>
    </div>
  );
}

function CollectorDashboard({ user, data }) {
  const stats = data?.collectorStats?.stats || {};
  const recent = data?.collectorStats?.recentRequests || [];

  return (
    <div className="animate-fade">
      <h1 className="page-title">Collector Dashboard 🚛</h1>
      <p className="page-subtitle">Manage your waste pickups</p>
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { icon: '📦', label: 'Total Accepted', value: stats.totalAccepted || 0 },
          { icon: '✅', label: 'Completed', value: stats.completed || 0 },
          { icon: '🔄', label: 'In Progress', value: stats.pending || 0 },
          { icon: '⭐', label: 'Rating', value: `${stats.rating || 0}/5` },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="flex-between" style={{ marginBottom: 16 }}>
          <h3 style={{ fontWeight: 700 }}>Recent Requests</h3>
          <Link to="/collector" style={{ color: 'var(--accent-green)', fontSize: 13, fontWeight: 600 }}>Manage →</Link>
        </div>
        {recent.map(r => (
          <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
            <span>{r.wasteType} — {r.user?.name}</span>
            <span className={`status-${r.status}`} style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.status.replace('_', ' ')}</span>
          </div>
        ))}
        {!recent.length && <p style={{ color: 'var(--text-muted)' }}>No recent requests</p>}
      </div>
    </div>
  );
}

function AdminDashboard({ user, data }) {
  const analytics = data?.analytics;
  const totals = analytics?.totals || {};
  const recent = analytics?.recentRequests || [];

  return (
    <div className="animate-fade">
      <h1 className="page-title">Admin Dashboard ⚙️</h1>
      <p className="page-subtitle">Platform overview and management</p>
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { icon: '👥', label: 'Total Users', value: totals.users || 0 },
          { icon: '🚛', label: 'Collectors', value: totals.collectors || 0 },
          { icon: '📦', label: 'Total Requests', value: totals.requests || 0 },
          { icon: '⏳', label: 'Pending Approvals', value: totals.pendingCollectors || 0, alert: totals.pendingCollectors > 0 },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderColor: s.alert ? 'var(--warning)' : 'var(--border)' }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value" style={{ color: s.alert ? 'var(--warning)' : 'var(--accent-green)' }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="flex-between" style={{ marginBottom: 16 }}>
          <h3 style={{ fontWeight: 700 }}>Recent Requests</h3>
          <Link to="/admin" style={{ color: 'var(--accent-green)', fontSize: 13, fontWeight: 600 }}>Admin Panel →</Link>
        </div>
        {recent.slice(0, 5).map(r => (
          <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
            <span>{r.user?.name} — {r.wasteType}</span>
            <span className={`status-${r.status}`} style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.status.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
