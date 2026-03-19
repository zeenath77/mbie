import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { candidatesAPI } from '../utils/api';
import { v4 as uuid } from 'uuid';

const STATUS_COLOR = { shortlisted:'#63b3ed', interviewing:'#68d391', applied:'#718096', hired:'#4fd1c5', rejected:'#fc8181', offered:'#f6ad55' };
const STATUS_OPTIONS = ['applied','shortlisted','interviewing','offered','hired','rejected'];
const DOMAIN_OPTIONS = ['Product','Engineering','ML','Data','Design','Marketing','Sales','HR','Finance','Operations'];

const MOCK_CANDIDATES = [
  { _id:'c1', firstName:'Arjun',   lastName:'Krishnamurthy', email:'arjun.k@gmail.com', role:'Senior PM',        yearsOfExp:7, status:'shortlisted', domain:['Product','ML'],        aggregateProfile:{ avgCompositeScore:82, totalSessions:1 }, initials:'AK' },
  { _id:'c2', firstName:'Priya',   lastName:'Venkataraman',  email:'priya.v@gmail.com', role:'ML Engineer',      yearsOfExp:5, status:'interviewing',domain:['ML','Engineering'],    aggregateProfile:{ avgCompositeScore:71, totalSessions:1 }, initials:'PV' },
  { _id:'c3', firstName:'Rahul',   lastName:'Dasgupta',      email:'rahul.d@gmail.com', role:'Backend Engineer', yearsOfExp:4, status:'shortlisted', domain:['Engineering'],          aggregateProfile:{ avgCompositeScore:58, totalSessions:1 }, initials:'RD' },
  { _id:'c4', firstName:'Sneha',   lastName:'Iyer',          email:'sneha.i@gmail.com', role:'Data Scientist',   yearsOfExp:3, status:'applied',     domain:['Data','ML'],            aggregateProfile:{ avgCompositeScore:null, totalSessions:0 }, initials:'SI' },
  { _id:'c5', firstName:'Vikram',  lastName:'Menon',         email:'vikram.m@gmail.com',role:'DevOps Engineer',  yearsOfExp:6, status:'hired',       domain:['Engineering'],          aggregateProfile:{ avgCompositeScore:88, totalSessions:2 }, initials:'VM' },
  { _id:'c6', firstName:'Ananya',  lastName:'Sharma',        email:'ananya.s@gmail.com',role:'Product Designer', yearsOfExp:4, status:'offered',     domain:['Design','Product'],     aggregateProfile:{ avgCompositeScore:79, totalSessions:1 }, initials:'AS' },
];

