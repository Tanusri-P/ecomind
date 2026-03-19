import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { wasteAPI, collectorAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

export default function CollectorPage() {
  const { user } = useAuth();
  const [available, setAvailable] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('available');
  const [isAvailable, setIsAvailable] = useState(user?.collectorInfo?.isAvailable || false);
  const [loading, setLoading] = useState(false);
  const [mapCenter] = useState([10.9026, 76.8997]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [avail, mine, s] = await Promise.all([
        wasteAPI.getAvailableRequests(),
        wasteAPI.getCollectorRequests(),
        collectorAPI.getStats()
      ]);
      setAvailable(avail.data.requests);
      setMyRequests(mine.data.requests);
      setStats(s.data);
    } catch (e) { console.error(e); }
  };

  const toggleAvailability = async () => {
    try {
      await collectorAPI.updateAvailability({ isAvailable: !isAvailable });
      setIsAvailable(!isAvailable);
      toast.success(`You are now ${!isAvailable ? 'available' : 'unavailable'} for pickups`);
    } catch (e) { toast.error('Failed to update availability'); }
  };

  const acceptRequest = async (id) => {
    setLoading(true);
    try {
      await wasteAPI.acceptRequest(id);
      toast.success('Request accepted! User has been notified 🚛');
      loadAll();
      setTab('my-requests');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept request');
    } finally { setLoading(false); }
  };

  const updateStatus = async (id, status) => {
    try {
      await wasteAPI.updateStatus(id, { status });
      toast.success(`Status updated to: ${status.replace('_', ' ')}`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  if (!user?.isApproved) {
    return (
      <div className="page-loader" style={{ flexDirection: 'column', gap: 16 }}>
        <div style={{ fontSize: 64 }}>⏳</div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>Awaiting Admin Approval</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: 400, textAlign: 'center' }}>
          Your collector account is under review. You will be notified once approved.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">🚛 Collector Dashboard</h1>
          <p className="page-subtitle">Manage waste pickup requests</p>
        </div>
        <button onClick={toggleAvailability}
          className={`btn ${isAvailable ? 'btn-danger' : 'btn-primary'}`}>
          {isAvailable ? '🔴 Go Unavailable' : '🟢 Go Available'}
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid-4" style={{ marginBottom: 24 }}>
          {[
            { icon: '📦', label: 'Total Accepted', value: stats.stats?.totalAccepted || 0 },
            { icon: '✅', label: 'Completed', value: stats.stats?.completed || 0 },
            { icon: '🔄', label: 'In Progress', value: stats.stats?.pending || 0 },
            { icon: '⭐', label: 'Rating', value: `${stats.stats?.rating || 0}/5` },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[
          { key: 'available', label: `🗺️ Available (${available.length})` },
          { key: 'my-requests', label: `📋 My Requests (${myRequests.length})` },
          { key: 'map', label: '🗺️ Map View' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{t.label}</button>
        ))}
      </div>

      {tab === 'available' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {available.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📦</div><h3>No pending requests nearby</h3><p>Check back soon or go available to receive notifications</p></div>
          ) : available.map(r => (
            <div key={r._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>
                    <span style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', padding: '2px 10px', borderRadius: 20, fontSize: 12, marginRight: 8 }}>
                      {r.wasteType}
                    </span>
                    {r.quantity} quantity
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>📍 {r.pickupAddress}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    📅 {new Date(r.scheduledDate).toLocaleDateString()} • {r.scheduledTimeSlot}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    👤 {r.user?.name} • 📞 {r.user?.phone || 'N/A'}
                  </div>
                  {r.description && <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6, fontStyle: 'italic' }}>"{r.description}"</div>}
                </div>
                <button onClick={() => acceptRequest(r._id)} disabled={loading}
                  className="btn btn-primary">
                  ✅ Accept Pickup
                </button>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Posted: {new Date(r.createdAt).toLocaleString()} • Est. weight: {r.estimatedWeight}kg
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'my-requests' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {myRequests.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🚛</div><h3>No requests yet</h3><p>Accept available requests to see them here</p></div>
          ) : myRequests.map(r => (
            <div key={r._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{r.wasteType} — {r.quantity}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>📍 {r.pickupAddress}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>👤 {r.user?.name} • 📞 {r.user?.phone}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>📅 {new Date(r.scheduledDate).toLocaleDateString()} • {r.scheduledTimeSlot}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                  <span style={{
                    padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
                    background: r.status === 'completed' ? 'rgba(34,197,94,0.15)' : r.status === 'on_the_way' ? 'rgba(20,184,166,0.15)' : 'rgba(59,130,246,0.15)',
                    color: r.status === 'completed' ? 'var(--accent-green)' : r.status === 'on_the_way' ? 'var(--accent-teal)' : 'var(--info)'
                  }}>
                    {r.status.replace('_', ' ').toUpperCase()}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {r.status === 'accepted' && (
                      <button onClick={() => updateStatus(r._id, 'on_the_way')} className="btn btn-primary btn-sm">🚛 On The Way</button>
                    )}
                    {r.status === 'on_the_way' && (
                      <button onClick={() => updateStatus(r._id, 'completed')} className="btn btn-primary btn-sm">✅ Mark Complete</button>
                    )}
                  </div>
                </div>
              </div>
              {r.rating && <div style={{ fontSize: 13, color: '#fbbf24' }}>User rating: {'⭐'.repeat(r.rating)}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'map' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ height: 500 }}>
            <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='© OpenStreetMap contributors' />
              {available.map(r => r.location?.coordinates?.length === 2 && (
                <Marker key={r._id} position={[r.location.coordinates[1], r.location.coordinates[0]]}>
                  <Popup>
                    <div style={{ fontFamily: 'var(--font-body)' }}>
                      <strong>{r.wasteType} waste</strong><br />
                      📍 {r.pickupAddress}<br />
                      👤 {r.user?.name}<br />
                      📅 {new Date(r.scheduledDate).toLocaleDateString()}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      )}
    </div>
  );
}
