/**
 * formatters.js
 * Shared display utility functions used across components.
 */

// ─── Score → colour ────────────────────────────────────────────────────────
export function scoreColor(score) {
  if (score == null) return '#718096';
  if (score >= 80)  return '#68d391'; // green
  if (score >= 65)  return '#4fd1c5'; // teal
  if (score >= 50)  return '#f6ad55'; // amber
  return '#fc8181';                    // red
}

// ─── Verdict display ───────────────────────────────────────────────────────
const VERDICT_MAP = {
  strong_hire:    { label: 'STRONG HIRE',    color: '#68d391' },
  hire:           { label: 'HIRE',           color: '#4fd1c5' },
  hold:           { label: 'HOLD',           color: '#f6ad55' },
  no_hire:        { label: 'NO HIRE',        color: '#fc8181' },
  strong_no_hire: { label: 'STRONG NO HIRE', color: '#fc8181' },
};

export function verdictDisplay(verdict) {
  return VERDICT_MAP[verdict] || { label: 'COMPUTING…', color: '#718096' };
}

// ─── Timer ─────────────────────────────────────────────────────────────────
export function formatTimer(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// ─── Duration ──────────────────────────────────────────────────────────────
export function formatDuration(ms) {
  if (!ms) return '—';
  if (ms < 60000) return `${Math.round(ms / 1000)}s`;
  return `${Math.round(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

// ─── Initials ──────────────────────────────────────────────────────────────
export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(n => n[0]?.toUpperCase() || '')
    .join('');
}

// ─── Category colour ───────────────────────────────────────────────────────
export const CATEGORY_COLORS = {
  behavioral:  '#63b3ed',
  technical:   '#4fd1c5',
  situational: '#f6ad55',
};

export function categoryColor(cat) {
  return CATEGORY_COLORS[cat] || '#718096';
}

// ─── Signal label ──────────────────────────────────────────────────────────
export function stressLabel(value) {
  if (value < 30) return 'LOW';
  if (value < 55) return 'MODERATE';
  return 'ELEVATED';
}

export function gazeLabel(value) {
  if (value >= 80) return 'SUSTAINED';
  if (value >= 55) return 'INTERMITTENT';
  return 'AVERTED';
}

// ─── Clamp ─────────────────────────────────────────────────────────────────
export const clamp = (v, min = 0, max = 100) =>
  Math.max(min, Math.min(max, v));

// ─── Percentile suffix ─────────────────────────────────────────────────────
export function ordinalSuffix(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
