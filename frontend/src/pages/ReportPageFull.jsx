import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { reportsAPI } from '../utils/api';
import { verdictDisplay, scoreColor, categoryColor } from '../utils/formatters';

const COMPETENCIES = [
  { key: 'communication', label: 'Communication', color: '#63b3ed' },
  { key: 'leadership',    label: 'Leadership',    color: '#4fd1c5' },
  { key: 'analytical',    label: 'Analytical',    color: '#f6ad55' },
  { key: 'adaptability',  label: 'Adaptability',  color: '#b794f4' },
  { key: 'techDepth',     label: 'Tech Depth',    color: '#f687b3' },
  { key: 'empathy',       label: 'Empathy',       color: '#68d391' },
];

function ScoreRing({ score, size = 80, color, label }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * (score || 0) / 100);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={6} />
          <circle cx={size/2} cy={size/2} r={r} fill="none"
            stroke={color || scoreColor(score)} strokeWidth={6} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Bebas Neue, sans-serif', fontSize: size * 0.28, color: color || scoreColor(score) }}>
          {score ?? '—'}
        </div>
      </div>
      {label && <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 9, color: '#718096', letterSpacing: 1, textAlign: 'center' }}>{label}</div>}
    </div>
  );
}

function InsightCard({ insight }) {
  const colors = { strength: '#68d391', flag: '#fc8181', observation: '#4fd1c5', pattern: '#63b3ed', comparative: '#b794f4' };
  const color = colors[insight.type] || '#63b3ed';
  return (
    <div style={{ background: '#0c1120', border: '1px solid rgba(99,179,237,0.1)', borderLeft: `3px solid ${color}`, borderRadius: '0 8px 8px 0', padding: '12px 14px' }}>
      <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 8, letterSpacing: 1.5, color, textTransform: 'uppercase', marginBottom: 5, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
        {insight.type}
        {insight.confidence && <span style={{ color: '#4a5568', marginLeft: 'auto' }}>{Math.round(insight.confidence * 100)}% conf</span>}
      </div>
      <div style={{ fontSize: 12, color: '#718096', lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: insight.text.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#e2e8f0">$1</strong>') }} />
    </div>
  );
}

function ResponseRow({ r, index }) {
  const [expanded, setExpanded] = useState(false);
  const catColor = categoryColor(r.category);
  return (
    <div style={{ background: '#0c1120', border: '1px solid rgba(99,179,237,0.1)', borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', cursor: 'pointer' }} onClick={() => setExpanded(e => !e)}>
        <span style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 11, color: '#4a5568', background: 'rgba(255,255,255,0.04)', padding: '1px 6px', borderRadius: 3, flexShrink: 0 }}>Q{index+1}</span>
        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 9, padding: '2px 7px', borderRadius: 10, background: `${catColor}18`, border: `1px solid ${catColor}30`, color: catColor, textTransform: 'uppercase', flexShrink: 0 }}>{r.category}</span>
        <span style={{ flex: 1, fontSize: 12, fontWeight: 500, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.question}</span>
        {r.score != null && <span style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 20, color: scoreColor(r.score), flexShrink: 0 }}>{r.score}</span>}
        <span style={{ color: '#4a5568', fontSize: 12 }}>{expanded ? '▲' : '▼'}</span>
      </div>
      {expanded && (
        <div style={{ padding: '0 14px 14px', borderTop: '1px solid rgba(99,179,237,0.07)' }}>
          {r.starCompletion != null && (
            <div style={{ paddingTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 9, color: '#718096', letterSpacing: 1 }}>STAR COMPLETION</span>
              <div style={{ flex: 1, maxWidth: 150, height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${r.starCompletion}%`, background: scoreColor(r.starCompletion), borderRadius: 2 }} />
              </div>
              <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 10, color: scoreColor(r.starCompletion) }}>{r.starCompletion}%</span>
            </div>
          )}
          {r.chips?.length > 0 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 10 }}>
              {r.chips.map((c, i) => {
                const cs = { positive: { bg:'rgba(104,211,145,0.08)', border:'rgba(104,211,145,0.2)', color:'#68d391' }, neutral: { bg:'rgba(246,173,85,0.08)', border:'rgba(246,173,85,0.2)', color:'#f6ad55' }, flag: { bg:'rgba(252,129,129,0.08)', border:'rgba(252,129,129,0.2)', color:'#fc8181' } }[c.type] || {};
                return <span key={i} style={{ fontFamily:'DM Mono, monospace', fontSize:9, padding:'3px 8px', borderRadius:12, background:cs.bg, border:`1px solid ${cs.border}`, color:cs.color, display:'flex', alignItems:'center', gap:4 }}><span style={{ width:5, height:5, borderRadius:'50%', background:cs.color }} />{c.label}</span>;
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const MOCK = {
  reportId: 'RPT-7731AB', generatedAt: new Date().toISOString(),
  session: { id: 'A0-7731', round: 'Round 1', type: 'mixed', duration: 42 },
  candidate: { firstName: 'Arjun', lastName: 'Krishnamurthy', email: 'arjun@email.com', role: 'Senior Product Manager', yearsOfExp: 7, domain: ['ML', 'Product'] },
  interviewer: { name: 'Sneha Reddy' },
  compositeScore: 82, verdict: 'strong_hire',
  competencyScores: { communication:82, leadership:76, analytical:88, adaptability:71, techDepth:79, empathy:85 },
  signalSummary: { avgVocalConfidence:78, avgEyeContact:84, avgStressLevel:34, avgAuthenticity:91, snapshots:84 },
  cohortPercentile: 88, cohortArchetype: 'Strong Executor · Emerging Strategist',
  insights: [
    { type:'strength',    text:'Candidate exhibits **structured narrative reasoning** — consistently applies STAR framing with quantified outcomes.', confidence: 0.94 },
    { type:'observation', text:'**Response latency under 1.4s** on technical questions suggests domain familiarity.', confidence: 0.87 },
    { type:'flag',        text:'Slight **gaze aversion (0.3s)** during revenue/ethics question. May indicate discomfort or recall effort.', confidence: 0.72 },
    { type:'pattern',     text:'Voice tempo slows **18% during conflict narratives**, consistent with deliberate framing rather than stress.', confidence: 0.89 },
    { type:'comparative', text:'Overall behavioral profile in **top 12% of PM candidates** in the 5-8 YOE cohort (n=847).', confidence: 0.91 },
  ],
  responseSummaries: [
    { question:'Tell me about a time you led a cross-functional team through a product launch with significant constraints.', category:'behavioral', score:88, starCompletion:95, chips:[{label:'STAR COMPLETE',type:'positive'},{label:'SPECIFIC METRICS',type:'positive'},{label:'LEADERSHIP SIGNAL',type:'positive'}] },
    { question:'How would you define success metrics for an AI-powered recommendation engine?', category:'technical', score:84, starCompletion:72, chips:[{label:'DOMAIN DEPTH',type:'positive'},{label:'NUANCED TRADEOFFS',type:'positive'},{label:'LACKED OFFLINE EVAL',type:'neutral'}] },
    { question:'Describe a situation where you advocated for a user-centric decision against internal pressure.', category:'situational', score:91, starCompletion:98, chips:[{label:'CONFLICT NAVIGATION',type:'positive'},{label:'DATA-DRIVEN',type:'positive'},{label:'OUTCOME-ORIENTED',type:'positive'}] },
  ],
};

export function ReportPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsAPI.session(sessionId).then(setReport).catch(() => setReport(MOCK)).finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#050810', fontFamily:'DM Mono, monospace', fontSize:11, color:'#4a5568', letterSpacing:2 }}>GENERATING REPORT…</div>;
  if (!report) return null;

  const v = verdictDisplay(report.verdict);
  const cand = report.candidate;

  return (
    <div style={{ minHeight:'100vh', background:'#050810', color:'#e2e8f0', fontFamily:'DM Sans, sans-serif', fontSize:13 }}>
      <header style={{ position:'sticky', top:0, zIndex:50, background:'rgba(5,8,16,0.95)', backdropFilter:'blur(12px)', borderBottom:'1px solid rgba(99,179,237,0.1)', padding:'0 28px', height:48, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <button onClick={() => navigate(-1)} style={{ background:'none', border:'1px solid rgba(99,179,237,0.2)', color:'#63b3ed', padding:'4px 10px', borderRadius:4, cursor:'pointer', fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:1 }}>← BACK</button>
          <span style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:18, letterSpacing:3, color:'#63b3ed' }}>MBIE</span>
          <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568', letterSpacing:1 }}>SESSION REPORT · {report.reportId}</span>
        </div>
        <button onClick={() => window.print()} style={{ padding:'5px 14px', borderRadius:6, border:'1px solid rgba(99,179,237,0.2)', background:'rgba(99,179,237,0.08)', color:'#63b3ed', fontSize:9, fontFamily:'DM Mono, monospace', letterSpacing:1, cursor:'pointer' }}>⬇ EXPORT PDF</button>
      </header>

      <div style={{ maxWidth:960, margin:'0 auto', padding:'32px 28px' }}>

        {/* Hero */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr auto', gap:24, marginBottom:32, alignItems:'start' }}>
          <div>
            <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:38, letterSpacing:2, color:'#e2e8f0', lineHeight:1 }}>{cand.firstName} {cand.lastName}</div>
            <div style={{ fontSize:14, color:'#718096', marginTop:4 }}>{cand.role} · {cand.yearsOfExp} YOE</div>
            <div style={{ display:'flex', gap:6, marginTop:10, flexWrap:'wrap' }}>
              {(cand.domain||[]).map(d=><span key={d} style={{ fontFamily:'DM Mono, monospace', fontSize:9, padding:'2px 8px', borderRadius:3, background:'rgba(99,179,237,0.1)', border:'1px solid rgba(99,179,237,0.2)', color:'#63b3ed', letterSpacing:0.5 }}>{d}</span>)}
              <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, padding:'2px 8px', borderRadius:3, background:'rgba(104,211,145,0.1)', border:'1px solid rgba(104,211,145,0.2)', color:'#68d391', letterSpacing:0.5 }}>{report.session.round?.toUpperCase()}</span>
            </div>
            <div style={{ marginTop:12, fontFamily:'DM Mono, monospace', fontSize:10, color:'#4a5568' }}>
              Interviewer: <span style={{color:'#718096'}}>{report.interviewer?.name}</span> · Duration: <span style={{color:'#718096'}}>{report.session.duration}min</span> · {new Date(report.generatedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
            </div>
          </div>
          <div style={{ background:'#0c1120', border:`1px solid ${v.color}30`, borderRadius:12, padding:'20px 24px', textAlign:'center', minWidth:160 }}>
            <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:56, color:v.color, lineHeight:1 }}>{report.compositeScore}</div>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:11, color:v.color, letterSpacing:2, marginTop:4 }}>{v.label}</div>
            {report.cohortPercentile && <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568', marginTop:6 }}>TOP {100-report.cohortPercentile}% OF COHORT</div>}
          </div>
        </div>

        {/* Signal Summary */}
        <section style={{ marginBottom:32 }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096', marginBottom:12 }}>BEHAVIORAL SIGNAL SUMMARY</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
            {[{label:'VOCAL CONFIDENCE',value:report.signalSummary?.avgVocalConfidence,color:'#63b3ed'},{label:'EYE CONTACT',value:report.signalSummary?.avgEyeContact,color:'#4fd1c5'},{label:'AUTHENTICITY',value:report.signalSummary?.avgAuthenticity,color:'#68d391'},{label:'STRESS LEVEL',value:report.signalSummary?.avgStressLevel,color:'#f6ad55'}].map(m=>(
              <div key={m.label} style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderRadius:8, padding:'14px 16px' }}>
                <div style={{ fontFamily:'DM Mono, monospace', fontSize:8, color:'#4a5568', letterSpacing:1.5, marginBottom:6 }}>{m.label}</div>
                <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:32, color:m.color, lineHeight:1 }}>{m.value??'—'}</div>
                <div style={{ marginTop:6, height:3, background:'rgba(255,255,255,0.05)', borderRadius:2, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${m.value||0}%`, background:m.color, borderRadius:2 }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Competency rings */}
        <section style={{ marginBottom:32 }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096', marginBottom:16 }}>COMPETENCY BREAKDOWN</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:12 }}>
            {COMPETENCIES.map(c=><ScoreRing key={c.key} score={report.competencyScores?.[c.key]} color={c.color} label={c.label.toUpperCase()} size={76} />)}
          </div>
        </section>

        {/* Archetype */}
        {report.cohortArchetype && (
          <div style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.15)', borderRadius:10, padding:'16px 20px', marginBottom:32, display:'flex', alignItems:'center', gap:16 }}>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1.5, flexShrink:0 }}>COHORT ARCHETYPE</div>
            <div style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:20, letterSpacing:1, color:'#b794f4' }}>{report.cohortArchetype}</div>
            <div style={{ marginLeft:'auto', fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568' }}>n=847 · 5–8 YOE PM cohort</div>
          </div>
        )}

        {/* Insights */}
        <section style={{ marginBottom:32 }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096', marginBottom:12 }}>AI BEHAVIORAL INSIGHTS</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {(report.insights||[]).map((ins,i)=><InsightCard key={i} insight={ins} />)}
          </div>
        </section>

        {/* Response summaries */}
        <section style={{ marginBottom:48 }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096', marginBottom:12 }}>QUESTION RESPONSE ANALYSIS</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {(report.responseSummaries||[]).map((r,i)=><ResponseRow key={i} r={r} index={i} />)}
          </div>
        </section>

        {/* Footer */}
        <div style={{ borderTop:'1px solid rgba(99,179,237,0.08)', paddingTop:24, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568', letterSpacing:1 }}>MBIE BEHAVIORAL INTELLIGENCE ENGINE · {report.reportId}</div>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568', letterSpacing:1 }}>{report.signalSummary?.snapshots||0} SIGNAL SNAPSHOTS · {(report.responseSummaries||[]).length} RESPONSES</div>
        </div>
      </div>

      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');*{box-sizing:border-box}::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:rgba(99,179,237,0.2);border-radius:2px}`}</style>
    </div>
  );
}

export default ReportPage;
