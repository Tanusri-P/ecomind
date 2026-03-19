import React, { useState, useEffect } from 'react';
import { aqiAPI } from '../utils/api';

export default function AQIPage() {
  const [aqiData, setAqiData] = useState(null);
  const [city, setCity] = useState('Coimbatore');
  const [inputCity, setInputCity] = useState('Coimbatore');
  const [loading, setLoading] = useState(false);
  const [useGeo, setUseGeo] = useState(false);

  useEffect(() => { fetchAQI(); }, []);

  const fetchAQI = async (c = city) => {
    setLoading(true);
    try {
      const res = await aqiAPI.getByCity(c);
      setAqiData(res.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchByGeo = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported');
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const res = await aqiAPI.getByGeo(pos.coords.latitude, pos.coords.longitude);
        setAqiData(res.data.data);
        setCity('Your Location');
        setInputCity('Your Location');
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }, () => { setLoading(false); alert('Could not get location'); });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCity(inputCity);
    fetchAQI(inputCity);
  };

  const aqiValue = aqiData?.aqi || 0;
  const aqiColor = aqiData?.color || '#22c55e';
  const percent = Math.min(100, (aqiValue / 300) * 100);

  const pollutants = aqiData?.pollutants || {};

  return (
    <div className="animate-fade">
      <h1 className="page-title">🌫️ Air Quality Monitor</h1>
      <p className="page-subtitle">Real-time AQI data and health recommendations</p>

      {/* Search */}
      <div className="card" style={{ marginBottom: 24 }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <input className="input" style={{ flex: 1, minWidth: 200 }}
            placeholder="Enter city name..." value={inputCity}
            onChange={e => setInputCity(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : '🔍 Search'}
          </button>
          <button type="button" onClick={fetchByGeo} className="btn btn-secondary" disabled={loading}>
            📍 Use My Location
          </button>
        </form>
      </div>

      {loading && <div className="page-loader"><div className="loading-spinner" /><span>Fetching air quality data...</span></div>}

      {aqiData && !loading && (
        <>
          {/* Main AQI card */}
          <div style={{
            background: `linear-gradient(135deg, ${aqiColor}22, ${aqiColor}08)`,
            border: `1px solid ${aqiColor}44`,
            borderRadius: 20, padding: 32, marginBottom: 24, textAlign: 'center'
          }}>
            <div style={{ fontSize: 15, color: 'var(--text-muted)', marginBottom: 8 }}>Air Quality Index</div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{aqiData.city || city}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 96, fontWeight: 800, color: aqiColor, lineHeight: 1 }}>
              {aqiValue}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: aqiColor, marginBottom: 12 }}>{aqiData.category}</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15, maxWidth: 500, margin: '0 auto', lineHeight: 1.6 }}>
              {aqiData.message}
            </p>

            {/* AQI bar */}
            <div style={{ marginTop: 24, maxWidth: 400, margin: '24px auto 0' }}>
              <div style={{ height: 10, background: 'rgba(255,255,255,0.1)', borderRadius: 5, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: `${percent}%`, borderRadius: 5,
                  background: `linear-gradient(90deg, #00E400, #FFFF00, #FF7E00, #FF0000, #8F3F97)`,
                  transition: 'width 1s ease'
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                <span>Good (0)</span><span>Moderate</span><span>Unhealthy</span><span>Hazardous (300+)</span>
              </div>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
              Updated: {aqiData.updatedAt ? new Date(aqiData.updatedAt).toLocaleString() : 'Just now'}
              {aqiData.note && <span style={{ color: 'var(--warning)', marginLeft: 8 }}>⚠️ {aqiData.note}</span>}
            </div>
          </div>

          {/* Pollutants */}
          {Object.keys(pollutants).some(k => pollutants[k] !== null) && (
            <div className="card" style={{ marginBottom: 24 }}>
              <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>Pollutant Levels</h2>
              <div className="grid-3">
                {[
                  { key: 'pm25', label: 'PM2.5', unit: 'μg/m³', safe: 12 },
                  { key: 'pm10', label: 'PM10', unit: 'μg/m³', safe: 50 },
                  { key: 'o3', label: 'Ozone (O₃)', unit: 'ppb', safe: 70 },
                  { key: 'no2', label: 'NO₂', unit: 'ppb', safe: 53 },
                  { key: 'so2', label: 'SO₂', unit: 'ppb', safe: 35 },
                  { key: 'co', label: 'CO', unit: 'ppm', safe: 9 },
                ].filter(p => pollutants[p.key] !== null && pollutants[p.key] !== undefined).map(p => {
                  const val = pollutants[p.key];
                  const isHigh = val > p.safe;
                  return (
                    <div key={p.key} style={{
                      padding: 16, background: 'var(--bg-secondary)', borderRadius: 12,
                      border: `1px solid ${isHigh ? 'var(--danger)' : 'var(--border)'}`
                    }}>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{p.label}</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: isHigh ? 'var(--danger)' : 'var(--accent-green)' }}>{val}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.unit} {isHigh ? '⚠️ Above safe' : '✅ Safe level'}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Health recommendations */}
          <div className="card">
            <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>💊 Health Recommendations</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              {aqiData.recommendations?.map((rec, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12,
                  padding: '14px 16px', background: 'var(--bg-secondary)', borderRadius: 10,
                  border: '1px solid var(--border)'
                }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>
                    {i === 0 ? '🏃' : i === 1 ? '😷' : i === 2 ? '🏠' : i === 3 ? '💨' : '⚕️'}
                  </span>
                  <span style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
