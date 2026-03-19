import React, { useState, useEffect } from 'react';
import { gameAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function GamePage() {
  const { user, refreshUser } = useAuth();
  const [gameState, setGameState] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [tab, setTab] = useState('world');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadGame(); }, []);

  const loadGame = async () => {
    try {
      const [game, lb] = await Promise.all([gameAPI.getState(), gameAPI.getLeaderboard()]);
      setGameState(game.data.gameState);
      setLeaderboard(lb.data.leaderboard);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const completeChallenge = async (id) => {
    try {
      const res = await gameAPI.completeChallenge(id);
      toast.success(`Challenge completed! +${res.data.pointsEarned} points 🎉`);
      setGameState(res.data.gameState);
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error completing challenge');
    }
  };

  if (loading) return <div className="page-loader"><div className="loading-spinner" /><span>Loading EcoLife...</span></div>;

  const env = gameState?.environment || {};
  const treeCount = env.treeCount || 1;
  const pollution = env.pollutionLevel || 50;
  const skyClarity = env.skyClarity || 60;
  const trashCount = env.trashCount || 0;

  // Sky gradient based on clarity & pollution
  const skyColor = pollution < 30
    ? 'linear-gradient(180deg, #1e40af 0%, #3b82f6 50%, #93c5fd 100%)'
    : pollution < 60
    ? 'linear-gradient(180deg, #374151 0%, #6b7280 50%, #9ca3af 100%)'
    : 'linear-gradient(180deg, #1c1917 0%, #44403c 50%, #78716c 100%)';

  return (
    <div className="animate-fade">
      <h1 className="page-title">🎮 EcoLife Game</h1>
      <p className="page-subtitle">Your virtual world reflects your real-world eco actions</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[
          { key: 'world', label: '🌍 My World' },
          { key: 'challenges', label: '🎯 Challenges' },
          { key: 'rewards', label: '🏆 Rewards' },
          { key: 'leaderboard', label: '📊 Leaderboard' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{t.label}</button>
        ))}
      </div>

      {tab === 'world' && (
        <div>
          {/* Stats bar */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div className="stat-icon">🌳</div>
              <div className="stat-value" style={{ color: '#22c55e' }}>{treeCount}</div>
              <div className="stat-label">Trees in World</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">☁️</div>
              <div className="stat-value" style={{ color: pollution > 60 ? 'var(--danger)' : '#fbbf24' }}>{pollution}%</div>
              <div className="stat-label">Pollution Level</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🌤️</div>
              <div className="stat-value" style={{ color: '#60a5fa' }}>{skyClarity}%</div>
              <div className="stat-label">Sky Clarity</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🗑️</div>
              <div className="stat-value" style={{ color: trashCount > 3 ? 'var(--danger)' : 'var(--accent-green)' }}>{trashCount}</div>
              <div className="stat-label">Trash Items</div>
            </div>
          </div>

          {/* Virtual World Canvas */}
          <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
            <div style={{ background: skyColor, minHeight: 380, position: 'relative', padding: '30px 20px 0' }}>
              {/* Sun or smog */}
              {pollution < 50 ? (
                <div style={{
                  position: 'absolute', top: 20, right: 40,
                  width: 60, height: 60, borderRadius: '50%',
                  background: 'radial-gradient(circle, #fde68a, #f59e0b)',
                  boxShadow: '0 0 40px rgba(245,158,11,0.6)',
                  animation: 'float 4s ease-in-out infinite'
                }} />
              ) : (
                <div style={{ position: 'absolute', top: 10, right: 30, fontSize: 40, opacity: 0.5 }}>🌫️</div>
              )}

              {/* Clouds */}
              {skyClarity > 50 && (
                <>
                  <div style={{ position: 'absolute', top: 30, left: '20%', fontSize: 36, opacity: 0.8, animation: 'float 5s ease-in-out infinite' }}>☁️</div>
                  <div style={{ position: 'absolute', top: 15, left: '45%', fontSize: 24, opacity: 0.6, animation: 'float 6s ease-in-out infinite 1s' }}>☁️</div>
                </>
              )}

              {/* Ground */}
              <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                height: 120,
                background: pollution > 70
                  ? 'linear-gradient(180deg, #44403c, #292524)'
                  : 'linear-gradient(180deg, #16a34a, #15803d)',
                borderRadius: '60% 60% 0 0 / 20px 20px 0 0'
              }} />

              {/* Trees */}
              <div style={{ position: 'absolute', bottom: 80, left: '10%', display: 'flex', gap: 20, flexWrap: 'wrap', maxWidth: '80%' }}>
                {Array.from({ length: Math.min(treeCount, 12) }).map((_, i) => (
                  <div key={i} style={{ animation: `float ${3 + (i % 3)}s ease-in-out infinite ${i * 0.3}s` }}>
                    <span style={{ fontSize: pollution > 60 ? 24 : 32 }}>
                      {pollution > 70 ? '🌵' : pollution > 40 ? '🌲' : '🌳'}
                    </span>
                  </div>
                ))}
                {treeCount > 12 && <span style={{ fontSize: 13, color: '#fff', opacity: 0.8, alignSelf: 'center' }}>+{treeCount - 12} more</span>}
              </div>

              {/* Animals (if clean) */}
              {pollution < 30 && (
                <div style={{ position: 'absolute', bottom: 90, right: '15%', fontSize: 28 }} className="animate-float">🦋</div>
              )}

              {/* Trash items */}
              {trashCount > 0 && (
                <div style={{ position: 'absolute', bottom: 82, right: '10%', display: 'flex', gap: 8 }}>
                  {Array.from({ length: Math.min(trashCount, 5) }).map((_, i) => (
                    <span key={i} style={{ fontSize: 20 }}>🗑️</span>
                  ))}
                </div>
              )}

              {/* Pollution smog */}
              {pollution > 60 && (
                <div style={{
                  position: 'absolute', inset: 0,
                  background: `rgba(100, 80, 60, ${(pollution - 60) / 200})`,
                  pointerEvents: 'none'
                }} />
              )}

              {/* Label */}
              <div style={{
                position: 'absolute', top: 16, left: 16,
                background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
                padding: '6px 14px', borderRadius: 20, fontSize: 13, color: '#fff', fontWeight: 600
              }}>
                {pollution < 20 ? '🌟 Paradise' : pollution < 40 ? '🌿 Healthy' : pollution < 60 ? '🌤️ OK' : pollution < 80 ? '⚠️ Polluted' : '🚨 Critical'}
              </div>
            </div>
          </div>

          {/* Eco stats */}
          <div className="grid-3">
            {[
              { icon: '🌳', label: 'Total Trees Grown', value: gameState?.stats?.totalTreesGrown || 0 },
              { icon: '♻️', label: 'Trash Removed', value: gameState?.stats?.totalTrashRemoved || 0 },
              { icon: '🎯', label: 'Challenges Done', value: gameState?.stats?.totalChallengesCompleted || 0 },
            ].map(s => (
              <div key={s.label} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'var(--accent-green)' }}>{s.value}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'challenges' && (
        <div>
          <div style={{ marginBottom: 20, padding: 16, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              💡 Daily challenges reset every midnight. Complete them to earn eco points and improve your world!
            </p>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            {(gameState?.currentChallenges || []).map(c => (
              <div key={c.id} className="card" style={{
                opacity: c.completed ? 0.7 : 1,
                borderColor: c.completed ? 'var(--accent-green)' : 'var(--border)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: 12, fontSize: 24,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: c.completed ? 'rgba(34,197,94,0.15)' : 'var(--bg-secondary)'
                    }}>
                      {c.completed ? '✅' : c.type === 'carbon' ? '🌱' : c.type === 'waste' ? '♻️' : c.type === 'chat' ? '🤖' : '🔥'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{c.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{c.description}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                        <div style={{ flex: 1, maxWidth: 140, height: 4, background: 'var(--bg-secondary)', borderRadius: 2 }}>
                          <div style={{
                            height: '100%', borderRadius: 2, background: 'var(--accent-green)',
                            width: `${Math.min(100, ((c.current || 0) / c.target) * 100)}%`
                          }} />
                        </div>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.current || 0}/{c.target}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 800, color: '#fbbf24', fontSize: 18 }}>+{c.reward}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>points</div>
                    </div>
                    {!c.completed && (
                      <button onClick={() => completeChallenge(c.id)} className="btn btn-primary btn-sm">
                        Complete
                      </button>
                    )}
                    {c.completed && <span className="badge badge-green">Done ✓</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'rewards' && (
        <div>
          <div className="grid-3">
            {(gameState?.unlockedRewards || []).map(r => (
              <div key={r.id} className="card" style={{ textAlign: 'center', borderColor: 'rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.05)' }}>
                <div style={{ fontSize: 52, marginBottom: 12 }}>{r.icon}</div>
                <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{r.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>{r.description}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Unlocked {new Date(r.unlockedAt).toLocaleDateString()}</div>
              </div>
            ))}
            {/* Locked rewards */}
            {[
              { icon: '🌱', name: 'First Steps', desc: 'Earn 100 eco points', req: '100 pts' },
              { icon: '⚡', name: 'Eco Warrior', desc: 'Earn 500 eco points', req: '500 pts' },
              { icon: '🏆', name: 'Green Champion', desc: 'Earn 1000 eco points', req: '1000 pts' },
              { icon: '🌳', name: 'Forest Builder', desc: 'Grow 10 trees in EcoLife', req: '10 trees' },
              { icon: '🌍', name: 'Earth Guardian', desc: 'Reach Earth Guardian level', req: 'Level 4' },
            ].filter(r => !gameState?.unlockedRewards?.find(u => u.name === r.name)).map(r => (
              <div key={r.name} className="card" style={{ textAlign: 'center', opacity: 0.5 }}>
                <div style={{ fontSize: 52, marginBottom: 12, filter: 'grayscale(100%)' }}>{r.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{r.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>{r.desc}</div>
                <span className="badge badge-yellow">🔒 {r.req}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'leaderboard' && (
        <div className="card">
          <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>🏆 Global Eco Leaderboard</h2>
          {leaderboard.map((u, i) => (
            <div key={u.rank} style={{
              display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0',
              borderBottom: '1px solid var(--border)',
              background: u.name === user?.name ? 'rgba(34,197,94,0.05)' : 'transparent'
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15,
                background: i === 0 ? 'linear-gradient(135deg, #fde68a, #f59e0b)' :
                  i === 1 ? 'linear-gradient(135deg, #d1d5db, #9ca3af)' :
                  i === 2 ? 'linear-gradient(135deg, #fdba74, #ea580c)' : 'var(--bg-secondary)',
                color: i < 3 ? '#fff' : 'var(--text-secondary)', flexShrink: 0
              }}>
                {i < 3 ? ['🥇', '🥈', '🥉'][i] : u.rank}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}{u.name === user?.name ? ' (You)' : ''}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.level} • 🔥 {u.streak} streak</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 800, color: 'var(--accent-green)', fontSize: 16 }}>{u.ecoPoints.toLocaleString()}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>eco points</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
