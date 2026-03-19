import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'user', phone: '' });
  const [collectorInfo, setCollectorInfo] = useState({ vehicleType: '', licenseNumber: '', serviceArea: '' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password, role: form.role, phone: form.phone };
      if (form.role === 'collector') payload.collectorInfo = collectorInfo;
      const user = await register(payload);
      if (user.role === 'collector') {
        toast('Your account is pending admin approval', { icon: '⏳', duration: 5000 });
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: 20 }}>
      <div style={{ maxWidth: 520, width: '100%' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 40, textDecoration: 'none', justifyContent: 'center' }}>
          <span style={{ fontSize: 32 }}>🌱</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--accent-green)' }}>EcoMind</span>
        </Link>

        <div className="card">
          <h1 className="page-title" style={{ fontSize: 26, textAlign: 'center' }}>Create Account</h1>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: 28, fontSize: 14 }}>Join the eco-movement today</p>

          {/* Role selector */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
            {[
              { role: 'user', icon: '🌿', label: 'Eco User', desc: 'Track & reduce your impact' },
              { role: 'collector', icon: '🚛', label: 'Waste Collector', desc: 'Help collect waste' }
            ].map(r => (
              <button key={r.role} type="button" onClick={() => setForm({ ...form, role: r.role })}
                style={{
                  padding: '16px', borderRadius: 12, border: `2px solid ${form.role === r.role ? 'var(--accent-green)' : 'var(--border)'}`,
                  background: form.role === r.role ? 'rgba(34,197,94,0.08)' : 'var(--bg-secondary)',
                  cursor: 'pointer', textAlign: 'center', transition: 'var(--transition)'
                }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>{r.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 14, color: form.role === r.role ? 'var(--accent-green)' : 'var(--text-primary)' }}>{r.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{r.desc}</div>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <div className="form-group">
                <label className="label">Full Name</label>
                <input className="input" placeholder="John Doe" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="label">Phone</label>
                <input className="input" type="tel" placeholder="+91 xxxxx xxxxx" value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="label">Email</label>
              <input className="input" type="email" placeholder="you@example.com" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="label">Password</label>
                <input className="input" type="password" placeholder="Min 6 chars" value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="label">Confirm Password</label>
                <input className="input" type="password" placeholder="Repeat password" value={form.confirmPassword}
                  onChange={e => setForm({ ...form, confirmPassword: e.target.value })} required />
              </div>
            </div>

            {form.role === 'collector' && (
              <div style={{ padding: 16, background: 'var(--bg-secondary)', borderRadius: 12, marginBottom: 16, border: '1px solid var(--border)' }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-green)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Collector Details</p>
                <div className="form-group">
                  <label className="label">Vehicle Type</label>
                  <select className="input" value={collectorInfo.vehicleType} onChange={e => setCollectorInfo({ ...collectorInfo, vehicleType: e.target.value })}>
                    <option value="">Select vehicle</option>
                    <option>Truck</option><option>Van</option><option>Pickup</option><option>Three-Wheeler</option>
                  </select>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="label">License Number</label>
                    <input className="input" placeholder="TN-01-AB-1234" value={collectorInfo.licenseNumber}
                      onChange={e => setCollectorInfo({ ...collectorInfo, licenseNumber: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="label">Service Area</label>
                    <input className="input" placeholder="e.g. Coimbatore North" value={collectorInfo.serviceArea}
                      onChange={e => setCollectorInfo({ ...collectorInfo, serviceArea: e.target.value })} />
                  </div>
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
              {loading ? 'Creating Account...' : '🌱 Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-muted)', fontSize: 14 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent-green)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
