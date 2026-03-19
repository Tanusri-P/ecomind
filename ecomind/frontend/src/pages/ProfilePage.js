import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
  const [accessibility, setAccessibility] = useState(user?.accessibilitySettings || {
    easyReadMode: false, textToSpeech: false, fontSize: 'medium', highContrast: false
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('profile');

  const saveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateUser({ ...form, accessibilitySettings: accessibility });
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setLoading(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      const { authAPI } = await import('../utils/api');
      await authAPI.changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      toast.success('Password changed!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setLoading(false); }
  };

  const applyAccessibility = (newSettings) => {
    setAccessibility(newSettings);
    const html = document.documentElement;
    if (newSettings.easyReadMode) html.setAttribute('data-theme', 'light');
    else html.removeAttribute('data-theme');
    if (newSettings.highContrast) html.setAttribute('data-contrast', 'high');
    else html.removeAttribute('data-contrast');
    html.setAttribute('data-fontsize', newSettings.fontSize || 'medium');
  };

  const levelColors = { 'Beginner': '#64748b', 'Eco Warrior': '#22c55e', 'Eco Hero': '#10b981', 'Earth Guardian': '#84cc16' };
  const levelProgress = { 'Beginner': { next: 'Eco Warrior', needed: 500 }, 'Eco Warrior': { next: 'Eco Hero', needed: 2000 }, 'Eco Hero': { next: 'Earth Guardian', needed: 5000 }, 'Earth Guardian': { next: 'Max Level!', needed: 5000 } };
  const lp = levelProgress[user?.level] || levelProgress['Beginner'];
  const progressPercent = Math.min(100, ((user?.ecoPoints || 0) / lp.needed) * 100);

  return (
    <div className="animate-fade">
      <h1 className="page-title">👤 My Profile</h1>
      <p className="page-subtitle">Manage your account and preferences</p>

      {/* Profile header */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--accent-green), var(--accent-emerald))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, color: '#fff', fontWeight: 700, flexShrink: 0,
            boxShadow: '0 8px 24px rgba(34,197,94,0.3)'
          }}>{user?.name?.charAt(0).toUpperCase()}</div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{user?.name}</h2>
            <div style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 8 }}>{user?.email} • {user?.role}</div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontSize: 18, fontWeight: 800, color: levelColors[user?.level] }}>{user?.level}</span>
                <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 8 }}>{user?.ecoPoints || 0} points</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>🔥 {user?.streak || 0} day streak</div>
            </div>
            <div style={{ marginTop: 10, maxWidth: 300 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-muted)' }}>Progress to {lp.next}</span>
                <span style={{ color: 'var(--accent-green)' }}>{user?.ecoPoints || 0}/{lp.needed}</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-secondary)', borderRadius: 3 }}>
                <div style={{ height: '100%', borderRadius: 3, width: `${progressPercent}%`, background: 'linear-gradient(90deg, var(--accent-green), var(--accent-emerald))', transition: 'width 0.5s' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[
          { key: 'profile', label: '👤 Profile' },
          { key: 'security', label: '🔒 Security' },
          { key: 'accessibility', label: '♿ Accessibility' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{t.label}</button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="card" style={{ maxWidth: 600 }}>
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Edit Profile</h2>
          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label className="label">Full Name</label>
              <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="label">Address</label>
              <input className="input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Changes'}</button>
          </form>
        </div>
      )}

      {tab === 'security' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Change Password</h2>
          <form onSubmit={changePassword}>
            {[
              { key: 'currentPassword', label: 'Current Password' },
              { key: 'newPassword', label: 'New Password' },
              { key: 'confirmPassword', label: 'Confirm New Password' },
            ].map(f => (
              <div key={f.key} className="form-group">
                <label className="label">{f.label}</label>
                <input className="input" type="password" value={passwordForm[f.key]}
                  onChange={e => setPasswordForm(p => ({ ...p, [f.key]: e.target.value }))} required />
              </div>
            ))}
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Changing...' : 'Change Password'}</button>
          </form>
        </div>
      )}

      {tab === 'accessibility' && (
        <div className="card" style={{ maxWidth: 600 }}>
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 24 }}>♿ Accessibility Settings</h2>
          <div style={{ display: 'grid', gap: 16 }}>
            {[
              { key: 'easyReadMode', label: 'Easy Read Mode', desc: 'Switch to light theme for easier reading', icon: '☀️' },
              { key: 'highContrast', label: 'High Contrast', desc: 'Increase text and border contrast', icon: '🌓' },
              { key: 'textToSpeech', label: 'Text to Speech', desc: 'Enable screen reader support', icon: '🔊' },
            ].map(s => (
              <div key={s.key} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border)'
              }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <span style={{ fontSize: 24 }}>{s.icon}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{s.label}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.desc}</div>
                  </div>
                </div>
                <button onClick={() => applyAccessibility({ ...accessibility, [s.key]: !accessibility[s.key] })}
                  style={{
                    width: 48, height: 26, borderRadius: 13, border: 'none', cursor: 'pointer',
                    background: accessibility[s.key] ? 'var(--accent-green)' : 'var(--border)',
                    transition: 'var(--transition)', position: 'relative'
                  }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', background: '#fff',
                    position: 'absolute', top: 3,
                    left: accessibility[s.key] ? 24 : 4,
                    transition: 'left 0.2s'
                  }} />
                </button>
              </div>
            ))}

            <div style={{ padding: '16px 20px', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>🔡 Font Size</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>Adjust text size throughout the app</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {['small', 'medium', 'large', 'xlarge'].map(size => (
                  <button key={size} onClick={() => applyAccessibility({ ...accessibility, fontSize: size })}
                    className={`btn btn-sm ${accessibility.fontSize === size ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ textTransform: 'capitalize' }}>{size}</button>
                ))}
              </div>
            </div>
          </div>

          <button onClick={saveProfile} className="btn btn-primary" style={{ marginTop: 20 }} disabled={loading}>
            {loading ? 'Saving...' : 'Save Accessibility Settings'}
          </button>
        </div>
      )}
    </div>
  );
}
