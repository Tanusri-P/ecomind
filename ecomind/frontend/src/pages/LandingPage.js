import React from 'react';
import { Link } from 'react-router-dom';

export default function LandingPage() {
  const features = [
    { icon: '🌡️', title: 'Carbon Tracker', desc: 'Log your daily activities and get precise CO₂ calculations with personalized reduction tips.' },
    { icon: '🌫️', title: 'Air Quality Monitor', desc: 'Real-time AQI data with health recommendations for your location.' },
    { icon: '♻️', title: 'Smart Waste Pickup', desc: 'Connect with certified collectors. Track your pickup in real-time on the map.' },
    { icon: '🤖', title: 'AI Eco Assistant', desc: 'Get instant answers to environmental questions from our AI-powered chatbot.' },
    { icon: '🎮', title: 'EcoLife Game', desc: 'Watch your virtual world transform as you take real eco-friendly actions.' },
    { icon: '📊', title: 'Eco Reports', desc: 'Download monthly PDF reports of your environmental impact and progress.' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', fontFamily: 'var(--font-body)' }}>
      {/* Navbar */}
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 60px', borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, background: 'rgba(10,22,40,0.95)',
        backdropFilter: 'blur(20px)', zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 28 }}>🌱</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--accent-green)' }}>EcoMind</span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/login" className="btn btn-secondary">Sign In</Link>
          <Link to="/register" className="btn btn-primary">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign: 'center', padding: '100px 40px 80px', position: 'relative', overflow: 'hidden' }}>
        {/* Background glow */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 800, height: 400, borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(34,197,94,0.08) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />
        <div className="animate-fade">
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
            borderRadius: 20, padding: '6px 16px', marginBottom: 24,
            fontSize: 13, color: 'var(--accent-green)', fontWeight: 600
          }}>
            <span>✨</span> AI-Powered Environmental Platform
          </div>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 'clamp(42px, 7vw, 80px)',
            fontWeight: 800, lineHeight: 1.1, marginBottom: 24,
            background: 'linear-gradient(135deg, #f0fdf4, #22c55e, #10b981)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
          }}>
            Save the Planet,<br />One Action at a Time
          </h1>
          <p style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Track your carbon footprint, request waste pickups, monitor air quality, and earn rewards for eco-friendly actions — all in one platform.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              🌱 Start Your Eco Journey
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Sign In
            </Link>
          </div>
          {/* Stats */}
          <div style={{ display: 'flex', gap: 40, justifyContent: 'center', marginTop: 60, flexWrap: 'wrap' }}>
            {[
              { value: '10K+', label: 'Active Users' },
              { value: '50K kg', label: 'CO₂ Saved' },
              { value: '5K+', label: 'Pickups Done' },
              { value: '98%', label: 'Satisfaction' }
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 800, color: 'var(--accent-green)' }}>{s.value}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 60px', background: 'var(--bg-secondary)' }}>
        <h2 style={{
          fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 800,
          textAlign: 'center', marginBottom: 12, color: 'var(--text-primary)'
        }}>Everything You Need</h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: 60, fontSize: 16 }}>
          A complete ecosystem for sustainable living
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, maxWidth: 1100, margin: '0 auto' }}>
          {features.map(f => (
            <div key={f.title} className="card" style={{ transition: 'all 0.3s' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = 'var(--accent-green)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
            >
              <div style={{ fontSize: 40, marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding: '80px 60px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 800, textAlign: 'center', marginBottom: 60 }}>
          How EcoMind Works
        </h2>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 0, flexWrap: 'wrap', maxWidth: 900, margin: '0 auto', position: 'relative' }}>
          {[
            { step: '01', title: 'Sign Up', desc: 'Create your account as a user or waste collector' },
            { step: '02', title: 'Track Impact', desc: 'Log carbon footprint, check AQI, request pickups' },
            { step: '03', title: 'Earn Points', desc: 'Get eco points for every sustainable action' },
            { step: '04', title: 'Level Up', desc: 'Rise from Beginner to Earth Guardian!' },
          ].map((s, i) => (
            <div key={s.step} style={{ textAlign: 'center', padding: 30, flex: '1 1 200px' }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%', margin: '0 auto 16px',
                background: 'linear-gradient(135deg, var(--accent-green), var(--accent-emerald))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: '#fff',
                boxShadow: '0 8px 24px rgba(34,197,94,0.3)'
              }}>{s.step}</div>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{s.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{
        padding: '80px 60px', textAlign: 'center',
        background: 'linear-gradient(135deg, rgba(34,197,94,0.1), rgba(16,185,129,0.05))',
        borderTop: '1px solid var(--border)'
      }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 800, marginBottom: 16 }}>
          Ready to Make a Difference?
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 16, marginBottom: 36 }}>
          Join thousands of eco-warriors building a sustainable future
        </p>
        <Link to="/register" className="btn btn-primary btn-lg">
          🌍 Join EcoMind Free
        </Link>
      </section>

      {/* Footer */}
      <footer style={{ padding: '30px 60px', borderTop: '1px solid var(--border)', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        <span>🌱 EcoMind — AI-Powered Environmental Sustainability Platform</span>
      </footer>
    </div>
  );
}
