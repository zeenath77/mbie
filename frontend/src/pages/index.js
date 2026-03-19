// LoginPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../utils/api';
import { useAuthStore } from '../utils/store';

export function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { setAuth }             = useAuthStore();
  const navigate                = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { user, token } = await authAPI.login(email, password);
      setAuth(user, token);
      navigate('/dashboard');
    } catch (err) {
      setError(err?.error || 'Login failed. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const s = {
    page:   { minHeight:'100vh', background:'#050810', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'DM Sans, sans-serif' },
    card:   { background:'#0c1120', border:'1px solid rgba(99,179,237,0.15)', borderRadius:12, padding:'40px 36px', width:360 },
    logo:   { fontFamily:'Bebas Neue, sans-serif', fontSize:28, letterSpacing:4, color:'#63b3ed', textAlign:'center', marginBottom:4 },
    sub:    { fontFamily:'DM Mono, monospace', fontSize:10, color:'#718096', textAlign:'center', letterSpacing:2, marginBottom:32 },
    label:  { fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1.5, textTransform:'uppercase', display:'block', marginBottom:5 },
    input:  { width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(99,179,237,0.15)', borderRadius:6, padding:'10px 12px', color:'#e2e8f0', fontSize:13, fontFamily:'DM Sans, sans-serif', outline:'none', marginBottom:16 },
    btn:    { width:'100%', padding:'11px', borderRadius:6, border:'none', background:'linear-gradient(135deg,#63b3ed,#4fd1c5)', color:'#050810', fontSize:12, fontFamily:'DM Mono, monospace', letterSpacing:1.5, cursor:'pointer', fontWeight:600 },
    err:    { background:'rgba(252,129,129,0.1)', border:'1px solid rgba(252,129,129,0.25)', borderRadius:6, padding:'8px 12px', color:'#fc8181', fontSize:11, marginBottom:16, textAlign:'center' },
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>MBIE</div>
        <div style={s.sub}>BEHAVIORAL INTELLIGENCE ENGINE</div>
        {error && <div style={s.err}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <label style={s.label}>Email</label>
          <input style={s.input} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="interviewer@company.com" required />
          <label style={s.label}>Password</label>
          <input style={s.input} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" required />
          <button style={s.btn} type="submit" disabled={loading}>{loading ? 'AUTHENTICATING…' : 'LOGIN'}</button>
        </form>
      </div>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap'); *{box-sizing:border-box;margin:0;padding:0}`}</style>
    </div>
  );
}

// DashboardPage.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuid } from 'uuid';

export function DashboardPage() {
  const navigate = useNavigate();
  const stats = [
    { label:'SESSIONS TODAY',    value:'12', color:'#63b3ed' },
    { label:'CANDIDATES ACTIVE', value:'4',  color:'#4fd1c5' },
    { label:'STRONG HIRES',      value:'3',  color:'#68d391' },
    { label:'AVG COMPOSITE',     value:'74', color:'#f6ad55' },
  ];
  const recent = [
    { name:'Arjun Krishnamurthy', role:'Senior PM',        score:82, verdict:'strong_hire', id:'sess-7731' },
    { name:'Priya Venkataraman',  role:'ML Engineer',      score:71, verdict:'hire',        id:'sess-7728' },
    { name:'Rahul Dasgupta',      role:'Backend Engineer', score:58, verdict:'hold',        id:'sess-7724' },
  ];
  const vColor = { strong_hire:'#68d391', hire:'#4fd1c5', hold:'#f6ad55', no_hire:'#fc8181' };

  return (
    <div style={{ padding:24, fontFamily:'DM Sans, sans-serif', color:'#e2e8f0', minHeight:'100vh' }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:28, letterSpacing:3, color:'#63b3ed' }}>DASHBOARD</div>
        <div style={{ fontFamily:'DM Mono, monospace', fontSize:10, color:'#718096', letterSpacing:1 }}>MULTIMODAL BEHAVIORAL INTELLIGENCE ENGINE</div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:28 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:8, padding:'16px 18px' }}>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1.5, marginBottom:6 }}>{s.label}</div>
            <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:36, color:s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* New session */}
      <div style={{ display:'flex', gap:12, marginBottom:28, alignItems:'center' }}>
        <button onClick={() => navigate(`/session/${uuid()}`)} style={{ padding:'10px 20px', borderRadius:6, border:'1px solid rgba(99,179,237,0.3)', background:'rgba(99,179,237,0.1)', color:'#63b3ed', fontSize:11, fontFamily:'DM Mono, monospace', letterSpacing:1.5, cursor:'pointer' }}>
          + NEW SESSION
        </button>
        <button onClick={() => navigate('/candidates')} style={{ padding:'10px 20px', borderRadius:6, border:'1px solid rgba(79,209,197,0.3)', background:'rgba(79,209,197,0.08)', color:'#4fd1c5', fontSize:11, fontFamily:'DM Mono, monospace', letterSpacing:1.5, cursor:'pointer' }}>
          MANAGE CANDIDATES
        </button>
      </div>

      {/* Recent sessions */}
      <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:10, overflow:'hidden' }}>
        <div style={{ padding:'12px 18px', borderBottom:'1px solid rgba(99,179,237,0.08)', fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:2 }}>RECENT SESSIONS</div>
        {recent.map(r => (
          <div key={r.id} style={{ display:'flex', alignItems:'center', padding:'14px 18px', borderBottom:'1px solid rgba(99,179,237,0.06)', cursor:'pointer' }} onClick={() => navigate(`/report/${r.id}`)}>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#63b3ed30,#4fd1c530)', border:'1px solid rgba(99,179,237,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue, sans-serif', fontSize:13, color:'#63b3ed', marginRight:12, flexShrink:0 }}>
              {r.name.split(' ').map(n=>n[0]).join('')}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:600 }}>{r.name}</div>
              <div style={{ fontSize:10, color:'#718096' }}>{r.role}</div>
            </div>
            <div style={{ textAlign:'right' }}>
              <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:22, color: vColor[r.verdict] }}>{r.score}</div>
              <div style={{ fontFamily:'DM Mono, monospace', fontSize:8, color: vColor[r.verdict], letterSpacing:1 }}>{r.verdict.replace('_',' ').toUpperCase()}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// CandidatesPage.jsx
