import React, { useState, useEffect } from 'react';
import { candidatesAPI } from '../utils/api';

const ROUND_OPTIONS = ['Round 1', 'Round 2', 'Final Round', 'HR Round', 'Technical Round'];
const TYPE_OPTIONS  = ['behavioral', 'technical', 'mixed'];

const s = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 200,
    background: 'rgba(5,8,16,0.85)', backdropFilter: 'blur(8px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    background: '#0c1120',
    border: '1px solid rgba(99,179,237,0.2)',
    borderRadius: 12, padding: 28, width: 420,
    boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
  },
  title: {
    fontFamily: 'Bebas Neue, sans-serif', fontSize: 22,
    letterSpacing: 3, color: '#63b3ed', marginBottom: 4,
  },
  sub: {
    fontFamily: 'DM Mono, monospace', fontSize: 9,
    color: '#718096', letterSpacing: 1.5, marginBottom: 24,
  },
  label: {
    fontFamily: 'DM Mono, monospace', fontSize: 9,
    color: '#718096', letterSpacing: 1.5, textTransform: 'uppercase',
    display: 'block', marginBottom: 5,
  },
  input: {
    width: '100%', background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(99,179,237,0.15)', borderRadius: 6,
    padding: '9px 11px', color: '#e2e8f0', fontSize: 12,
    fontFamily: 'DM Sans, sans-serif', outline: 'none', marginBottom: 16,
  },
  select: {
    width: '100%', background: '#0c1120',
    border: '1px solid rgba(99,179,237,0.15)', borderRadius: 6,
    padding: '9px 11px', color: '#e2e8f0', fontSize: 12,
    fontFamily: 'DM Sans, sans-serif', outline: 'none', marginBottom: 16,
    cursor: 'pointer',
  },
  btnRow: { display: 'flex', gap: 10, marginTop: 8 },
  btnPrimary: {
    flex: 1, padding: '10px', borderRadius: 6, border: 'none',
    background: 'linear-gradient(135deg, #63b3ed, #4fd1c5)',
    color: '#050810', fontSize: 11, fontFamily: 'DM Mono, monospace',
    letterSpacing: 1.5, cursor: 'pointer', fontWeight: 600,
  },
  btnSecondary: {
    flex: 1, padding: '10px', borderRadius: 6,
    border: '1px solid rgba(99,179,237,0.2)', background: 'transparent',
    color: '#718096', fontSize: 11, fontFamily: 'DM Mono, monospace',
    letterSpacing: 1.5, cursor: 'pointer',
  },
  candidateCard: {
    display: 'flex', gap: 10, alignItems: 'center',
    background: 'rgba(99,179,237,0.06)', border: '1px solid rgba(99,179,237,0.2)',
    borderRadius: 8, padding: '10px 12px', marginBottom: 16, cursor: 'pointer',
  },
  avatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'linear-gradient(135deg, #63b3ed40, #4fd1c540)',
    border: '1px solid rgba(99,179,237,0.25)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'Bebas Neue, sans-serif', fontSize: 13, color: '#63b3ed', flexShrink: 0,
  },
};

export default function NewSessionModal({ onClose, onStart }) {
  const [step,         setStep]         = useState(1); // 1: select candidate, 2: configure
  const [candidates,   setCandidates]   = useState([]);
  const [search,       setSearch]       = useState('');
  const [selected,     setSelected]     = useState(null);
  const [round,        setRound]        = useState('Round 1');
  const [interviewType,setInterviewType]= useState('mixed');
  const [loading,      setLoading]      = useState(false);

  useEffect(() => {
    candidatesAPI.list({ search, limit: 8 })
      .then(({ candidates }) => setCandidates(candidates || []))
      .catch(() => {
        // Mock fallback
        setCandidates([
          { _id:'c1', firstName:'Arjun',   lastName:'Krishnamurthy', role:'Senior PM',        yearsOfExp:7, initials:'AK' },
          { _id:'c2', firstName:'Priya',   lastName:'Venkataraman',  role:'ML Engineer',      yearsOfExp:5, initials:'PV' },
          { _id:'c3', firstName:'Rahul',   lastName:'Dasgupta',      role:'Backend Engineer', yearsOfExp:4, initials:'RD' },
        ]);
      });
  }, [search]);

  const handleStart = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      await onStart({ candidateId: selected._id, round, interviewType });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={s.modal}>
        <div style={s.title}>NEW SESSION</div>
        <div style={s.sub}>
          {step === 1 ? 'SELECT CANDIDATE · STEP 1 OF 2' : 'CONFIGURE SESSION · STEP 2 OF 2'}
        </div>

        {step === 1 && (
          <>
            <label style={s.label}>Search Candidates</label>
            <input
              style={s.input}
              placeholder="Name, role, or email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {candidates.map(c => (
                <div
                  key={c._id}
                  style={{
                    ...s.candidateCard,
                    borderColor: selected?._id === c._id ? 'rgba(99,179,237,0.5)' : 'rgba(99,179,237,0.15)',
                    background: selected?._id === c._id ? 'rgba(99,179,237,0.1)' : 'rgba(99,179,237,0.04)',
                  }}
                  onClick={() => setSelected(c)}
                >
                  <div style={s.avatar}>{c.initials || `${c.firstName[0]}${c.lastName[0]}`}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>
                      {c.firstName} {c.lastName}
                    </div>
                    <div style={{ fontSize: 10, color: '#718096' }}>
                      {c.role}{c.yearsOfExp ? ` · ${c.yearsOfExp} YOE` : ''}
                    </div>
                  </div>
                  {selected?._id === c._id && (
                    <div style={{ color: '#68d391', fontSize: 14 }}>✓</div>
                  )}
                </div>
              ))}
            </div>
            <div style={s.btnRow}>
              <button style={s.btnSecondary} onClick={onClose}>CANCEL</button>
              <button
                style={{ ...s.btnPrimary, opacity: selected ? 1 : 0.4 }}
                onClick={() => selected && setStep(2)}
                disabled={!selected}
              >
                NEXT →
              </button>
            </div>
          </>
        )}

        {step === 2 && selected && (
          <>
            {/* Selected candidate preview */}
            <div style={{ ...s.candidateCard, cursor: 'default', marginBottom: 20 }}>
              <div style={s.avatar}>{selected.initials || `${selected.firstName[0]}${selected.lastName[0]}`}</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>
                  {selected.firstName} {selected.lastName}
                </div>
                <div style={{ fontSize: 10, color: '#718096' }}>{selected.role}</div>
              </div>
              <button
                onClick={() => setStep(1)}
                style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#718096', cursor: 'pointer', fontSize: 11 }}
              >
                ← change
              </button>
            </div>

            <label style={s.label}>Interview Round</label>
            <select style={s.select} value={round} onChange={e => setRound(e.target.value)}>
              {ROUND_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>

            <label style={s.label}>Session Type</label>
            <select style={s.select} value={interviewType} onChange={e => setInterviewType(e.target.value)}>
              {TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>

            <div style={s.btnRow}>
              <button style={s.btnSecondary} onClick={() => setStep(1)}>← BACK</button>
              <button style={s.btnPrimary} onClick={handleStart} disabled={loading}>
                {loading ? 'STARTING…' : '⬡ START SESSION'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
