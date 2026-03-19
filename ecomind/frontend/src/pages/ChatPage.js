import React, { useState, useEffect, useRef } from 'react';
import { chatAPI } from '../utils/api';
import toast from 'react-hot-toast';

const SUGGESTIONS = [
  'How can I reduce my carbon footprint?',
  'What are the best ways to recycle at home?',
  'Explain AQI levels and their health impacts',
  'Tips for composting organic waste',
  'How does renewable energy help the environment?',
  'What foods have the lowest carbon footprint?',
];

export default function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [histLoading, setHistLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadHistory = async () => {
    try {
      const res = await chatAPI.getHistory(30);
      if (res.data.messages.length === 0) {
        setMessages([{
          _id: 'welcome', role: 'assistant',
          content: "Hello! 🌍 I'm EcoBot, your AI environmental guide. I can help you with carbon footprint tips, waste management, air quality, and sustainable living advice.\n\nWhat eco topic would you like to explore today? 🌱",
          createdAt: new Date()
        }]);
      } else {
        setMessages(res.data.messages);
      }
    } catch (e) { console.error(e); }
    finally { setHistLoading(false); }
  };

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg = { _id: Date.now().toString(), role: 'user', content: msg, createdAt: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await chatAPI.sendMessage(msg);
      setMessages(prev => [...prev, res.data.message]);
    } catch (err) {
      toast.error('Failed to send message');
      const errMsg = { _id: 'err', role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', createdAt: new Date() };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    try {
      await chatAPI.clearHistory();
      setMessages([{
        _id: 'welcome-new', role: 'assistant',
        content: "Chat cleared! 🌿 How can I help you with your eco journey today?",
        createdAt: new Date()
      }]);
    } catch (e) { toast.error('Failed to clear chat'); }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>🤖 Eco Assistant</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>AI-powered environmental guidance — ask anything about sustainability</p>
        </div>
        <button onClick={clearChat} className="btn btn-secondary btn-sm">🗑️ Clear Chat</button>
      </div>

      {/* Suggestions (only when few messages) */}
      {messages.length <= 1 && (
        <div style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Quick questions</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => sendMessage(s)}
                style={{
                  padding: '7px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)',
                  borderRadius: 20, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer',
                  transition: 'var(--transition)'
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-green)'; e.currentTarget.style.color = 'var(--accent-green)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
              >{s}</button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 16
      }}>
        {histLoading ? (
          <div className="page-loader"><div className="loading-spinner" /></div>
        ) : (
          messages.map(msg => (
            <div key={msg._id} style={{
              display: 'flex', gap: 12,
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              alignItems: 'flex-start'
            }}>
              {/* Avatar */}
              <div style={{
                width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontSize: 18,
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, var(--accent-green), var(--accent-emerald))'
                  : 'linear-gradient(135deg, #1d4ed8, #2563eb)'
              }}>
                {msg.role === 'user' ? '👤' : '🤖'}
              </div>

              {/* Bubble */}
              <div style={{
                maxWidth: '72%', padding: '14px 18px', borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                background: msg.role === 'user' ? 'linear-gradient(135deg, var(--accent-green), var(--accent-emerald))' : 'var(--bg-card)',
                border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                color: msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                fontSize: 14, lineHeight: 1.7,
                boxShadow: 'var(--shadow)'
              }}>
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                <div style={{
                  fontSize: 11, marginTop: 6, opacity: 0.6, textAlign: msg.role === 'user' ? 'right' : 'left'
                }}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0
            }}>🤖</div>
            <div style={{
              padding: '16px 20px', background: 'var(--bg-card)', borderRadius: '18px 18px 18px 4px',
              border: '1px solid var(--border)', display: 'flex', gap: 6, alignItems: 'center'
            }}>
              {[0, 0.2, 0.4].map(d => (
                <div key={d} style={{
                  width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)',
                  animation: `pulse 1s ease-in-out ${d}s infinite`
                }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        marginTop: 16, padding: '14px 16px',
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 16, display: 'flex', gap: 12, alignItems: 'flex-end'
      }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask about carbon reduction, recycling, air quality, sustainable living... (Enter to send)"
          rows={1}
          style={{
            flex: 1, background: 'transparent', border: 'none', outline: 'none',
            color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontSize: 14,
            resize: 'none', maxHeight: 120, overflowY: 'auto', lineHeight: 1.5
          }}
          onInput={e => {
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
          }}
        />
        <button onClick={() => sendMessage()} disabled={!input.trim() || loading}
          style={{
            width: 40, height: 40, borderRadius: 10, border: 'none',
            background: input.trim() && !loading ? 'linear-gradient(135deg, var(--accent-green), var(--accent-emerald))' : 'var(--bg-secondary)',
            color: '#fff', fontSize: 18, cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            transition: 'var(--transition)'
          }}>
          {loading ? '⏳' : '➤'}
        </button>
      </div>
      <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
        Add your OpenAI API key in .env for full AI responses • Press Enter to send, Shift+Enter for new line
      </p>
    </div>
  );
}
