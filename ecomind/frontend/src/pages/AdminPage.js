import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [wasteRequests, setWasteRequests] = useState([]);
  const [tab, setTab] = useState('overview');
  const [announcement, setAnnouncement] = useState({ title: '', content: '', type: 'info', targetRole: 'all' });
  const [userFilter, setUserFilter] = useState({ role: '', search: '' });

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      const [a, u, w] = await Promise.all([
        adminAPI.getAnalytics(),
        adminAPI.getUsers({ limit: 50 }),
        adminAPI.getWasteRequests({ limit: 30 })
      ]);
      setAnalytics(a.data.analytics);
      setUsers(u.data.users);
      setWasteRequests(w.data.requests);
    } catch (e) { console.error(e); }
  };

  const approveCollector = async (id, approved) => {
    try {
      await adminAPI.approveCollector(id, approved);
      toast.success(`Collector ${approved ? 'approved' : 'rejected'}`);
      loadAll();
    } catch (e) { toast.error('Action failed'); }
  };

  const toggleUser = async (id) => {
    try {
      await adminAPI.toggleUserStatus(id);
      toast.success('User status updated');
      loadAll();
    } catch (e) { toast.error('Action failed'); }
  };

  const sendAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createAnnouncement(announcement);
      toast.success('Announcement sent to all users!');
      setAnnouncement({ title: '', content: '', type: 'info', targetRole: 'all' });
    } catch (err) { toast.error('Failed to send'); }
  };

  const totals = analytics?.totals || {};
  const pendingCollectors = users.filter(u => u.role === 'collector' && !u.isApproved);
  const filteredUsers = users.filter(u => {
    if (userFilter.role && u.role !== userFilter.role) return false;
    if (userFilter.search && !u.name.toLowerCase().includes(userFilter.search.toLowerCase()) && !u.email.toLowerCase().includes(userFilter.search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="animate-fade">
      <h1 className="page-title">⚙️ Admin Panel</h1>
      <p className="page-subtitle">Platform management and analytics</p>

      {pendingCollectors.length > 0 && (
        <div style={{
          padding: '12px 16px', marginBottom: 20, background: 'rgba(245,158,11,0.1)',
          border: '1px solid rgba(245,158,11,0.3)', borderRadius: 12,
          display: 'flex', alignItems: 'center', gap: 10, fontSize: 14
        }}>
          ⚠️ <strong>{pendingCollectors.length} collector(s)</strong> awaiting approval
          <button onClick={() => setTab('users')} className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto' }}>Review</button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { key: 'overview', label: '📊 Overview' },
          { key: 'users', label: `👥 Users (${users.length})` },
          { key: 'waste', label: `♻️ Requests (${wasteRequests.length})` },
          { key: 'announce', label: '📢 Announcements' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div>
          <div className="grid-4" style={{ marginBottom: 28 }}>
            {[
              { icon: '👥', label: 'Total Users', value: totals.users || 0 },
              { icon: '🚛', label: 'Collectors', value: totals.collectors || 0 },
              { icon: '📦', label: 'Total Requests', value: totals.requests || 0 },
              { icon: '⏳', label: 'Pending Approvals', value: totals.pendingCollectors || 0, alert: true },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ borderColor: s.alert && s.value > 0 ? 'var(--warning)' : 'var(--border)' }}>
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-value" style={{ color: s.alert && s.value > 0 ? 'var(--warning)' : 'var(--accent-green)' }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {analytics?.requestsByStatus && (
            <div className="grid-2">
              <div className="card">
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Requests by Status</h3>
                {Object.entries(analytics.requestsByStatus).map(([status, count]) => (
                  <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span className={`status-${status}`} style={{ textTransform: 'capitalize', fontWeight: 600 }}>{status.replace('_', ' ')}</span>
                    <span style={{ fontWeight: 700 }}>{count}</span>
                  </div>
                ))}
              </div>
              <div className="card">
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Requests by Waste Type</h3>
                {Object.entries(analytics.requestsByWasteType || {}).map(([type, count]) => (
                  <div key={type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ textTransform: 'capitalize' }}>{type}</span>
                    <span style={{ fontWeight: 700 }}>{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="Search users..."
              value={userFilter.search} onChange={e => setUserFilter(f => ({ ...f, search: e.target.value }))} />
            <select className="input" style={{ width: 150 }} value={userFilter.role}
              onChange={e => setUserFilter(f => ({ ...f, role: e.target.value }))}>
              <option value="">All Roles</option>
              <option value="user">Users</option>
              <option value="collector">Collectors</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)' }}>
                  {['Name', 'Email', 'Role', 'Status', 'Points', 'Joined', 'Actions'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(u => (
                  <tr key={u._id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px' }}><strong>{u.name}</strong></td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{u.email}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`badge ${u.role === 'admin' ? 'badge-purple' : u.role === 'collector' ? 'badge-blue' : 'badge-green'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      {u.role === 'collector' && !u.isApproved
                        ? <span className="badge badge-yellow">Pending</span>
                        : u.isActive
                        ? <span className="badge badge-green">Active</span>
                        : <span className="badge badge-red">Inactive</span>}
                    </td>
                    <td style={{ padding: '12px', color: 'var(--accent-green)', fontWeight: 700 }}>{u.ecoPoints || 0}</td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {u.role === 'collector' && !u.isApproved && (
                          <>
                            <button onClick={() => approveCollector(u._id, true)} className="btn btn-primary btn-sm">✅ Approve</button>
                            <button onClick={() => approveCollector(u._id, false)} className="btn btn-danger btn-sm">❌</button>
                          </>
                        )}
                        {u.role !== 'admin' && (
                          <button onClick={() => toggleUser(u._id)}
                            className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-secondary'}`}>
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'waste' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                {['User', 'Type', 'Quantity', 'Address', 'Scheduled', 'Status', 'Collector'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {wasteRequests.map(r => (
                <tr key={r._id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '12px' }}>{r.user?.name || 'N/A'}</td>
                  <td style={{ padding: '12px', textTransform: 'capitalize' }}>{r.wasteType}</td>
                  <td style={{ padding: '12px', textTransform: 'capitalize' }}>{r.quantity}</td>
                  <td style={{ padding: '12px', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.pickupAddress}</td>
                  <td style={{ padding: '12px' }}>{new Date(r.scheduledDate).toLocaleDateString()}</td>
                  <td style={{ padding: '12px' }}>
                    <span className={`status-${r.status}`} style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.status.replace('_', ' ')}</span>
                  </td>
                  <td style={{ padding: '12px' }}>{r.collector?.name || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'announce' && (
        <div className="card" style={{ maxWidth: 600 }}>
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 24 }}>📢 Send Announcement</h2>
          <form onSubmit={sendAnnouncement}>
            <div className="form-group">
              <label className="label">Title</label>
              <input className="input" placeholder="Announcement title" value={announcement.title}
                onChange={e => setAnnouncement(a => ({ ...a, title: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="label">Message</label>
              <textarea className="input" rows={5} placeholder="Write your announcement..." value={announcement.content}
                onChange={e => setAnnouncement(a => ({ ...a, content: e.target.value }))} required
                style={{ resize: 'vertical' }} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="label">Type</label>
                <select className="input" value={announcement.type} onChange={e => setAnnouncement(a => ({ ...a, type: e.target.value }))}>
                  <option value="info">ℹ️ Info</option>
                  <option value="warning">⚠️ Warning</option>
                  <option value="success">✅ Success</option>
                  <option value="critical">🚨 Critical</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Target Audience</label>
                <select className="input" value={announcement.targetRole} onChange={e => setAnnouncement(a => ({ ...a, targetRole: e.target.value }))}>
                  <option value="all">All Users</option>
                  <option value="user">Users Only</option>
                  <option value="collector">Collectors Only</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary">📢 Send Announcement</button>
          </form>
        </div>
      )}
    </div>
  );
}
