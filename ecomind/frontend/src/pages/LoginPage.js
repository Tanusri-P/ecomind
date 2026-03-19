import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
      {/* Left panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 60, background: 'linear-gradient(160deg, rgba(34,197,94,0.08) 0%, transparent 60%)'
      }}>
        <div style={{ maxWidth: 420, width: '100%' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 48, textDecoration: 'none' }}>
            <span style={{ fontSize: 32 }}>🌱</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--accent-green)' }}>EcoMind</span>
          </Link>
          <h1 className="page-title" style={{ fontSize: 32 }}>Welcome back</h1>
          <p className="page-subtitle">Sign in to continue your eco journey</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="label">Email Address</label>
              <input className="input" type="email" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="label">Password</label>
              <input className="input" type="password" placeholder="••••••••"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? 'Signing in...' : '🌿 Sign In'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text-muted)', fontSize: 14 }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--accent-green)', fontWeight: 600 }}>Sign up free</Link>
          </p>

          {/* Demo accounts */}
          <div style={{ marginTop: 32, padding: 20, background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Demo Accounts</p>
            {[
              { role: 'User', email: 'user@demo.com', pass: 'demo1234' },
              { role: 'Collector', email: 'collector@demo.com', pass: 'demo1234' },
              { role: 'Admin', email: 'admin@demo.com', pass: 'demo1234' },
            ].map(d => (
              <button key={d.role} onClick={() => setForm({ email: d.email, password: d.pass })}
                style={{
                  display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px',
                  marginBottom: 6, background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                  borderRadius: 8, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13,
                  transition: 'var(--transition)'
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent-green)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <strong style={{ color: 'var(--accent-green)' }}>{d.role}:</strong> {d.email}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div style={{
        flex: 1, background: 'linear-gradient(160deg, #0f2040 0%, #0a1628 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderLeft: '1px solid var(--border)', padding: 60
      }}>
        <div style={{ maxWidth: 400, textAlign: 'center' }}>
          <div style={{ fontSize: 80, marginBottom: 24 }} className="animate-float">🌍</div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, marginBottom: 16, color: 'var(--text-primary)' }}>
            Making Every Action Count
          </h2>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, fontSize: 15 }}>
            Track carbon, schedule waste pickups, monitor air quality, and earn rewards for living sustainably.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 36, flexWrap: 'wrap' }}>
            {['🌱 Carbon Tracker', '♻️ Waste Pickup', '🎮 Eco Game', '🤖 AI Chat'].map(tag => (
              <span key={tag} className="badge badge-green" style={{ fontSize: 13, padding: '6px 14px' }}>{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
