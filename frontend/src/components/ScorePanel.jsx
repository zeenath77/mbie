import React, { useEffect, useRef } from 'react';

const COMPETENCIES = [
  { key:'communication', label:'COMM',       color:'#63b3ed' },
  { key:'leadership',    label:'LEADERSHIP', color:'#4fd1c5' },
  { key:'analytical',    label:'ANALYTICAL', color:'#f6ad55' },
  { key:'adaptability',  label:'ADAPT',      color:'#b794f4' },
  { key:'techDepth',     label:'TECH',       color:'#f687b3' },
  { key:'empathy',       label:'EMPATHY',    color:'#68d391' },
];

function RadarChart({ scores = {} }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const n   = COMPETENCIES.length;
    const cx  = 110, cy = 95, R = 70;
    const step = (Math.PI * 2) / n;

    ctx.clearRect(0, 0, 220, 190);

    // Grid rings
    for (let ring = 1; ring <= 5; ring++) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const angle = -Math.PI / 2 + step * i;
        const r = (R / 5) * ring;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(99,179,237,0.07)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Axis lines
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + step * i;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * R, cy + Math.sin(angle) * R);
      ctx.strokeStyle = 'rgba(99,179,237,0.08)';
      ctx.stroke();
    }

    // Data polygon
    const vals = COMPETENCIES.map(c => (scores[c.key] || 0) / 100);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + step * i;
      const r = vals[i] * R;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(99,179,237,0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(99,179,237,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dots + labels
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + step * i;
      const r = vals[i] * R;
      const dx = cx + Math.cos(angle) * r;
      const dy = cy + Math.sin(angle) * r;
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(99,179,237,0.9)';
      ctx.fill();

      const lx = cx + Math.cos(angle) * (R + 14);
      const ly = cy + Math.sin(angle) * (R + 14);
      ctx.fillStyle = 'rgba(113,128,150,0.9)';
      ctx.font = '7px DM Mono';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(COMPETENCIES[i].label, lx, ly);
    }
  }, [scores]);

  return <canvas ref={canvasRef} width={220} height={190} style={{ display:'block', margin:'8px auto 0' }} />;
}

export default function ScorePanel({ scores = {}, compositeScore, verdict, insights = [] }) {
  const verdictColor = verdict === 'strong_hire' ? '#68d391'
                     : verdict === 'hire'        ? '#4fd1c5'
                     : verdict === 'hold'        ? '#f6ad55'
                     : '#fc8181';
  const verdictLabel = verdict?.replace('_', ' ')?.toUpperCase() || 'COMPUTING…';

  const insightColors = { strength:'#68d391', flag:'#fc8181', observation:'#4fd1c5', pattern:'#63b3ed', comparative:'#b794f4' };

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>

      {/* Radar */}
      <div style={{ padding:'12px 14px', borderBottom:'1px solid rgba(99,179,237,0.1)', flexShrink:0 }}>
        <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096', textTransform:'uppercase' }}>Competency Radar</div>
        <RadarChart scores={scores} />
      </div>

      {/* Score bars */}
      <div style={{ padding:'10px 14px', borderBottom:'1px solid rgba(99,179,237,0.1)', display:'flex', flexDirection:'column', gap:5, flexShrink:0 }}>
        {COMPETENCIES.map(c => (
          <div key={c.key} style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', width:82, flexShrink:0, letterSpacing:0.3 }}>{c.label}</div>
            <div style={{ flex:1, height:4, background:'rgba(255,255,255,0.04)', borderRadius:2, overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${scores[c.key] || 0}%`, background:c.color, borderRadius:2, transition:'width 1.2s cubic-bezier(0.4,0,0.2,1)' }} />
            </div>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:10, color:'#e2e8f0', width:24, textAlign:'right', flexShrink:0 }}>{scores[c.key] || '—'}</div>
          </div>
        ))}
      </div>

      {/* Insights */}
      <div style={{ flex:1, overflowY:'auto', padding:'10px 14px', display:'flex', flexDirection:'column', gap:7 }}>
        <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:2, color:'#718096', marginBottom:2 }}>AI BEHAVIORAL INSIGHTS</div>
        {insights.length === 0 && (
          <div style={{ fontSize:11, color:'#4a5568', fontStyle:'italic' }}>Insights will appear as the session progresses…</div>
        )}
        {insights.map((ins, i) => (
          <div key={i} style={{ background:'#0c1120', border:'1px solid rgba(99,179,237,0.1)', borderLeft:`2px solid ${insightColors[ins.type] || '#63b3ed'}`, borderRadius:'0 6px 6px 0', padding:'8px 10px' }}>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:8, letterSpacing:1.5, color: insightColors[ins.type], textTransform:'uppercase', marginBottom:3 }}>{ins.type}</div>
            <div style={{ fontSize:11, color:'#718096', lineHeight:1.5 }} dangerouslySetInnerHTML={{ __html: ins.text.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#e2e8f0">$1</strong>') }} />
          </div>
        ))}
      </div>

      {/* Overall score */}
      <div style={{ padding:'12px 14px', borderTop:'1px solid rgba(99,179,237,0.1)', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
        <div style={{ position:'relative', width:52, height:52, flexShrink:0 }}>
          <svg width="52" height="52" style={{ transform:'rotate(-90deg)' }}>
            <circle cx="26" cy="26" r="20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
            <circle cx="26" cy="26" r="20" fill="none" stroke={verdictColor} strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={125.6}
              strokeDashoffset={125.6 - (125.6 * (compositeScore || 0) / 100)}
              style={{ transition:'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)' }}
            />
          </svg>
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Bebas Neue, sans-serif', fontSize:16, color:verdictColor }}>
            {compositeScore || '—'}
          </div>
        </div>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:9, color:'#718096', letterSpacing:1, marginBottom:3 }}>COMPOSITE SCORE</div>
          <div style={{ fontSize:13, fontWeight:600, color: verdictColor }}>{verdictLabel}</div>
          <div style={{ fontSize:10, color:'#718096', marginTop:1 }}>6 behavioral dimensions</div>
        </div>
      </div>
    </div>
  );
}
