import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { sessionsAPI, analysisAPI } from '../utils/api';
import { useSessionStore, useAuthStore, useUIStore } from '../utils/store';
import { useSocket } from '../hooks/useSocket';
import { useMediaCapture } from '../hooks/useMediaCapture';
import SignalPanel from '../components/SignalPanel';
import ScorePanel  from '../components/ScorePanel';

const MOCK_QUESTIONS = [
  { id:'q1', category:'behavioral',  text:'Tell me about a time you led a cross-functional team through a product launch with significant constraints.' },
  { id:'q2', category:'technical',   text:'How would you define success metrics for an AI-powered recommendation engine, balancing precision vs recall for business outcomes?' },
  { id:'q3', category:'situational', text:'Describe a situation where you advocated for a user-centric decision against strong internal pressure to prioritize revenue.' },
  { id:'q4', category:'behavioral',  text:'Tell me about your approach to managing stakeholder conflict in roadmap prioritization.' },
  { id:'q5', category:'technical',   text:'Walk me through how you\'d design a feedback system for an LLM-powered enterprise product.' },
  { id:'q6', category:'situational', text:'What\'s a significant product failure you\'ve experienced, and what did you learn?' },
];

export default function SessionPage() {
  const { sessionId }   = useParams();
  const navigate         = useNavigate();
  const user             = useAuthStore(s => s.user);
  const addNotif         = useUIStore(s => s.addNotification);
  const {
    activeSession, setActiveSession,
    sessionTimer, startTimer, stopTimer, resetTimer,
    signals, signalHistory,
    liveTranscript, partialTranscript,
    activeQuestionIdx, setActiveQuestion,
    updateSignals,
  } = useSessionStore();

  const [scores, setScores]     = useState({});
  const [composite, setComposite] = useState(null);
  const [verdict, setVerdict]   = useState(null);
  const [insights, setInsights] = useState([]);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [responses, setResponses] = useState(Array(MOCK_QUESTIONS.length).fill(null));
  const waveRef = useRef(null);
  const waveCtx = useRef(null);
  const waveOff = useRef(0);
  const rafRef  = useRef(null);

  const { emitFrame, emitAudio, emitTranscript } = useSocket(sessionId, user?.id);
  const { videoRef, isCapturing, audioLevel } = useMediaCapture({ emitFrame, emitAudio, enabled: !!sessionId });

  // ── Load session ─────────────────────────────────────────────
  useEffect(() => {
    sessionsAPI.get(sessionId)
      .then(({ session }) => setActiveSession(session))
      .catch(() => {
        // Use mock session for demo
        setActiveSession({ _id: sessionId, sessionId, round:'Round 1', interviewType:'mixed' });
      });
    resetTimer();
    startTimer();

    // Seed some mock insights
    setInsights([
      { type:'strength', text:'Candidate exhibits **structured narrative reasoning** — consistently applies STAR framing with quantified outcomes.' },
      { type:'observation', text:'**Response latency under 1.4s** on technical questions suggests strong domain familiarity.' },
    ]);

    return () => stopTimer();
  }, [sessionId]);

  // ── Mock signal fluctuation (remove when real WebSocket stream is active) ──
  useEffect(() => {
    const interval = setInterval(() => {
      updateSignals({
        vocalConfidence:  Math.max(60, Math.min(95, 78 + (Math.random()-0.5)*12)),
        eyeContact:       Math.max(65, Math.min(98, 84 + (Math.random()-0.5)*8)),
        stressLevel:      Math.max(15, Math.min(60, 34 + (Math.random()-0.5)*14)),
        authenticityIndex: Math.max(78, Math.min(98, 91 + (Math.random()-0.5)*8)),
        wpm:              Math.round(138 + (Math.random()-0.5)*20),
        fillerRate:       Math.floor(Math.random()*3),
        dominantEmotion:  'confident',
        emotionBreakdown: { confident:60+Math.random()*15, engaged:18+Math.random()*10, neutral:8+Math.random()*7, stressed:3+Math.random()*5 },
        blinkRate:        Math.round(12+Math.random()*7),
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // ── Waveform canvas ──────────────────────────────────────────
  useEffect(() => {
    const canvas = waveRef.current;
    if (!canvas) return;
    waveCtx.current = canvas.getContext('2d');
    canvas.width = canvas.parentElement?.clientWidth - 140 || 400;
    const draw = () => {
      const ctx = waveCtx.current;
      const w = canvas.width, h = 40;
      ctx.clearRect(0,0,w,h);
      ctx.beginPath();
      for (let i=0;i<w;i++){
        const t=(i+waveOff.current)*0.04;
        const y=h/2+Math.sin(t)*7+Math.sin(t*2.3+1)*3+Math.sin(t*0.7+2)*5+(Math.random()-0.5)*1.5;
        i===0?ctx.moveTo(i,y):ctx.lineTo(i,y);
      }
      const grad=ctx.createLinearGradient(0,0,w,0);
      grad.addColorStop(0,'rgba(99,179,237,0.1)');
      grad.addColorStop(0.5,'rgba(99,179,237,0.65)');
      grad.addColorStop(1,'rgba(99,179,237,0.1)');
      ctx.strokeStyle=grad; ctx.lineWidth=1.5; ctx.stroke();
      waveOff.current+=2;
      rafRef.current=requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // ── End session ──────────────────────────────────────────────
  const handleEndSession = async () => {
    stopTimer();
    setSessionEnded(true);
    try {
      const result = await analysisAPI.computeScores(sessionId);
      setScores(result.competencyScores || { communication:82,leadership:76,analytical:88,adaptability:71,techDepth:79,empathy:85 });
      setComposite(result.compositeScore || 82);
      setVerdict(result.verdict || 'strong_hire');
      setInsights(prev => [...prev,
        { type:'pattern', text:'Voice tempo slows **18% during conflict narratives**, consistent with deliberate framing rather than stress.' },
        { type:'comparative', text:'Overall behavioral profile in **top 12% of PM candidates** in 5–8 YOE cohort (n=847).' },
      ]);
      addNotif('Session ended. Scores computed.', 'success');
    } catch {
      // Use mock scores for demo
      setScores({ communication:82,leadership:76,analytical:88,adaptability:71,techDepth:79,empathy:85 });
      setComposite(82); setVerdict('strong_hire');
      addNotif('Session ended (demo mode).', 'info');
    }
  };

  const fmtTime = (s) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  const catColor = { behavioral:'#63b3ed', technical:'#4fd1c5', situational:'#f6ad55' };

  return (
    <div style={{ display:'grid', gridTemplateRows:'48px 1fr', height:'100vh', background:'#050810', color:'#e2e8f0', fontFamily:'DM Sans, sans-serif', fontSize:13 }}>

      {/* Top bar */}
      <header style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 20px', borderBottom:'1px solid rgba(99,179,237,0.1)', background:'rgba(5,8,16,0.9)', backdropFilter:'blur(12px)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <span style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:18, letterSpacing:3, color:'#63b3ed' }}>MBIE</span>
          <div style={{ display:'flex', alignItems:'center', gap:5, padding:'3px 10px', borderRadius:20, background:'rgba(104,211,145,0.1)', border:'1px solid rgba(104,211,145,0.2)', fontFamily:'DM Mono, monospace', fontSize:10, color:'#68d391', letterSpacing:1 }}>
            <div style={{ width:5, height:5, borderRadius:'50%', background:'#68d391', animation:'pulse 2s infinite' }} />
            {sessionEnded ? 'COMPLETED' : 'ANALYZING'}
          </div>
          <span style={{ fontFamily:'DM Mono, monospace', fontSize:10, color:'#fc8181', display:'flex', alignItems:'center', gap:4 }}>
            {!sessionEnded && <><div style={{ width:5, height:5, borderRadius:'50%', background:'#fc8181', animation:'pulse 1s infinite' }} />LIVE</>}
          </span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', textAlign:'right' }}>
            <strong style={{ color:'#63b3ed', display:'block' }}>SESSION #{sessionId?.slice(-6)?.toUpperCase()}</strong>
            Round 1 · Behavioral
          </div>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:14, color:'#f6ad55', background:'rgba(246,173,85,0.08)', padding:'4px 10px', borderRadius:4, border:'1px solid rgba(246,173,85,0.2)' }}>
            {fmtTime(sessionTimer)}
          </div>
          {!sessionEnded ? (
            <button onClick={handleEndSession} style={{ padding:'5px 14px', borderRadius:6, border:'1px solid rgba(252,129,129,0.3)', background:'rgba(252,129,129,0.1)', color:'#fc8181', fontSize:10, fontFamily:'DM Mono, monospace', letterSpacing:1, cursor:'pointer' }}>
              END SESSION
            </button>
          ) : (
            <button onClick={() => navigate(`/report/${sessionId}`)} style={{ padding:'5px 14px', borderRadius:6, border:'1px solid rgba(104,211,145,0.3)', background:'rgba(104,211,145,0.1)', color:'#68d391', fontSize:10, fontFamily:'DM Mono, monospace', letterSpacing:1, cursor:'pointer' }}>
              VIEW REPORT →
            </button>
          )}
        </div>
      </header>

      {/* Main 3-col grid */}
      <div style={{ display:'grid', gridTemplateColumns:'290px 1fr 270px', overflow:'hidden' }}>

        {/* LEFT — Signal panel */}
        <div style={{ borderRight:'1px solid rgba(99,179,237,0.1)', overflowY:'auto', display:'flex', flexDirection:'column' }}>
          <div style={{ padding:'10px 14px', borderBottom:'1px solid rgba(99,179,237,0.08)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096' }}>CANDIDATE SIGNALS</span>
            <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#4fd1c5' }}>LIVE</span>
          </div>
          {/* Candidate card */}
          <div style={{ padding:'12px 14px', borderBottom:'1px solid rgba(99,179,237,0.08)', display:'flex', gap:10, alignItems:'flex-start' }}>
            <div style={{ width:44, height:44, borderRadius:'50%', background:'linear-gradient(135deg,#63b3ed,#4fd1c5)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue, sans-serif', fontSize:18, color:'#050810', flexShrink:0 }}>AK</div>
            <div>
              <div style={{ fontSize:13, fontWeight:600 }}>Arjun Krishnamurthy</div>
              <div style={{ fontSize:10, color:'#718096' }}>Senior Product Manager · 7 YOE</div>
              <div style={{ display:'flex', gap:4, marginTop:5, flexWrap:'wrap' }}>
                {['SHORTLISTED','ROUND 1','ML DOMAIN'].map(t => (
                  <span key={t} style={{ fontFamily:'DM Mono, monospace', fontSize:8, padding:'2px 6px', borderRadius:3, background:'rgba(99,179,237,0.1)', border:'1px solid rgba(99,179,237,0.2)', color:'#63b3ed', letterSpacing:0.5 }}>{t}</span>
                ))}
              </div>
            </div>
          </div>
          <SignalPanel />
        </div>

        {/* CENTER — Video + Q&A */}
        <div style={{ display:'flex', flexDirection:'column', overflow:'hidden' }}>
          {/* Video */}
          <div style={{ height:240, background:'#000', position:'relative', flexShrink:0, borderBottom:'1px solid rgba(99,179,237,0.1)' }}>
            <video ref={videoRef} autoPlay muted playsInline style={{ width:'100%', height:'100%', objectFit:'cover', opacity: isCapturing ? 1 : 0, transition:'opacity 1s' }} />
            {!isCapturing && (
              <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#0c1120,#050810)' }}>
                <div style={{ width:90, height:90, borderRadius:'50%', background:'linear-gradient(135deg,rgba(99,179,237,0.25),rgba(79,209,197,0.25))', border:'2px solid rgba(99,179,237,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue, sans-serif', fontSize:34, color:'#63b3ed' }}>AK</div>
              </div>
            )}
            {/* Scan line */}
            <div style={{ position:'absolute', left:0, right:0, height:1, background:'linear-gradient(90deg,transparent,rgba(99,179,237,0.5),transparent)', animation:'scanLine 3s linear infinite', pointerEvents:'none' }} />
            {/* Corner brackets */}
            {[['top:10px','left:10px','borderTop','borderLeft'],['top:10px','right:10px','borderTop','borderRight'],['bottom:10px','left:10px','borderBottom','borderLeft'],['bottom:10px','right:10px','borderBottom','borderRight']].map(([t,h,b1,b2],i)=>(
              <div key={i} style={{ position:'absolute', width:14, height:14, ...Object.fromEntries([[t.split(':')[0],t.split(':')[1]],[h.split(':')[0],h.split(':')[1]]]), [b1]:'2px solid rgba(99,179,237,0.6)', [b2]:'2px solid rgba(99,179,237,0.6)' }} />
            ))}
            {/* Live metrics overlay */}
            <div style={{ position:'absolute', bottom:10, right:10, display:'flex', flexDirection:'column', gap:3 }}>
              {[['GAZE','FRONTAL 0.84'],['POSE','UPRIGHT +2°'],['BLINK',`${signals.blinkRate||14}/MIN`]].map(([l,v])=>(
                <div key={l} style={{ background:'rgba(5,8,16,0.85)', border:'1px solid rgba(99,179,237,0.15)', padding:'2px 7px', borderRadius:3, fontFamily:'DM Mono, monospace', fontSize:9, color:'#63b3ed', display:'flex', gap:6 }}>
                  <span style={{ color:'#718096' }}>{l}</span>{v}
                </div>
              ))}
            </div>
          </div>

          {/* Waveform */}
          <div style={{ height:50, borderBottom:'1px solid rgba(99,179,237,0.1)', background:'#0c1120', display:'flex', alignItems:'center', padding:'0 14px', gap:10, flexShrink:0 }}>
            <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1, whiteSpace:'nowrap' }}>AUDIO · 44.1kHz</span>
            <canvas ref={waveRef} height={40} style={{ flex:1 }} />
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#63b3ed', whiteSpace:'nowrap' }}>
              <div style={{ color:'#718096' }}>dB</div>
              <div>-14.2</div>
            </div>
          </div>

          {/* Q&A transcript */}
          <div style={{ flex:1, overflowY:'auto', padding:'14px 16px', display:'flex', flexDirection:'column', gap:10 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
              <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096' }}>INTERVIEW TRANSCRIPT · ANALYSIS</span>
              <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, background:'rgba(99,179,237,0.1)', border:'1px solid rgba(99,179,237,0.2)', color:'#63b3ed', padding:'2px 8px', borderRadius:3 }}>
                {activeQuestionIdx} OF {MOCK_QUESTIONS.length} COMPLETE
              </span>
            </div>

            {MOCK_QUESTIONS.map((q, idx) => {
              const isActive  = idx === activeQuestionIdx;
              const isDone    = idx < activeQuestionIdx;
              const isPending = idx > activeQuestionIdx;
              return (
                <div key={q.id} onClick={() => !isPending && setActiveQuestion(idx)} style={{
                  background:'#0c1120',
                  border:`1px solid ${isActive ? 'rgba(99,179,237,0.35)' : 'rgba(99,179,237,0.1)'}`,
                  borderRadius:8, padding:'12px 14px',
                  opacity: isPending ? 0.3 : 1,
                  cursor: isPending ? 'default' : 'pointer',
                  boxShadow: isActive ? '0 0 0 1px rgba(99,179,237,0.1),inset 0 0 20px rgba(99,179,237,0.02)' : 'none',
                  transition:'all 0.2s',
                }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                    <span style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:12, color:'#4a5568', background:'rgba(255,255,255,0.04)', padding:'1px 5px', borderRadius:3 }}>Q{idx+1}</span>
                    <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:0.5, padding:'2px 7px', borderRadius:10, background:`${catColor[q.category]}18`, border:`1px solid ${catColor[q.category]}30`, color:catColor[q.category], textTransform:'uppercase' }}>{q.category}</span>
                    {isActive && <span style={{ marginLeft:'auto', fontFamily:'DM Mono, monospace', fontSize:9, color:'#fc8181', display:'flex', alignItems:'center', gap:4 }}><div style={{ width:5, height:5, borderRadius:'50%', background:'#fc8181', animation:'pulse 1s infinite' }} />NOW</span>}
                    {isDone  && <span style={{ marginLeft:'auto', fontFamily:'DM Mono, monospace', fontSize:9, color:'#68d391' }}>✓ DONE</span>}
                    {isPending && <span style={{ marginLeft:'auto', fontFamily:'DM Mono, monospace', fontSize:9, color:'#4a5568' }}>PENDING</span>}
                  </div>
                  <div style={{ fontSize:13, fontWeight:500, lineHeight:1.6, color:'#e2e8f0' }}>{q.text}</div>
                  {isActive && (
                    <div style={{ marginTop:10, padding:'8px 10px', background:'rgba(99,179,237,0.04)', borderLeft:'2px solid #63b3ed', borderRadius:'0 5px 5px 0' }}>
                      <div style={{ fontSize:12, color:'#718096', lineHeight:1.7, fontStyle:'italic' }}>
                        {liveTranscript || 'Waiting for response…'}
                        {partialTranscript && <span style={{ color:'#4a5568' }}>{partialTranscript}</span>}
                        <span style={{ display:'inline-block', width:2, height:12, background:'#63b3ed', marginLeft:2, verticalAlign:'middle', animation:'blink 0.7s step-end infinite' }} />
                      </div>
                      <div style={{ display:'flex', gap:5, marginTop:6, flexWrap:'wrap' }}>
                        {['ANALYZING…','STAR DETECTION','NLP TAGGING'].map(c => (
                          <span key={c} style={{ fontFamily:'DM Mono, monospace', fontSize:9, padding:'2px 7px', borderRadius:10, background:'rgba(104,211,145,0.08)', border:'1px solid rgba(104,211,145,0.2)', color:'#68d391' }}>
                            <span style={{ marginRight:4 }}>●</span>{c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Next Q button */}
            {!sessionEnded && activeQuestionIdx < MOCK_QUESTIONS.length - 1 && (
              <button onClick={() => setActiveQuestion(activeQuestionIdx + 1)} style={{ alignSelf:'flex-start', padding:'6px 14px', borderRadius:6, border:'1px solid rgba(99,179,237,0.25)', background:'rgba(99,179,237,0.08)', color:'#63b3ed', fontSize:10, fontFamily:'DM Mono, monospace', letterSpacing:1, cursor:'pointer' }}>
                NEXT QUESTION →
              </button>
            )}
          </div>
        </div>

        {/* RIGHT — Scores + insights */}
        <div style={{ borderLeft:'1px solid rgba(99,179,237,0.1)', overflow:'hidden' }}>
          <div style={{ padding:'10px 14px', borderBottom:'1px solid rgba(99,179,237,0.08)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096' }}>INTELLIGENCE SCORES</span>
          </div>
          <ScorePanel scores={scores} compositeScore={composite} verdict={verdict} insights={insights} />
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.3} }
        @keyframes blink { 0%,100%{opacity:1}50%{opacity:0} }
        @keyframes scanLine { from{top:0}to{top:100%} }
        @keyframes slideIn { from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)} }
        * { box-sizing:border-box; }
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:rgba(99,179,237,0.2);border-radius:2px}
      `}</style>
    </div>
  );
}
