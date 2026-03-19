import React from 'react';
import { useSessionStore } from '../utils/store';

const css = {
  panel: { display:'flex', flexDirection:'column', gap:10, padding:'12px 14px', overflowY:'auto' },
  block: { background:'#0c1120', border:'1px solid rgba(99,179,237,0.12)', borderRadius:8, padding:'10px 12px', position:'relative', overflow:'hidden' },
  label: { fontFamily:'DM Mono, monospace', fontSize:9, letterSpacing:1.5, color:'#718096', textTransform:'uppercase', marginBottom:6, display:'flex', justifyContent:'space-between' },
  val:   { fontFamily:'Bebas Neue, monospace', fontSize:28, lineHeight:1 },
  bar:   { marginTop:6, height:3, background:'rgba(255,255,255,0.05)', borderRadius:2, overflow:'hidden' },
  fill:  { height:'100%', borderRadius:2, transition:'width 0.8s cubic-bezier(0.4,0,0.2,1)' },
  sub:   { fontSize:10, color:'#718096', marginTop:4 },
};

function SignalBlock({ label, value, color = '#63b3ed', sub, right }) {
  const pct = Math.round(value) || 0;
  return (
    <div style={css.block}>
      <div style={{ ...css.label }}>
        <span>{label}</span>
        {right && <span style={{ color }}>{right}</span>}
      </div>
      <div style={{ ...css.val, color }}>
        {pct}<span style={{ fontSize:14, color:'#718096' }}>%</span>
      </div>
      <div style={css.bar}>
        <div style={{ ...css.fill, width:`${pct}%`, background:color, boxShadow:`0 0 6px ${color}` }} />
      </div>
      {sub && <div style={css.sub}>{sub}</div>}
    </div>
  );
}

function EmotionGrid({ breakdown = {} }) {
  const items = [
    { key:'confident', icon:'🙂', label:'CONFIDENT' },
    { key:'engaged',   icon:'🤔', label:'ENGAGED'   },
    { key:'neutral',   icon:'😐', label:'NEUTRAL'   },
    { key:'stressed',  icon:'😟', label:'STRESS'    },
  ];
  const dominant = Object.entries(breakdown).sort((a,b) => b[1]-a[1])[0]?.[0];

  return (
    <div style={{ display:'flex', gap:5, flexWrap:'wrap', marginTop:6 }}>
      {items.map(({ key, icon, label }) => (
        <div key={key} style={{
          flex:'1 1 44%', background: dominant === key ? 'rgba(99,179,237,0.08)' : 'rgba(255,255,255,0.02)',
          border: `1px solid ${dominant === key ? 'rgba(99,179,237,0.3)' : 'rgba(99,179,237,0.08)'}`,
          borderRadius:5, padding:'5px 6px', textAlign:'center',
        }}>
          <div style={{ fontSize:13 }}>{icon}</div>
          <div style={{ fontWeight:600, fontSize:11, color:'#e2e8f0' }}>{Math.round(breakdown[key] || 0)}%</div>
          <div style={{ fontFamily:'DM Mono, monospace', fontSize:7, color:'#718096', letterSpacing:0.5 }}>{label}</div>
        </div>
      ))}
    </div>
  );
}

export default function SignalPanel() {
  const signals = useSessionStore((s) => s.signals);

  const stressColor = signals.stressLevel > 60 ? '#fc8181' : signals.stressLevel > 35 ? '#f6ad55' : '#68d391';
  const stressLabel = signals.stressLevel > 60 ? 'HIGH' : signals.stressLevel > 35 ? 'MODERATE' : 'LOW';

  return (
    <div style={css.panel}>
      <SignalBlock
        label="VOCAL CONFIDENCE"
        value={signals.vocalConfidence}
        color="#63b3ed"
        sub={`${signals.wpm || 0} WPM · ${signals.fillerRate || 0} fillers/min`}
      />
      <SignalBlock
        label="EYE CONTACT"
        value={signals.eyeContact}
        color="#4fd1c5"
        right={signals.eyeContact > 75 ? 'SUSTAINED' : 'INTERMITTENT'}
      />
      <SignalBlock
        label="AUTHENTICITY INDEX"
        value={signals.authenticityIndex}
        color="#63b3ed"
        sub="Multimodal coherence score"
      />
      <SignalBlock
        label="STRESS LEVEL"
        value={signals.stressLevel}
        color={stressColor}
        right={stressLabel}
        sub={`Blink rate: ${signals.blinkRate || 0}/min`}
      />

      <div style={css.block}>
        <div style={css.label}><span>FACIAL AFFECT</span></div>
        <EmotionGrid breakdown={signals.emotionBreakdown} />
      </div>
    </div>
  );
}
