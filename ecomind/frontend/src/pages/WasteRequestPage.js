import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { wasteAPI } from '../utils/api';
import toast from 'react-hot-toast';

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const defaultForm = {
  wasteType: 'recyclable', quantity: 'medium', description: '',
  scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
  scheduledTimeSlot: '9am-12pm', pickupAddress: '', coordinates: [10.9026, 76.8997], estimatedWeight: 5
};

function LocationPicker({ onSelect }) {
  useMapEvents({ click: (e) => onSelect([e.latlng.lat, e.latlng.lng]) });
  return null;
}

export default function WasteRequestPage() {
  const [form, setForm] = useState(defaultForm);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('create');
  const [markerPos, setMarkerPos] = useState([10.9026, 76.8997]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [ratingForm, setRatingForm] = useState({ rating: 5, feedback: '' });

  useEffect(() => { loadRequests(); }, []);

  const loadRequests = async () => {
    try {
      const res = await wasteAPI.getMyRequests({ limit: 20 });
      setRequests(res.data.requests);
    } catch (e) { console.error(e); }
  };

  const handleMapClick = (coords) => {
    setMarkerPos(coords);
    setForm(f => ({ ...f, coordinates: coords }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.pickupAddress) return toast.error('Please enter pickup address');
    setLoading(true);
    try {
      await wasteAPI.createRequest({ ...form, wasteTypes: [form.wasteType] });
      toast.success('Pickup request created! Nearby collectors have been notified 🚛');
      setForm(defaultForm);
      setTab('requests');
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  const handleRate = async (id) => {
    try {
      await wasteAPI.ratePickup(id, ratingForm);
      toast.success('Rating submitted! Thank you 🌟');
      setSelectedRequest(null);
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit rating');
    }
  };

  const statusBadge = (status) => {
    const map = {
      pending: { color: '#fbbf24', bg: 'rgba(245,158,11,0.1)', label: '⏳ Pending' },
      accepted: { color: '#60a5fa', bg: 'rgba(59,130,246,0.1)', label: '✅ Accepted' },
      on_the_way: { color: '#34d399', bg: 'rgba(52,211,153,0.1)', label: '🚛 On The Way' },
      completed: { color: '#22c55e', bg: 'rgba(34,197,94,0.1)', label: '✅ Completed' },
      cancelled: { color: '#f87171', bg: 'rgba(239,68,68,0.1)', label: '❌ Cancelled' },
      rejected: { color: '#f87171', bg: 'rgba(239,68,68,0.1)', label: '❌ Rejected' },
    };
    const s = map[status] || map.pending;
    return (
      <span style={{ color: s.color, background: s.bg, padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
        {s.label}
      </span>
    );
  };

  return (
    <div className="animate-fade">
      <h1 className="page-title">♻️ Smart Waste Pickup</h1>
      <p className="page-subtitle">Request waste collection and track it in real-time</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[
          { key: 'create', label: '➕ New Request' },
          { key: 'requests', label: `📋 My Requests (${requests.length})` },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{t.label}</button>
        ))}
      </div>

      {tab === 'create' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div className="card">
            <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Request Details</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="label">Waste Type</label>
                <select className="input" value={form.wasteType} onChange={e => setForm({ ...form, wasteType: e.target.value })}>
                  {['recyclable', 'organic', 'hazardous', 'electronic', 'general', 'medical'].map(t => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Quantity / Volume</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
                  {[
                    { val: 'small', label: '🗑️ Small', sub: '< 10kg' },
                    { val: 'medium', label: '📦 Medium', sub: '10-50kg' },
                    { val: 'large', label: '🚛 Large', sub: '> 50kg' },
                  ].map(q => (
                    <button type="button" key={q.val} onClick={() => setForm({ ...form, quantity: q.val })}
                      style={{
                        padding: '12px 8px', borderRadius: 10, textAlign: 'center',
                        border: `2px solid ${form.quantity === q.val ? 'var(--accent-green)' : 'var(--border)'}`,
                        background: form.quantity === q.val ? 'rgba(34,197,94,0.08)' : 'var(--bg-secondary)',
                        cursor: 'pointer', transition: 'var(--transition)'
                      }}>
                      <div style={{ fontSize: 20 }}>{q.label.split(' ')[0]}</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: form.quantity === q.val ? 'var(--accent-green)' : 'var(--text-primary)' }}>{q.label.split(' ')[1]}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{q.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="label">Scheduled Date</label>
                  <input className="input" type="date" value={form.scheduledDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm({ ...form, scheduledDate: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="label">Time Slot</label>
                  <select className="input" value={form.scheduledTimeSlot} onChange={e => setForm({ ...form, scheduledTimeSlot: e.target.value })}>
                    {['6am-9am', '9am-12pm', '12pm-3pm', '3pm-6pm', '6pm-9pm', 'anytime'].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="label">Pickup Address</label>
                <input className="input" placeholder="Enter full address" value={form.pickupAddress}
                  onChange={e => setForm({ ...form, pickupAddress: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="label">Estimated Weight (kg)</label>
                <input className="input" type="number" min="0" value={form.estimatedWeight}
                  onChange={e => setForm({ ...form, estimatedWeight: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="label">Notes (optional)</label>
                <textarea className="input" rows={3} placeholder="Any special instructions..."
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  style={{ resize: 'vertical' }} />
              </div>
              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? 'Creating Request...' : '🚛 Create Pickup Request'}
              </button>
            </form>
          </div>

          {/* Map */}
          <div className="card">
            <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 16 }}>📍 Select Location on Map</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Click on the map to set pickup location</p>
            <div style={{ height: 380, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <MapContainer center={markerPos} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='© OpenStreetMap contributors' />
                <Marker position={markerPos}>
                  <Popup>📍 Pickup Location<br />{form.pickupAddress || 'Click map to set'}</Popup>
                </Marker>
                <LocationPicker onSelect={handleMapClick} />
              </MapContainer>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
              📌 Selected: {markerPos[0].toFixed(4)}, {markerPos[1].toFixed(4)}
            </p>
          </div>
        </div>
      )}

      {tab === 'requests' && (
        <div>
          {requests.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">♻️</div><h3>No requests yet</h3>
              <p>Create your first waste pickup request</p>
              <button onClick={() => setTab('create')} className="btn btn-primary" style={{ marginTop: 16 }}>Create Request</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {requests.map(r => (
                <div key={r._id} className="card" style={{ position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>
                        {r.wasteType.charAt(0).toUpperCase() + r.wasteType.slice(1)} Waste • {r.quantity}
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>📍 {r.pickupAddress}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                        📅 {new Date(r.scheduledDate).toLocaleDateString()} • {r.scheduledTimeSlot}
                      </div>
                    </div>
                    {statusBadge(r.status)}
                  </div>
                  {r.collector && (
                    <div style={{ fontSize: 13, padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8, marginBottom: 10 }}>
                      🚛 Collector: <strong>{r.collector.name}</strong> • {r.collector.phone}
                      {r.collector.collectorInfo?.rating ? ` • ⭐ ${r.collector.collectorInfo.rating}` : ''}
                    </div>
                  )}
                  {r.status === 'completed' && !r.rating && (
                    <button onClick={() => setSelectedRequest(r._id)}
                      className="btn btn-secondary btn-sm">⭐ Rate this pickup</button>
                  )}
                  {r.rating && (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Your rating: {'⭐'.repeat(r.rating)} {r.feedback && `• "${r.feedback}"`}
                    </div>
                  )}
                  {r.ecoPointsAwarded > 0 && (
                    <div className="badge badge-green" style={{ marginTop: 8 }}>+{r.ecoPointsAwarded} eco points earned</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Rating modal */}
          {selectedRequest && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="card" style={{ width: 400, maxWidth: '90vw' }}>
                <h3 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>Rate Your Pickup</h3>
                <div className="form-group">
                  <label className="label">Rating</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[1,2,3,4,5].map(n => (
                      <button key={n} type="button" onClick={() => setRatingForm(f => ({ ...f, rating: n }))}
                        style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', opacity: n <= ratingForm.rating ? 1 : 0.3 }}>⭐</button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="label">Feedback (optional)</label>
                  <textarea className="input" rows={3} placeholder="Share your experience..."
                    value={ratingForm.feedback} onChange={e => setRatingForm(f => ({ ...f, feedback: e.target.value }))}
                    style={{ resize: 'vertical' }} />
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button onClick={() => handleRate(selectedRequest)} className="btn btn-primary" style={{ flex: 1 }}>Submit Rating</button>
                  <button onClick={() => setSelectedRequest(null)} className="btn btn-secondary">Cancel</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
