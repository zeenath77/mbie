import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../utils/api';
import { useAuthStore } from '../utils/store';

export default function LoginPage() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const { setAuth } = useAuthStore();
  const navigate    = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please enter email and password.'); return; }
    setLoading(true); setError('');
    try {
      const { user, token } = await authAPI.login(email, password);
      setAuth(user, token);
      navigate('/dashboard');
    } catch (err) {
      setError(err?.error || 'Login failed. Please check your credentials.');
    } finally { setLoading(false); }
  };

  // Demo quick-fill
  const fillDemo = () => { setEmail('admin@mbie.ai'); setPassword('mbie2024!'); };

  return (
    <div style={{ minHeight:'100vh', background:'#050810', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'DM Sans,sans-serif', position:'relative', overflow:'hidden' }}>
      {/* Background grid */}
      <div style={{ position:'fixed', inset:0, backgroundImage:'linear-gradient(rgba(99,179,237,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(99,179,237,0.03) 1px,transparent 1px)', backgroundSize:'40px 40px', pointerEvents:'none' }} />
      <div style={{ position:'fixed', inset:0, background:'radial-gradient(ellipse 60% 40% at 50% 0%,rgba(99,179,237,0.07) 0%,transparent 70%)', pointerEvents:'none' }} />

      <div style={{ position:'relative', zIndex:1, width:380 }}>
        {/* Logo block */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ fontFamily:'Bebas Neue,sans-serif', fontSize:52, letterSpacing:8, color:'#63b3ed', textShadow:'0 0 40px rgba(99,179,237,0.35)', lineHeight:1 }}>MBIE</div>
          <div style={{ fontFamily:'DM Mono,monospace', fontSize:9, color:'#4a5568', letterSpacing:3, marginTop:6 }}>MULTIMODAL BEHAVIORAL INTELLIGENCE ENGINE</div>
          <div style={{ display:'flex', justifyContent:'center', gap:6, marginTop:12 }}>
            {['FACIAL','VOCAL','NLP','FUSION'].map(t=>(
              <span key={t} style={{ fontFamily:'DM Mono,monospace', fontSize:8, padding:'2px 7px', borderRadius:3, background:'rgba(99,179,237,0.08)', border:'1px solid rgba(99,179,237,0.15)', color:'#63b3ed', letterSpacing:0.5 }}>{t}</span>
            ))}
          </div>
        </div>

        {/* Card */}
        <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.15)', borderRadius:12, padding:'32px 28px', boxShadow:'0 24px 64px rgba(0,0,0,0.5)' }}>
          <div style={{ fontFamily:'DM Mono,monospace', fontSize:10, color:'#718096', letterSpacing:2, marginBottom:22 }}>SIGN IN TO YOUR WORKSPACE</div>

          {error && (
            <div style={{ background:'rgba(252,129,129,0.08)', border:'1px solid rgba(252,129,129,0.25)', borderRadius:6, padding:'9px 12px', color:'#fc8181', fontSize:11, marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <label style={{ fontFamily:'DM Mono,monospace', fontSize:9, color:'#718096', letterSpacing:1.5, display:'block', marginBottom:5 }}>EMAIL ADDRESS</label>
            <input
              type="email" value={email} onChange={e=>setEmail(e.target.value)}
              placeholder="interviewer@company.com" required autoFocus
              style={{ width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(99,179,237,0.15)', borderRadius:6, padding:'10px 12px', color:'#e2e8f0', fontSize:13, fontFamily:'DM Sans,sans-serif', outline:'none', marginBottom:16, transition:'border-color .2s' }}
              onFocus={e=>e.target.style.borderColor='rgba(99,179,237,0.4)'}
              onBlur={e=>e.target.style.borderColor='rgba(99,179,237,0.15)'}
            />
            <label style={{ fontFamily:'DM Mono,monospace', fontSize:9, color:'#718096', letterSpacing:1.5, display:'block', marginBottom:5 }}>PASSWORD</label>
            <input
              type="password" value={password} onChange={e=>setPassword(e.target.value)}
              placeholder="••••••••" required
              style={{ width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(99,179,237,0.15)', borderRadius:6, padding:'10px 12px', color:'#e2e8f0', fontSize:13, fontFamily:'DM Sans,sans-serif', outline:'none', marginBottom:22, transition:'border-color .2s' }}
              onFocus={e=>e.target.style.borderColor='rgba(99,179,237,0.4)'}
              onBlur={e=>e.target.style.borderColor='rgba(99,179,237,0.15)'}
            />
            <button type="submit" disabled={loading}
              style={{ width:'100%', padding:'11px', borderRadius:6, border:'none', background: loading ? 'rgba(99,179,237,0.3)' : 'linear-gradient(135deg,#63b3ed,#4fd1c5)', color:'#050810', fontSize:11, fontFamily:'DM Mono,monospace', letterSpacing:2, cursor: loading ? 'not-allowed' : 'pointer', fontWeight:700, transition:'opacity .2s' }}>
              {loading ? 'AUTHENTICATING…' : 'SIGN IN →'}
            </button>
          </form>

          {/* Demo credentials hint */}
          <div style={{ marginTop:18, padding:'10px 12px', background:'rgba(246,173,85,0.06)', border:'1px solid rgba(246,173,85,0.15)', borderRadius:6, cursor:'pointer' }} onClick={fillDemo}>
            <div style={{ fontFamily:'DM Mono,monospace', fontSize:8, color:'#f6ad55', letterSpacing:1, marginBottom:4 }}>DEMO CREDENTIALS (click to fill)</div>
            <div style={{ fontSize:11, color:'#718096' }}>admin@mbie.ai · mbie2024!</div>
          </div>
        </div>

        <div style={{ textAlign:'center', marginTop:16, fontFamily:'DM Mono,monospace', fontSize:9, color:'#4a5568', letterSpacing:1 }}>
          MBIE v2.4 · BEHAVIORAL INTELLIGENCE ENGINE
        </div>
      </div>

      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');*{box-sizing:border-box;margin:0;padding:0}`}</style>
    </div>
  );
}
