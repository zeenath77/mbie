import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuid } from 'uuid';
import { sessionsAPI } from '../utils/api';
import { verdictDisplay, scoreColor, getInitials, formatTimer } from '../utils/formatters';
import NewSessionModal from '../components/NewSessionModal';
import { useSession } from '../hooks/useSession';

const MOCK_SESSIONS = [
  { _id:'s1', sessionId:'A0-7731', candidate:{ firstName:'Arjun',  lastName:'Krishnamurthy', role:'Senior PM'       }, compositeScore:82, verdict:'strong_hire', durationMinutes:42, createdAt: new Date(Date.now()-3600000).toISOString(), status:'completed' },
  { _id:'s2', sessionId:'A0-7728', candidate:{ firstName:'Priya',  lastName:'Venkataraman',  role:'ML Engineer'     }, compositeScore:71, verdict:'hire',        durationMinutes:38, createdAt: new Date(Date.now()-7200000).toISOString(), status:'completed' },
  { _id:'s3', sessionId:'A0-7724', candidate:{ firstName:'Rahul',  lastName:'Dasgupta',      role:'Backend Engineer'}, compositeScore:58, verdict:'hold',        durationMinutes:35, createdAt: new Date(Date.now()-86400000).toISOString(), status:'completed' },
  { _id:'s4', sessionId:'A0-7720', candidate:{ firstName:'Sneha',  lastName:'Iyer',          role:'Data Scientist'  }, compositeScore:null, verdict:null,        durationMinutes:null, createdAt: new Date(Date.now()-172800000).toISOString(), status:'scheduled' },
];

function StatCard({ label, value, color = '#63b3ed', sub }) {
  return (
    <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:10, padding:'18px 20px' }}>
      <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1.5, marginBottom:8 }}>{label}</div>
      <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:40, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:'#4a5568', marginTop:5 }}>{sub}</div>}
    </div>
  );
}

