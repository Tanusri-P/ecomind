import React, { useState, useEffect } from 'react';
import { Line, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { carbonAPI } from '../utils/api';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

const defaultForm = {
  travel: { car: { distance: 0, fuelType: 'petrol' }, bus: { distance: 0 }, train: { distance: 0 }, flight: { distance: 0 }, bike: { distance: 0 } },
  electricity: { usage: 0, renewablePercent: 0 },
  food: { meatMeals: 0, vegetarianMeals: 0, veganMeals: 0, dairyServings: 0 },
  shopping: { clothing: 0, electronics: 0, plastic: 0 },
  date: new Date().toISOString().split('T')[0]
};

export default function CarbonPage() {
  const [form, setForm] = useState(defaultForm);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('log');
  const [lastResult, setLastResult] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [h, s] = await Promise.all([carbonAPI.getHistory({ period: '30' }), carbonAPI.getStats()]);
      setHistory(h.data.entries);
      setStats(s.data.stats);
    } catch (e) { console.error(e); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await carbonAPI.logCarbon(form);
      setLastResult(res.data);
      toast.success(`Logged! Eco Score: ${res.data.entry.ecoScore}/100 🌿`);
      setForm(defaultForm);
      loadData();
      setTab('history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to log carbon');
    } finally {
      setLoading(false);
    }
  };

  const set = (path, val) => {
    const keys = path.split('.');
    setForm(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = parseFloat(val) || val;
      return next;
    });
  };

  const trendColor = stats?.trend === 'improving' ? 'var(--accent-green)' : stats?.trend === 'worsening' ? 'var(--danger)' : 'var(--warning)';
  const trendIcon = stats?.trend === 'improving' ? '📉' : stats?.trend === 'worsening' ? '📈' : '➡️';

  const chartData = {
    labels: history.slice(0, 14).reverse().map(e => new Date(e.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'CO₂ Emissions (kg)',
      data: history.slice(0, 14).reverse().map(e => e.emissions.total),
      borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.1)',
      fill: true, tension: 0.4, pointBackgroundColor: '#22c55e', pointRadius: 4
    }]
  };

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b', font: { size: 11 } } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } }
    }
  };

  return (
    <div className="animate-fade">
      <h1 className="page-title">🌡️ Carbon Footprint Tracker</h1>
      <p className="page-subtitle">Log your daily activities and track your CO₂ emissions</p>

      {/* Stats row */}
      {stats && (
        <div className="grid-4" style={{ marginBottom: 28 }}>
          <div className="stat-card">
            <div className="stat-icon">📅</div>
            <div className="stat-value">{stats.monthlyTotal}<span style={{ fontSize: 14 }}>kg</span></div>
            <div className="stat-label">Monthly CO₂</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-value">{stats.avgDailyEmissions}<span style={{ fontSize: 14 }}>kg</span></div>
            <div className="stat-label">Daily Average</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🌿</div>
            <div className="stat-value">{stats.latestEcoScore}</div>
            <div className="stat-label">Latest Eco Score</div>
          </div>
          <div className="stat-card" style={{ borderColor: trendColor + '44' }}>
            <div className="stat-icon">{trendIcon}</div>
            <div className="stat-value" style={{ color: trendColor, fontSize: 22, textTransform: 'capitalize' }}>{stats.trend}</div>
            <div className="stat-label">Your Trend</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['log', 'history', 'chart'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            style={{ textTransform: 'capitalize' }}>{t === 'log' ? '➕ Log Entry' : t === 'history' ? '📋 History' : '📈 Chart'}</button>
        ))}
      </div>

      {tab === 'log' && (
        <div className="card">
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Log Today's Carbon Footprint</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="label">Date</label>
              <input className="input" type="date" value={form.date} max={new Date().toISOString().split('T')[0]}
                onChange={e => set('date', e.target.value)} />
            </div>

            {/* Travel */}
            <div style={{ padding: 20, background: 'var(--bg-secondary)', borderRadius: 12, marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent-green)', marginBottom: 16 }}>🚗 Travel</h3>
              <div className="grid-3">
                <div className="form-group">
                  <label className="label">Car (km)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.travel.car.distance || ''} onChange={e => set('travel.car.distance', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="label">Fuel Type</label>
                  <select className="input" value={form.travel.car.fuelType} onChange={e => set('travel.car.fuelType', e.target.value)}>
                    <option value="petrol">Petrol</option><option value="diesel">Diesel</option><option value="electric">Electric</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Bus (km)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.travel.bus.distance || ''} onChange={e => set('travel.bus.distance', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="label">Train (km)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.travel.train.distance || ''} onChange={e => set('travel.train.distance', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="label">Flight (km)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.travel.flight.distance || ''} onChange={e => set('travel.flight.distance', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="label">Bike (km)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.travel.bike.distance || ''} onChange={e => set('travel.bike.distance', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Electricity */}
            <div style={{ padding: 20, background: 'var(--bg-secondary)', borderRadius: 12, marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#fbbf24', marginBottom: 16 }}>⚡ Electricity</h3>
              <div className="grid-2">
                <div className="form-group">
                  <label className="label">Usage (kWh)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.electricity.usage || ''} onChange={e => set('electricity.usage', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="label">Renewable % (if known)</label>
                  <input className="input" type="number" min="0" max="100" placeholder="0" value={form.electricity.renewablePercent || ''} onChange={e => set('electricity.renewablePercent', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Food */}
            <div style={{ padding: 20, background: 'var(--bg-secondary)', borderRadius: 12, marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#f97316', marginBottom: 16 }}>🍽️ Food</h3>
              <div className="grid-4">
                {[
                  { key: 'food.meatMeals', label: 'Meat Meals' },
                  { key: 'food.vegetarianMeals', label: 'Veg Meals' },
                  { key: 'food.veganMeals', label: 'Vegan Meals' },
                  { key: 'food.dairyServings', label: 'Dairy Servings' }
                ].map(f => (
                  <div key={f.key} className="form-group">
                    <label className="label">{f.label}</label>
                    <input className="input" type="number" min="0" placeholder="0"
                      value={form.food[f.key.split('.')[1]] || ''}
                      onChange={e => set(f.key, e.target.value)} />
                  </div>
                ))}
              </div>
            </div>

            {/* Shopping */}
            <div style={{ padding: 20, background: 'var(--bg-secondary)', borderRadius: 12, marginBottom: 24 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#a78bfa', marginBottom: 16 }}>🛍️ Shopping</h3>
              <div className="grid-3">
                {[
                  { key: 'shopping.clothing', label: 'Clothing Items' },
                  { key: 'shopping.electronics', label: 'Electronics' },
                  { key: 'shopping.plastic', label: 'Plastic (kg)' }
                ].map(f => (
                  <div key={f.key} className="form-group">
                    <label className="label">{f.label}</label>
                    <input className="input" type="number" min="0" placeholder="0"
                      value={form.shopping[f.key.split('.')[1]] || ''}
                      onChange={e => set(f.key, e.target.value)} />
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Calculating...' : '🌱 Calculate & Save'}
            </button>
          </form>

          {lastResult && (
            <div style={{ marginTop: 28, padding: 24, background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 14 }}>
              <h3 style={{ fontWeight: 700, marginBottom: 16, color: 'var(--accent-green)' }}>✅ Entry Saved!</h3>
              <div className="grid-4" style={{ marginBottom: 16 }}>
                <div><div style={{ fontSize: 22, fontWeight: 800 }}>{lastResult.entry.emissions.total}kg</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total CO₂</div></div>
                <div><div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-green)' }}>{lastResult.entry.ecoScore}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Eco Score</div></div>
                <div><div style={{ fontSize: 22, fontWeight: 800, color: '#fbbf24' }}>+{lastResult.pointsEarned}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Points Earned</div></div>
              </div>
              {lastResult.entry.tips?.length > 0 && (
                <div><p style={{ fontWeight: 600, marginBottom: 8, fontSize: 14 }}>💡 Eco Tips:</p>
                  {lastResult.entry.tips.map((t, i) => <p key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>• {t}</p>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>Emission History</h2>
          {history.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📋</div><h3>No entries yet</h3><p>Start logging to see your history</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Date', 'Travel', 'Electricity', 'Food', 'Shopping', 'Total', 'Eco Score'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map(e => (
                    <tr key={e._id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={el => el.currentTarget.style.background = 'var(--bg-secondary)'}
                      onMouseLeave={el => el.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '12px' }}>{new Date(e.date).toLocaleDateString()}</td>
                      <td style={{ padding: '12px' }}>{e.emissions.travel}kg</td>
                      <td style={{ padding: '12px' }}>{e.emissions.electricity}kg</td>
                      <td style={{ padding: '12px' }}>{e.emissions.food}kg</td>
                      <td style={{ padding: '12px' }}>{e.emissions.shopping}kg</td>
                      <td style={{ padding: '12px', fontWeight: 700 }}>{e.emissions.total}kg</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          background: e.ecoScore >= 70 ? 'rgba(34,197,94,0.15)' : e.ecoScore >= 40 ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                          color: e.ecoScore >= 70 ? 'var(--accent-green)' : e.ecoScore >= 40 ? '#fbbf24' : 'var(--danger)',
                          padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700
                        }}>{e.ecoScore}/100</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'chart' && (
        <div className="card">
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>CO₂ Emission Trend (Last 14 days)</h2>
          {history.length > 0 ? (
            <div style={{ height: 300 }}>
              <Line data={chartData} options={chartOptions} />
            </div>
          ) : (
            <div className="empty-state"><div className="empty-state-icon">📈</div><h3>No data yet</h3><p>Log carbon entries to see trends</p></div>
          )}
        </div>
      )}
    </div>
  );
}