export function CandidatesPage() {
  const candidates = [
    { name:'Arjun Krishnamurthy', role:'Senior PM',        yoe:7, status:'shortlisted', score:82 },
    { name:'Priya Venkataraman',  role:'ML Engineer',      yoe:5, status:'interviewing', score:71 },
    { name:'Rahul Dasgupta',      role:'Backend Engineer', yoe:4, status:'shortlisted',  score:58 },
    { name:'Sneha Iyer',          role:'Data Scientist',   yoe:3, status:'applied',      score:null },
  ];
  const statusColor = { shortlisted:'#63b3ed', interviewing:'#68d391', applied:'#718096', hired:'#4fd1c5', rejected:'#fc8181' };

  return (
    <div style={{ padding:24, fontFamily:'DM Sans, sans-serif', color:'#e2e8f0' }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:28, letterSpacing:3, color:'#4fd1c5' }}>CANDIDATES</div>
        <div style={{ fontFamily:'DM Mono, monospace', fontSize:10, color:'#718096', letterSpacing:1 }}>CANDIDATE PIPELINE MANAGEMENT</div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {candidates.map(c => (
          <div key={c.name} style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:8, padding:'14px 18px', display:'flex', alignItems:'center', gap:14 }}>
            <div style={{ width:40, height:40, borderRadius:'50%', background:'linear-gradient(135deg,#63b3ed25,#4fd1c525)', border:'1px solid rgba(99,179,237,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue, sans-serif', fontSize:14, color:'#63b3ed', flexShrink:0 }}>
              {c.name.split(' ').map(n=>n[0]).join('')}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:600 }}>{c.name}</div>
              <div style={{ fontSize:10, color:'#718096' }}>{c.role} · {c.yoe} YOE</div>
            </div>
            <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, padding:'3px 9px', borderRadius:12, background:`${statusColor[c.status]}18`, border:`1px solid ${statusColor[c.status]}30`, color:statusColor[c.status], letterSpacing:0.5 }}>
              {c.status.toUpperCase()}
            </span>
            {c.score && <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:24, color:'#63b3ed', width:36, textAlign:'right' }}>{c.score}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ReportPage.jsx
export function ReportPage() {
  const navigate = useNavigate();
  return (
    <div style={{ padding:24, fontFamily:'DM Sans, sans-serif', color:'#e2e8f0', maxWidth:800 }}>
      <button onClick={() => navigate(-1)} style={{ background:'none', border:'1px solid rgba(99,179,237,0.2)', color:'#63b3ed', padding:'5px 12px', borderRadius:4, cursor:'pointer', fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:1, marginBottom:20 }}>← BACK</button>
      <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:28, letterSpacing:3, color:'#68d391', marginBottom:4 }}>SESSION REPORT</div>
      <div style={{ fontFamily:'DM Mono, monospace', fontSize:10, color:'#718096', letterSpacing:1, marginBottom:24 }}>ARJUN KRISHNAMURTHY · ROUND 1 BEHAVIORAL</div>
      <div style={{ background:'#0c1120', border:'1px solid rgba(104,211,145,0.2)', borderRadius:10, padding:24, textAlign:'center' }}>
        <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:72, color:'#68d391', lineHeight:1 }}>82</div>
        <div style={{ fontFamily:'DM Mono, monospace', fontSize:14, color:'#68d391', letterSpacing:3, marginTop:4 }}>STRONG HIRE</div>
        <div style={{ fontSize:12, color:'#718096', marginTop:8 }}>Top 12% of PM candidates in 5–8 YOE cohort (n=847)</div>
      </div>
      <div style={{ marginTop:20, display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
        {[['Communication','82','#63b3ed'],['Leadership','76','#4fd1c5'],['Analytical','88','#f6ad55'],['Adaptability','71','#b794f4'],['Tech Depth','79','#f687b3'],['Empathy','85','#68d391']].map(([l,v,c])=>(
          <div key={l} style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:8, padding:'14px 16px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1 }}>{l.toUpperCase()}</span>
            <span style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:24, color:c }}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default LoginPage;
