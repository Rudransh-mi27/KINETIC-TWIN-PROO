/**
 * Formatting helpers shared across KinetiQ Pro pages.
 */

export function formatDuration(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getRiskLevelFromScore(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'unknown';
  if (score < 35) return 'low';
  if (score < 65) return 'moderate';
  return 'high';
}

export function getRiskBadgeClasses(level) {
  switch (level) {
    case 'low':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    case 'moderate':
      return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
    case 'high':
      return 'bg-rose-500/15 text-rose-300 border-rose-400/30';
    default:
      return 'bg-white/10 text-kinetic-muted border-white/15';
  }
}

export function getRiskBadgeClassesLight(level) {
  switch (level) {
    case 'low':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'moderate':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'high':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function getStatusDotClass(status) {
  switch (status) {
    case 'safe':
      return 'bg-emerald-400';
    case 'warning':
      return 'bg-amber-400';
    case 'danger':
      return 'bg-rose-400';
    default:
      return 'bg-kinetic-muted';
  }
}

export function capitalize(str) {
  if (!str) return '';
  if (str === 'bicepCurl') return 'Bicep Curl';
  if (str === 'pushup') return 'Push-up';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatAlertType(type) {
  if (!type) return 'Alert';
  return type
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
