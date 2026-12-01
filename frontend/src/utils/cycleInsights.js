/**
 * Pure presentation & formatting helpers for CW-17 cycle prediction and anomalies.
 */

export function formatUtcDate(dateStr, options = {}) {
  if (!dateStr || typeof dateStr !== 'string') return 'Not available';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleDateString(undefined, {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
}

export function formatDaysRemaining(daysUntil) {
  if (typeof daysUntil !== 'number' || !Number.isFinite(daysUntil)) {
    return 'Not available';
  }
  if (daysUntil === 0) return 'Expected around today';
  if (daysUntil < 0) return 'Within current window';
  return `In ${daysUntil} ${daysUntil === 1 ? 'day' : 'days'}`;
}

export function getConfidenceMeta(confidence) {
  switch (confidence) {
    case 'high':
      return { label: 'High confidence', tone: 'high' };
    case 'moderate':
      return { label: 'Moderate confidence', tone: 'moderate' };
    case 'low':
      return { label: 'Low confidence', tone: 'low' };
    case 'paused':
    default:
      return { label: 'Predictions paused', tone: 'paused' };
  }
}

export function computeAveragePeriodDuration(cycles) {
  if (!Array.isArray(cycles) || cycles.length === 0) return null;
  const valid = cycles
    .map((c) => Number(c?.periodLength))
    .filter((len) => Number.isFinite(len) && len >= 1 && len <= 20);
  if (valid.length === 0) return null;
  const avg = valid.reduce((sum, n) => sum + n, 0) / valid.length;
  return Math.round(avg * 10) / 10;
}

export function selectDashboardHighlightAnomaly(anomalies) {
  if (!Array.isArray(anomalies) || anomalies.length === 0) return null;
  return (
    anomalies.find((item) => item && item.severity === 'attention') ||
    anomalies[0] ||
    null
  );
}