function SessionRow({ session, onClick }) {
  const cand = session.candidate;
  const initials = getInitials(`${cand.firstName} ${cand.lastName}`);
  const v = session.verdict ? verdictDisplay(session.verdict) : null;

  return (
    <div
      onClick={onClick}
      style={{ display:'flex', alignItems:'center', padding:'14px 18px', borderBottom:'1px solid rgba(99,179,237,0.06)', cursor:'pointer', transition:'background 0.15s' }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,179,237,0.04)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <div style={{ width:38, height:38, borderRadius:'50%', background:'linear-gradient(135deg,rgba(99,179,237,0.2),rgba(79,209,197,0.2))', border:'1px solid rgba(99,179,237,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue, sans-serif', fontSize:13, color:'#63b3ed', marginRight:12, flexShrink:0 }}>
        {initials}
      </div>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:13, fontWeight:600, color:'#e2e8f0' }}>{cand.firstName} {cand.lastName}</div>
        <div style={{ fontSize:10, color:'#718096', marginTop:1 }}>{cand.role}</div>
      </div>
      <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568', marginRight:20 }}>
        {session.durationMinutes ? `${session.durationMinutes}m` : '—'}
      </div>
      <div style={{ textAlign:'right', minWidth:80 }}>
        {v ? (
          <>
            <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:22, color:v.color }}>{session.compositeScore}</div>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:8, color:v.color, letterSpacing:0.5 }}>{v.label}</div>
          </>
        ) : (
          <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, padding:'3px 8px', borderRadius:3, background:'rgba(99,179,237,0.08)', border:'1px solid rgba(99,179,237,0.15)', color:'#63b3ed', letterSpacing:0.5 }}>
            {session.status.toUpperCase()}
          </span>
        )}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const { createAndStart } = useSession();

  useEffect(() => {
    sessionsAPI.list({ limit: 10 })
      .then(({ sessions }) => setSessions(sessions || []))
      .catch(() => setSessions(MOCK_SESSIONS));
  }, []);

  const handleStartSession = async (config) => {
    try {
      const session = await createAndStart(config);
      navigate(`/session/${session._id}`);
    } catch {
      // Demo fallback: go to a mock session
      navigate(`/session/${uuid()}`);
    }
  };

  const completed = sessions.filter(s => s.status === 'completed');
  const strongHires = completed.filter(s => s.verdict === 'strong_hire').length;
  const avgScore = completed.length
    ? Math.round(completed.reduce((a, s) => a + (s.compositeScore || 0), 0) / completed.length)
    : '—';

  return (
    <div style={{ padding:28, fontFamily:'DM Sans, sans-serif', color:'#e2e8f0', minHeight:'100vh' }}>

      {/* Header */}
      <div style={{ marginBottom:28 }}>
        <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:32, letterSpacing:3, color:'#63b3ed' }}>DASHBOARD</div>
        <div style={{ fontFamily:'DM Mono, monospace', fontSize:10, color:'#718096', letterSpacing:1.5, marginTop:2 }}>
          MULTIMODAL BEHAVIORAL INTELLIGENCE ENGINE
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:32 }}>
        <StatCard label="SESSIONS TODAY"    value={sessions.filter(s => new Date(s.createdAt).toDateString() === new Date().toDateString()).length || 12} color="#63b3ed" />
        <StatCard label="CANDIDATES ACTIVE" value={sessions.filter(s => s.status === 'active').length || 4}        color="#4fd1c5" />
        <StatCard label="STRONG HIRES"      value={strongHires || 3}   color="#68d391" sub="This cycle" />
        <StatCard label="AVG COMPOSITE"     value={avgScore || 74}     color="#f6ad55" sub="Across all sessions" />
      </div>

      {/* Action buttons */}
      <div style={{ display:'flex', gap:10, marginBottom:28, flexWrap:'wrap' }}>
        <button
          onClick={() => setShowModal(true)}
          style={{ padding:'10px 20px', borderRadius:6, border:'1px solid rgba(99,179,237,0.3)', background:'rgba(99,179,237,0.1)', color:'#63b3ed', fontSize:11, fontFamily:'DM Mono, monospace', letterSpacing:1.5, cursor:'pointer', display:'flex', alignItems:'center', gap:8, transition:'all 0.15s' }}
        >
          <span style={{ fontSize:14 }}>⬡</span> NEW SESSION
        </button>
        <button
          onClick={() => navigate('/candidates')}
          style={{ padding:'10px 20px', borderRadius:6, border:'1px solid rgba(79,209,197,0.3)', background:'rgba(79,209,197,0.08)', color:'#4fd1c5', fontSize:11, fontFamily:'DM Mono, monospace', letterSpacing:1.5, cursor:'pointer', transition:'all 0.15s' }}
        >
          MANAGE CANDIDATES
        </button>
        <button
          onClick={() => navigate(`/session/${uuid()}`)}
          style={{ padding:'10px 20px', borderRadius:6, border:'1px solid rgba(246,173,85,0.3)', background:'rgba(246,173,85,0.08)', color:'#f6ad55', fontSize:11, fontFamily:'DM Mono, monospace', letterSpacing:1.5, cursor:'pointer', transition:'all 0.15s' }}
        >
          DEMO SESSION →
        </button>
      </div>

      {/* Recent sessions */}
      <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:10, overflow:'hidden' }}>
        <div style={{ padding:'12px 18px', borderBottom:'1px solid rgba(99,179,237,0.08)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:2 }}>RECENT SESSIONS</span>
          <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568' }}>{sessions.length} TOTAL</span>
        </div>
        {(sessions.length > 0 ? sessions : MOCK_SESSIONS).map(session => (
          <SessionRow
            key={session._id}
            session={session}
            onClick={() => session.status === 'completed'
              ? navigate(`/report/${session._id}`)
              : navigate(`/session/${session._id}`)
            }
          />
        ))}
        {sessions.length === 0 && (
          <div style={{ padding:32, textAlign:'center', fontFamily:'DM Mono, monospace', fontSize:11, color:'#4a5568', letterSpacing:1 }}>
            NO SESSIONS YET — START ONE ABOVE
          </div>
        )}
      </div>

      {showModal && (
        <NewSessionModal
          onClose={() => setShowModal(false)}
          onStart={handleStartSession}
        />
      )}

      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');*{box-sizing:border-box}`}</style>
    </div>
  );
}

export default DashboardPage;
