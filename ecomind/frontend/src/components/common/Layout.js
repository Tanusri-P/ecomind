import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const userNav = [
  { path: '/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/carbon', icon: '🌡️', label: 'Carbon Tracker' },
  { path: '/aqi', icon: '🌫️', label: 'Air Quality' },
  { path: '/waste', icon: '♻️', label: 'Waste Pickup' },
  { path: '/game', icon: '🎮', label: 'EcoLife Game' },
  { path: '/chat', icon: '🤖', label: 'Eco Assistant' },
  { path: '/reports', icon: '📊', label: 'Reports' },
];

const collectorNav = [
  { path: '/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/collector', icon: '🚛', label: 'Pickups' },
  { path: '/aqi', icon: '🌫️', label: 'Air Quality' },
  { path: '/chat', icon: '🤖', label: 'Eco Assistant' },
];

const adminNav = [
  { path: '/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/admin', icon: '⚙️', label: 'Admin Panel' },
  { path: '/aqi', icon: '🌫️', label: 'Air Quality' },
];

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { unreadCount } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = user?.role === 'admin' ? adminNav : user?.role === 'collector' ? collectorNav : userNav;
  const levelColors = { 'Beginner': '#64748b', 'Eco Warrior': '#22c55e', 'Eco Hero': '#10b981', 'Earth Guardian': '#84cc16' };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, display: 'none' }}
          className="mobile-overlay" />
      )}

      {/* Sidebar */}
      <aside style={{
        width: 260, background: 'var(--bg-card)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', position: 'fixed', height: '100vh',
        zIndex: 50, transition: 'transform 0.3s', overflowY: 'auto'
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'linear-gradient(135deg, #22c55e, #10b981)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, boxShadow: '0 4px 12px rgba(34,197,94,0.3)'
            }}>🌱</div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: 'var(--accent-green)' }}>EcoMind</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: -2 }}>Sustainability Platform</div>
            </div>
          </div>
        </div>

        {/* User info */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 42, height: 42, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-green), var(--accent-emerald))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 16, flexShrink: 0
            }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: 12, color: levelColors[user?.level] || 'var(--accent-green)', fontWeight: 600 }}>
                {user?.level || 'Beginner'}
              </div>
            </div>
          </div>
          {user?.role === 'user' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-muted)' }}>Eco Points</span>
                <span style={{ color: 'var(--accent-green)', fontWeight: 700 }}>{user?.ecoPoints || 0}</span>
              </div>
              <div style={{ height: 4, background: 'var(--bg-secondary)', borderRadius: 2 }}>
                <div style={{
                  height: '100%', borderRadius: 2,
                  width: `${Math.min(100, ((user?.ecoPoints || 0) % 500) / 5)}%`,
                  background: 'linear-gradient(90deg, var(--accent-green), var(--accent-emerald))',
                  transition: 'width 0.5s ease'
                }} />
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '12px 12px' }}>
          {navItems.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', borderRadius: 10, marginBottom: 4,
                  background: isActive ? 'rgba(34,197,94,0.12)' : 'transparent',
                  color: isActive ? 'var(--accent-green)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400, fontSize: 14,
                  transition: 'var(--transition)',
                  border: isActive ? '1px solid rgba(34,197,94,0.2)' : '1px solid transparent',
                  textDecoration: 'none'
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-secondary)'; }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom links */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border)' }}>
          <Link to="/notifications"
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 12, padding: '10px 14px', borderRadius: 10, marginBottom: 4,
              color: 'var(--text-secondary)', fontSize: 14, textDecoration: 'none',
              transition: 'var(--transition)'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 18 }}>🔔</span> Notifications
            </span>
            {unreadCount > 0 && (
              <span style={{
                background: 'var(--danger)', color: '#fff', fontSize: 11,
                fontWeight: 700, padding: '1px 7px', borderRadius: 20
              }}>{unreadCount}</span>
            )}
          </Link>
          <Link to="/profile"
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', borderRadius: 10, marginBottom: 4,
              color: 'var(--text-secondary)', fontSize: 14, textDecoration: 'none',
              transition: 'var(--transition)'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <span style={{ fontSize: 18 }}>👤</span> Profile
          </Link>
          <button onClick={logout}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', borderRadius: 10, width: '100%',
              background: 'transparent', border: 'none',
              color: 'var(--danger)', fontSize: 14, cursor: 'pointer',
              transition: 'var(--transition)'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <span style={{ fontSize: 18 }}>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ marginLeft: 260, flex: 1, minHeight: '100vh', overflowY: 'auto' }}>
        <div style={{ padding: '32px', maxWidth: 1200, margin: '0 auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