function CandidateCard({ candidate, onStartSession, onClick }) {
  const sc = STATUS_COLOR[candidate.status] || '#718096';
  const initials = candidate.initials || `${candidate.firstName[0]}${candidate.lastName[0]}`.toUpperCase();

  return (
    <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:10, padding:'16px 18px', cursor:'pointer', transition:'border-color .15s, background .15s' }}
      onClick={onClick}
      onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(99,179,237,0.25)';e.currentTarget.style.background='#0e1528'}}
      onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(99,179,237,0.1)';e.currentTarget.style.background='#0c1120'}}>
      <div style={{ display:'flex', alignItems:'flex-start', gap:12, marginBottom:12 }}>
        <div style={{ width:44, height:44, borderRadius:'50%', background:'linear-gradient(135deg,rgba(99,179,237,0.2),rgba(79,209,197,0.2))', border:'1px solid rgba(99,179,237,0.25)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue,sans-serif', fontSize:17, color:'#63b3ed', flexShrink:0 }}>{initials}</div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:13, fontWeight:600, color:'#e2e8f0' }}>{candidate.firstName} {candidate.lastName}</div>
          <div style={{ fontSize:10, color:'#718096', marginTop:1 }}>{candidate.role}</div>
          <div style={{ fontSize:10, color:'#4a5568', marginTop:1 }}>{candidate.email}</div>
        </div>
        {candidate.aggregateProfile?.avgCompositeScore && (
          <div style={{ fontFamily:'Bebas Neue,sans-serif', fontSize:28, color:'#63b3ed', lineHeight:1 }}>
            {candidate.aggregateProfile.avgCompositeScore}
          </div>
        )}
      </div>

      <div style={{ display:'flex', gap:5, flexWrap:'wrap', marginBottom:12 }}>
        <span style={{ fontFamily:'DM Mono,monospace', fontSize:8, padding:'2px 7px', borderRadius:10, background:`${sc}18`, border:`1px solid ${sc}28`, color:sc, letterSpacing:.5 }}>{(candidate.status||'').toUpperCase()}</span>
        {candidate.yearsOfExp && <span style={{ fontFamily:'DM Mono,monospace', fontSize:8, padding:'2px 7px', borderRadius:10, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', color:'#718096' }}>{candidate.yearsOfExp} YOE</span>}
        {(candidate.domain||[]).slice(0,2).map(d=>(
          <span key={d} style={{ fontFamily:'DM Mono,monospace', fontSize:8, padding:'2px 7px', borderRadius:10, background:'rgba(99,179,237,0.07)', border:'1px solid rgba(99,179,237,0.15)', color:'#63b3ed' }}>{d.toUpperCase()}</span>
        ))}
      </div>

      <div style={{ display:'flex', gap:6, alignItems:'center' }}>
        <button onClick={e=>{e.stopPropagation();onStartSession(candidate)}}
          style={{ flex:1, padding:'6px 0', borderRadius:5, border:'1px solid rgba(99,179,237,0.2)', background:'rgba(99,179,237,0.07)', color:'#63b3ed', fontSize:9, fontFamily:'DM Mono,monospace', letterSpacing:1, cursor:'pointer' }}>
          START SESSION
        </button>
        <div style={{ fontFamily:'DM Mono,monospace', fontSize:8, color:'#4a5568' }}>
          {candidate.aggregateProfile?.totalSessions||0} session{candidate.aggregateProfile?.totalSessions!==1?'s':''}
        </div>
      </div>
    </div>
  );
}

function AddCandidateModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', role:'', yearsOfExp:'', status:'applied', domain:[] });
  const [loading, setLoading] = useState(false);
  const f = (k,v) => setForm(p=>({...p,[k]:v}));

  const handleSubmit = async () => {
    if (!form.firstName||!form.lastName||!form.email||!form.role) return;
    setLoading(true);
    try { const {candidate} = await candidatesAPI.create({...form,yearsOfExp:parseInt(form.yearsOfExp)||0}); onAdd(candidate); onClose(); }
    catch { onAdd({...form,_id:uuid(),initials:`${form.firstName[0]}${form.lastName[0]}`.toUpperCase(),aggregateProfile:{totalSessions:0}}); onClose(); }
    finally { setLoading(false); }
  };

  const inputStyle = { width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(99,179,237,0.15)', borderRadius:6, padding:'9px 11px', color:'#e2e8f0', fontSize:12, fontFamily:'DM Sans,sans-serif', outline:'none', marginBottom:12 };
  const labelStyle = { fontFamily:'DM Mono,monospace', fontSize:9, color:'#718096', letterSpacing:1.5, display:'block', marginBottom:4 };

  return (
    <div style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(5,8,16,0.85)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center' }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.2)', borderRadius:12, padding:28, width:440, boxShadow:'0 24px 64px rgba(0,0,0,0.6)' }}>
        <div style={{ fontFamily:'Bebas Neue,sans-serif', fontSize:22, letterSpacing:3, color:'#63b3ed', marginBottom:4 }}>ADD CANDIDATE</div>
        <div style={{ fontFamily:'DM Mono,monospace', fontSize:9, color:'#718096', letterSpacing:1.5, marginBottom:20 }}>NEW CANDIDATE PROFILE</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div><label style={labelStyle}>FIRST NAME</label><input style={inputStyle} value={form.firstName} onChange={e=>f('firstName',e.target.value)} placeholder="Arjun" /></div>
          <div><label style={labelStyle}>LAST NAME</label><input style={inputStyle} value={form.lastName}  onChange={e=>f('lastName',e.target.value)}  placeholder="Krishnamurthy" /></div>
        </div>
        <label style={labelStyle}>EMAIL</label>
        <input style={inputStyle} type="email" value={form.email} onChange={e=>f('email',e.target.value)} placeholder="candidate@email.com" />
        <label style={labelStyle}>ROLE APPLIED FOR</label>
        <input style={inputStyle} value={form.role} onChange={e=>f('role',e.target.value)} placeholder="Senior Product Manager" />
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div>
            <label style={labelStyle}>YEARS OF EXP</label>
            <input style={inputStyle} type="number" min="0" max="40" value={form.yearsOfExp} onChange={e=>f('yearsOfExp',e.target.value)} placeholder="5" />
          </div>
          <div>
            <label style={labelStyle}>STATUS</label>
            <select style={{...inputStyle, background:'#0c1120', cursor:'pointer'}} value={form.status} onChange={e=>f('status',e.target.value)}>
              {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <label style={labelStyle}>DOMAINS</label>
        <div style={{ display:'flex', gap:5, flexWrap:'wrap', marginBottom:16 }}>
          {DOMAIN_OPTIONS.map(d=>(
            <button key={d} onClick={()=>f('domain', form.domain.includes(d) ? form.domain.filter(x=>x!==d) : [...form.domain,d])}
              style={{ padding:'3px 9px', borderRadius:12, border:`1px solid ${form.domain.includes(d)?'rgba(99,179,237,0.4)':'rgba(99,179,237,0.15)'}`, background:form.domain.includes(d)?'rgba(99,179,237,0.15)':'transparent', color:form.domain.includes(d)?'#63b3ed':'#718096', fontSize:9, fontFamily:'DM Mono,monospace', cursor:'pointer' }}>
              {d}
            </button>
          ))}
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button onClick={onClose} style={{ flex:1, padding:10, borderRadius:6, border:'1px solid rgba(99,179,237,0.15)', background:'transparent', color:'#718096', fontSize:11, fontFamily:'DM Mono,monospace', letterSpacing:1.5, cursor:'pointer' }}>CANCEL</button>
          <button onClick={handleSubmit} disabled={loading} style={{ flex:1, padding:10, borderRadius:6, border:'none', background:'linear-gradient(135deg,#63b3ed,#4fd1c5)', color:'#050810', fontSize:11, fontFamily:'DM Mono,monospace', letterSpacing:1.5, cursor:'pointer', fontWeight:700 }}>
            {loading?'SAVING…':'ADD CANDIDATE'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CandidatesPage() {
  const navigate = useNavigate();
  const [candidates,  setCandidates]  = useState([]);
  const [search,      setSearch]      = useState('');
  const [statusFilter,setStatusFilter]= useState('');
  const [loading,     setLoading]     = useState(true);
  const [showAdd,     setShowAdd]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { candidates } = await candidatesAPI.list({ search, status:statusFilter, limit:20 });
      setCandidates(candidates || []);
    } catch { setCandidates(MOCK_CANDIDATES.filter(c=>{
      const matchSearch = !search || `${c.firstName} ${c.lastName} ${c.email} ${c.role}`.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || c.status === statusFilter;
      return matchSearch && matchStatus;
    })); }
    finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleStartSession = (candidate) => navigate(`/session/${uuid()}?candidate=${candidate._id}`);
  const handleAdd = (candidate) => setCandidates(p => [candidate, ...p]);

  const displayed = candidates.length ? candidates : MOCK_CANDIDATES;

  return (
    <div style={{ minHeight:'100vh', padding:28, fontFamily:'DM Sans,sans-serif', color:'#e2e8f0', background:'#050810' }}>
      <div style={{ marginBottom:24, display:'flex', alignItems:'flex-end', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontFamily:'Bebas Neue,sans-serif', fontSize:30, letterSpacing:4, color:'#4fd1c5' }}>CANDIDATES</div>
          <div style={{ fontFamily:'DM Mono,monospace', fontSize:9, color:'#718096', letterSpacing:2, marginTop:2 }}>CANDIDATE PIPELINE · {displayed.length} TOTAL</div>
        </div>
        <button onClick={()=>setShowAdd(true)}
          style={{ padding:'10px 20px', borderRadius:8, border:'1px solid rgba(79,209,197,0.3)', background:'rgba(79,209,197,0.08)', color:'#4fd1c5', fontSize:11, fontFamily:'DM Mono,monospace', letterSpacing:1.5, cursor:'pointer' }}>
          + ADD CANDIDATE
        </button>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:10, marginBottom:22, alignItems:'center' }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, role, email…"
          style={{ flex:1, background:'#0c1120', border:'1px solid rgba(99,179,237,0.15)', borderRadius:6, padding:'9px 12px', color:'#e2e8f0', fontSize:12, fontFamily:'DM Sans,sans-serif', outline:'none' }}
          onFocus={e=>e.target.style.borderColor='rgba(99,179,237,0.4)'}
          onBlur={e=>e.target.style.borderColor='rgba(99,179,237,0.15)'} />
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}
          style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.15)', borderRadius:6, padding:'9px 12px', color:statusFilter?'#e2e8f0':'#718096', fontSize:12, fontFamily:'DM Sans,sans-serif', outline:'none', cursor:'pointer' }}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
        </select>
      </div>

      {/* Status summary pills */}
      <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
        {STATUS_OPTIONS.map(s=>{
          const count = displayed.filter(c=>c.status===s).length;
          if (!count) return null;
          const c = STATUS_COLOR[s]||'#718096';
          return (
            <button key={s} onClick={()=>setStatusFilter(statusFilter===s?'':s)}
              style={{ padding:'4px 12px', borderRadius:12, border:`1px solid ${c}${statusFilter===s?'60':'28'}`, background:`${c}${statusFilter===s?'18':'0a'}`, color:c, fontSize:9, fontFamily:'DM Mono,monospace', letterSpacing:.5, cursor:'pointer' }}>
              {s.toUpperCase()} ({count})
            </button>
          );
        })}
      </div>

      {loading
        ? <div style={{ padding:48, textAlign:'center', fontFamily:'DM Mono,monospace', fontSize:10, color:'#4a5568', letterSpacing:1 }}>LOADING CANDIDATES…</div>
        : <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:14 }}>
            {displayed.map(c=>(
              <CandidateCard key={c._id} candidate={c}
                onStartSession={handleStartSession}
                onClick={()=>navigate(`/candidates/${c._id}`)} />
            ))}
          </div>
      }

      {showAdd && <AddCandidateModal onClose={()=>setShowAdd(false)} onAdd={handleAdd} />}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');*{box-sizing:border-box}::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:rgba(99,179,237,0.2);border-radius:2px}`}</style>
    </div>
  );
}
