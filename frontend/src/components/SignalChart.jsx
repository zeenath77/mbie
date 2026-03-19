import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useSessionStore } from '../utils/store';
import { format } from 'date-fns';

const LINES = [
  { key: 'vocalConfidence',  color: '#63b3ed', label: 'Vocal' },
  { key: 'eyeContact',       color: '#4fd1c5', label: 'Gaze'  },
  { key: 'authenticityIndex',color: '#68d391', label: 'Auth'  },
  { key: 'stressLevel',      color: '#f6ad55', label: 'Stress'},
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#0c1120',
      border: '1px solid rgba(99,179,237,0.2)',
      borderRadius: 6,
      padding: '8px 12px',
      fontSize: 11,
      fontFamily: 'DM Mono, monospace',
    }}>
      <div style={{ color: '#718096', marginBottom: 4, fontSize: 9 }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ color: p.color, display: 'flex', gap: 8, justifyContent: 'space-between' }}>
          <span>{p.name}</span>
          <span style={{ color: '#e2e8f0' }}>{Math.round(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function SignalChart() {
  const history = useSessionStore(s => s.signalHistory);

  const data = useMemo(() =>
    history.slice(-60).map(snap => ({
      ...snap,
      time: format(new Date(snap.ts || Date.now()), 'HH:mm:ss'),
    })),
  [history]);

  if (data.length < 2) {
    return (
      <div style={{
        height: 140,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'DM Mono, monospace', fontSize: 10, color: '#4a5568',
        letterSpacing: 1,
      }}>
        COLLECTING SIGNAL DATA…
      </div>
    );
  }

  return (
    <div style={{ height: 140, padding: '8px 0 0' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(99,179,237,0.06)"
            vertical={false}
          />
          <XAxis
            dataKey="time"
            tick={{ fill: '#4a5568', fontSize: 8, fontFamily: 'DM Mono, monospace' }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: '#4a5568', fontSize: 8, fontFamily: 'DM Mono, monospace' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={6}
            wrapperStyle={{
              fontFamily: 'DM Mono, monospace',
              fontSize: 9,
              paddingTop: 2,
              color: '#718096',
            }}
          />
          {LINES.map(l => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.label}
              stroke={l.color}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
