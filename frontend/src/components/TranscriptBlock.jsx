import React from 'react';

const TAG_COLORS = {
  DATE:          { bg: 'rgba(99,179,237,0.12)',  border: 'rgba(99,179,237,0.25)',  color: '#63b3ed' },
  ORG_FUNCTION:  { bg: 'rgba(79,209,197,0.12)',  border: 'rgba(79,209,197,0.25)',  color: '#4fd1c5' },
  DURATION:      { bg: 'rgba(246,173,85,0.1)',   border: 'rgba(246,173,85,0.25)',  color: '#f6ad55' },
  METRIC:        { bg: 'rgba(104,211,145,0.1)',  border: 'rgba(104,211,145,0.25)', color: '#68d391' },
  ENTITY:        { bg: 'rgba(182,149,244,0.1)',  border: 'rgba(182,149,244,0.25)', color: '#b794f4' },
  KEYWORD:       { bg: 'rgba(246,173,85,0.08)',  border: 'rgba(246,173,85,0.2)',   color: '#f6ad55' },
};

const CHIP_STYLES = {
  positive: { bg: 'rgba(104,211,145,0.08)', border: 'rgba(104,211,145,0.25)', color: '#68d391' },
  neutral:  { bg: 'rgba(246,173,85,0.08)',  border: 'rgba(246,173,85,0.25)',  color: '#f6ad55' },
  flag:     { bg: 'rgba(252,129,129,0.08)', border: 'rgba(252,129,129,0.25)', color: '#fc8181' },
};

/**
 * NLPTag — inline coloured span for entities, keywords, etc.
 */
export function NLPTag({ text, type = 'ENTITY' }) {
  const style = TAG_COLORS[type] || TAG_COLORS.ENTITY;
  return (
    <span style={{
      display: 'inline-block',
      fontFamily: 'DM Mono, monospace',
      fontSize: '8px',
      padding: '1px 5px',
      borderRadius: 2,
      margin: '0 2px',
      verticalAlign: 'middle',
      background: style.bg,
      border: `1px solid ${style.border}`,
      color: style.color,
      letterSpacing: '0.3px',
    }}>
      {text}
    </span>
  );
}

/**
 * AnalysisChip — pill badge below a response
 */
export function AnalysisChip({ label, type = 'positive' }) {
  const style = CHIP_STYLES[type] || CHIP_STYLES.positive;
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontFamily: 'DM Mono, monospace',
      fontSize: '9px', letterSpacing: '0.3px',
      padding: '3px 8px', borderRadius: 12,
      background: style.bg,
      border: `1px solid ${style.border}`,
      color: style.color,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: style.color, flexShrink: 0 }} />
      {label}
    </div>
  );
}

/**
 * STARIndicator — small indicator showing which STAR components were detected
 */
export function STARIndicator({ star = {} }) {
  const parts = ['situation', 'task', 'action', 'result'];
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 8, color: '#4a5568', letterSpacing: 1 }}>
        STAR
      </span>
      {parts.map(p => (
        <div key={p} title={p.toUpperCase()} style={{
          width: 16, height: 16, borderRadius: 3,
          background: star[p]
            ? 'rgba(104,211,145,0.15)'
            : 'rgba(255,255,255,0.04)',
          border: `1px solid ${star[p] ? 'rgba(104,211,145,0.35)' : 'rgba(255,255,255,0.06)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'DM Mono, monospace', fontSize: 7,
          color: star[p] ? '#68d391' : '#4a5568',
          letterSpacing: 0,
        }}>
          {p[0].toUpperCase()}
        </div>
      ))}
    </div>
  );
}

/**
 * TranscriptBlock — full annotated response block for a question
 */
export default function TranscriptBlock({
  transcript,
  entities = [],
  keywords = [],
  chips = [],
  starStructure = {},
  sentimentScore,
  isLive = false,
  showCursor = false,
}) {
  if (!transcript && !isLive) return null;

  // Highlight detected entity spans inline
  const renderAnnotated = (text) => {
    if (!text) return null;
    // Simple highlighting: bold known keywords in text
    let result = text;
    return (
      <span style={{ fontSize: 12, color: '#718096', lineHeight: 1.8, fontStyle: 'italic' }}>
        {text}
        {showCursor && (
          <span style={{
            display: 'inline-block', width: 2, height: 12,
            background: '#63b3ed', marginLeft: 2, verticalAlign: 'middle',
            animation: 'blink 0.7s step-end infinite',
          }} />
        )}
      </span>
    );
  };

  return (
    <div style={{
      marginTop: 10,
      padding: '10px 12px',
      background: isLive ? 'rgba(99,179,237,0.05)' : 'rgba(99,179,237,0.03)',
      borderLeft: `2px solid ${isLive ? '#63b3ed' : 'rgba(99,179,237,0.25)'}`,
      borderRadius: '0 6px 6px 0',
    }}>
      {renderAnnotated(transcript)}

      {/* NLP entity tags */}
      {entities.length > 0 && (
        <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 8, color: '#4a5568', letterSpacing: 1 }}>ENTITIES</span>
          {entities.map((e, i) => (
            <NLPTag key={i} text={e.text} type={e.type || 'ENTITY'} />
          ))}
        </div>
      )}

      {/* STAR + sentiment row */}
      {(starStructure.situation !== undefined || sentimentScore !== undefined) && (
        <div style={{ marginTop: 8, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <STARIndicator star={starStructure} />
          {sentimentScore !== undefined && (
            <div style={{
              fontFamily: 'DM Mono, monospace', fontSize: 8, color: '#718096', letterSpacing: 0.5,
              display: 'flex', gap: 6, alignItems: 'center',
            }}>
              <span>SENTIMENT</span>
              <span style={{
                color: sentimentScore > 0.6 ? '#68d391' : sentimentScore > 0.35 ? '#f6ad55' : '#fc8181',
                fontWeight: 600,
              }}>
                {sentimentScore > 0.6 ? '+ POSITIVE' : sentimentScore > 0.35 ? '~ NEUTRAL' : '- NEGATIVE'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Analysis chips */}
      {chips.length > 0 && (
        <div style={{ display: 'flex', gap: 5, marginTop: 8, flexWrap: 'wrap' }}>
          {chips.map((c, i) => (
            <AnalysisChip key={i} label={c.label} type={c.type} />
          ))}
        </div>
      )}
    </div>
  );
}
