// ===================== ReportsPage.js =====================
import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../utils/api';
import toast from 'react-hot-toast';

export function ReportsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => { loadSummary(); }, [month, year]);

  const loadSummary = async () => {
    try {
      const res = await reportsAPI.getSummary({ month, year });
      setSummary(res.data.summary);
    } catch (e) { console.error(e); }
  };

  const downloadPDF = async () => {
    setDownloading(true);
    try {
      const res = await reportsAPI.downloadMonthly({ month, year });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `EcoMind_Report_${month}_${year}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('PDF downloaded!');
    } catch (e) {
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  return (
    <div className="animate-fade">
      <h1 className="page-title">📊 Eco Reports</h1>
      <p className="page-subtitle">Download your monthly environmental impact report</p>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Month</label>
            <select className="input" style={{ width: 160 }} value={month} onChange={e => setMonth(parseInt(e.target.value))}>
              {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Year</label>
            <select className="input" style={{ width: 120 }} value={year} onChange={e => setYear(parseInt(e.target.value))}>
              {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <button onClick={downloadPDF} disabled={downloading} className="btn btn-primary btn-lg">
            {downloading ? '⏳ Generating...' : '📥 Download PDF Report'}
          </button>
        </div>
      </div>

      {summary && (
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, marginBottom: 20 }}>
            {months[summary.month - 1]} {summary.year} Summary
          </h2>
          <div className="grid-3" style={{ marginBottom: 24 }}>
            {[
              { icon: '📝', label: 'Carbon Entries', value: summary.carbonEntries },
              { icon: '🌡️', label: 'Total CO₂ (kg)', value: summary.totalEmissions?.toFixed(2) || '0' },
              { icon: '🌿', label: 'Avg Eco Score', value: summary.avgEcoScore || '0' },
              { icon: '📦', label: 'Waste Requests', value: summary.wasteRequests },
              { icon: '✅', label: 'Completed Pickups', value: summary.completedPickups },
              { icon: '🏆', label: 'Points Earned Est.', value: (summary.carbonEntries * 25) + (summary.completedPickups * 100) },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="card" style={{ background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.2)' }}>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>📄 Your report will include:</h3>
            {['Full carbon breakdown by category (travel, food, electricity, shopping)', 'Month-over-month comparison chart', 'Personalized eco improvement tips', 'Waste pickup history and impact summary', 'Eco points earned and level progress'].map(item => (
              <div key={item} style={{ display: 'flex', gap: 10, padding: '6px 0', fontSize: 14, color: 'var(--text-secondary)' }}>
                <span>✅</span><span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;
