/**
 * Cycle Prediction & Anomaly Detection Service (CW-17 – Phase 1)
 *
 * Deterministic, reusable, non-diagnostic analytics engine built on top of
 * CycleWell's stored Cycle history, DailyLog entries, and User settings/preferences.
 */

const MS_PER_DAY = 86400000;
const VALID_INTERVAL_MIN = 10;
const VALID_INTERVAL_MAX = 100;
const RECENT_INTERVAL_WINDOW = 6;

const SHORT_CYCLE_DAYS = 21;
const LONG_CYCLE_DAYS = 35;
const HIGH_VARIABILITY_RANGE_DAYS = 8;
const EXTREME_VARIABILITY_RANGE_DAYS = 15;
const PROLONGED_BLEEDING_DAYS = 8;
const HEAVY_FLOW_STREAK_THRESHOLD = 3;

const BLEEDING_FLOWS = new Set(['spotting', 'light', 'medium', 'heavy']);

const PREDICTION_DISCLAIMER =
  'Cycle predictions and ovulation windows are mathematical estimates derived from your recorded history. They are not guaranteed and should not be used for contraception or medical diagnosis.';

const ANOMALY_DISCLAIMER =
  'CycleWell highlights cycle and bleeding patterns for personal awareness only. Variations are common and do not diagnose a medical condition. Please consult a qualified healthcare professional for clinical advice.';

function toUtcMidnight(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function toIsoDate(d) {
  return d.toISOString().slice(0, 10);
}

function addUtcDays(d, days) {
  return new Date(d.getTime() + days * MS_PER_DAY);
}

function diffDays(d1, d2) {
  const utc1 = Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth(), d1.getUTCDate());
  const utc2 = Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), d2.getUTCDate());
  return Math.round((utc2 - utc1) / MS_PER_DAY);
}

function normalizeHealthPreferences(user) {
  const prefStatus = user?.healthPreferences?.preferenceStatus || 'NOT_SET';
  const rawConditions = Array.isArray(user?.healthPreferences?.conditions)
    ? user.healthPreferences.conditions
    : [];

  const conditions = prefStatus === 'SELECTED' ? rawConditions : [];
  const hasPcos = conditions.includes('PCOS');
  const hasIrregularPref = conditions.includes('IRREGULAR_CYCLES');

  return {
    preferenceStatus: prefStatus,
    conditions,
    hasPcos,
    hasIrregularPref,
    isIrregularOrPcos: hasPcos || hasIrregularPref,
  };
}

function normalizeCycleSettings(user) {
  const rawCycleLen = Number(user?.cycleSettings?.averageCycleLength);
  const rawPeriodLen = Number(user?.cycleSettings?.averagePeriodLength);

  return {
    averageCycleLength:
      Number.isFinite(rawCycleLen) && rawCycleLen >= 15 && rawCycleLen <= 60
        ? Math.round(rawCycleLen)
        : null,
    averagePeriodLength:
      Number.isFinite(rawPeriodLen) && rawPeriodLen >= 1 && rawPeriodLen <= 15
        ? Math.round(rawPeriodLen)
        : null,
  };
}

function resolveCyclePeriodLength(cycle, startUtc) {
  if (
    typeof cycle.periodLength === 'number' &&
    Number.isFinite(cycle.periodLength) &&
    cycle.periodLength >= 1 &&
    cycle.periodLength <= 20
  ) {
    return Math.round(cycle.periodLength);
  }

  const periodEndUtc = toUtcMidnight(cycle.periodEndDate);
  if (periodEndUtc && periodEndUtc >= startUtc) {
    const computed = diffDays(startUtc, periodEndUtc) + 1;
    if (computed >= 1 && computed <= 20) {
      return computed;
    }
  }

  return null;
}

/**
 * Normalize raw cycle entries to UTC midnight, remove invalid/future records,
 * deduplicate by startDate ISO day, and sort chronologically ascending.
 */
function normalizeCycleHistory(cycles, nowUtc) {
  const byDay = new Map();

  for (const raw of Array.isArray(cycles) ? cycles : []) {
    if (!raw || typeof raw !== 'object') continue;
    const startUtc = toUtcMidnight(raw.startDate);
    if (!startUtc || startUtc > nowUtc) continue;

    const startIso = toIsoDate(startUtc);
    const periodLength = resolveCyclePeriodLength(raw, startUtc);
    const endUtc = toUtcMidnight(raw.endDate);

    const candidate = {
      _id: raw._id || null,
      startUtc,
      startIso,
      endUtc: endUtc && endUtc >= startUtc ? endUtc : null,
      periodLength,
      explicitCycleLength:
        typeof raw.cycleLength === 'number' &&
        Number.isFinite(raw.cycleLength) &&
        raw.cycleLength >= VALID_INTERVAL_MIN &&
        raw.cycleLength <= VALID_INTERVAL_MAX
          ? Math.round(raw.cycleLength)
          : null,
      isOngoing:
        raw.isOngoing === true
          ? true
          : raw.isOngoing === false
          ? false
          : null,
    };

    if (!byDay.has(startIso)) {
      byDay.set(startIso, candidate);
    } else {
      const existing = byDay.get(startIso);
      // Merge duplicate records for the same startDate deterministically
      byDay.set(startIso, {
        ...existing,
        _id: candidate._id || existing._id,
        isOngoing:
          existing.isOngoing === true || candidate.isOngoing === true
            ? true
            : existing.isOngoing === false && candidate.isOngoing === false
            ? false
            : existing.isOngoing ?? candidate.isOngoing,
        periodLength: existing.periodLength ?? candidate.periodLength,
        endUtc: existing.endUtc ?? candidate.endUtc,
        explicitCycleLength: existing.explicitCycleLength ?? candidate.explicitCycleLength,
      });
    }
  }

  const sortedCycles = Array.from(byDay.values()).sort(
    (a, b) => a.startUtc.getTime() - b.startUtc.getTime()
  );

  // Derive consecutive intervals between distinct chronological cycle start dates
  const intervals = [];
  const skippedGaps = [];

  for (let i = 1; i < sortedCycles.length; i += 1) {
    const prev = sortedCycles[i - 1];
    const curr = sortedCycles[i];
    const lengthDays = diffDays(prev.startUtc, curr.startUtc);

    if (lengthDays >= VALID_INTERVAL_MIN && lengthDays <= VALID_INTERVAL_MAX) {
      intervals.push({
        fromDate: prev.startIso,
        toDate: curr.startIso,
        lengthDays,
      });
    } else if (lengthDays > VALID_INTERVAL_MAX) {
      skippedGaps.push({
        fromDate: prev.startIso,
        toDate: curr.startIso,
        gapDays: lengthDays,
      });
    }
  }

  // Identify current ongoing cycle if present
  const explicitOngoing = sortedCycles.filter((c) => c.isOngoing === true);
  let ongoingCycle = null;
  if (explicitOngoing.length > 0) {
    ongoingCycle = explicitOngoing[explicitOngoing.length - 1];
  } else if (sortedCycles.length > 0) {
    const latest = sortedCycles[sortedCycles.length - 1];
    if (latest.isOngoing !== false && !latest.endUtc && !latest.explicitCycleLength) {
      ongoingCycle = latest;
    }
  }

  return {
    sortedCycles,
    intervals,
    skippedGaps,
    latestCycle: sortedCycles.length > 0 ? sortedCycles[sortedCycles.length - 1] : null,
    ongoingCycle,
  };
}

function normalizeDailyLogs(logs, nowUtc) {
  const byDay = new Map();

  for (const raw of Array.isArray(logs) ? logs : []) {
    if (!raw || typeof raw !== 'object') continue;
    const dateUtc = toUtcMidnight(raw.date);
    if (!dateUtc || dateUtc > nowUtc) continue;

    const dateIso = toIsoDate(dateUtc);
    const flow = typeof raw.flow === 'string' ? raw.flow.toLowerCase() : 'none';

    const existing = byDay.get(dateIso);
    if (!existing) {
      byDay.set(dateIso, { dateUtc, dateIso, flow });
    } else {
      // Prefer explicit heavy/bleeding flow if duplicate logs appear in mock inputs
      const rank = { none: 0, spotting: 1, light: 2, medium: 3, heavy: 4 };
      if ((rank[flow] || 0) >= (rank[existing.flow] || 0)) {
        byDay.set(dateIso, { dateUtc, dateIso, flow });
      }
    }
  }

  return Array.from(byDay.values()).sort(
    (a, b) => a.dateUtc.getTime() - b.dateUtc.getTime()
  );
}

function calculateIntervalStats(intervals) {
  const recent = intervals.slice(-RECENT_INTERVAL_WINDOW);
  if (recent.length === 0) {
    return {
      totalValidIntervals: 0,
      analyzedIntervals: 0,
      recentLengths: [],
      arithmeticAverage: null,
      weightedAverage: null,
      minLength: null,
      maxLength: null,
      variabilityRange: null,
      stdDev: null,
    };
  }

  const lengths = recent.map((item) => item.lengthDays);
  const count = lengths.length;
  const arithmeticAverage =
    Math.round((lengths.reduce((sum, n) => sum + n, 0) / count) * 10) / 10;

  // Linear recency weighting [1, 2, ..., count] prioritizing newer cycle intervals
  let weightedSum = 0;
  let totalWeight = 0;
  for (let i = 0; i < count; i += 1) {
    const weight = i + 1;
    weightedSum += lengths[i] * weight;
    totalWeight += weight;
  }
  const weightedAverage = Math.round((weightedSum / totalWeight) * 10) / 10;

  const minLength = Math.min(...lengths);
  const maxLength = Math.max(...lengths);
  const variabilityRange = maxLength - minLength;

  const variance =
    lengths.reduce((acc, n) => acc + (n - arithmeticAverage) ** 2, 0) / count;
  const stdDev = Math.round(Math.sqrt(variance) * 10) / 10;

  return {
    totalValidIntervals: intervals.length,
    analyzedIntervals: count,
    recentLengths: lengths,
    arithmeticAverage,
    weightedAverage,
    minLength,
    maxLength,
    variabilityRange,
    stdDev,
  };
}

function buildPausedPrediction({ reason, note, stats, latestCycle, ongoingCycle }) {
  return {
    available: false,
    confidence: 'paused',
    reason,
    isEstimated: true,
    predictedNextStart: null,
    daysUntilNextStart: null,
    estimatedWindow: null,
    estimatedCycleLength: stats.weightedAverage !== null ? Math.round(stats.weightedAverage) : null,
    ovulationEstimate: {
      available: false,
      isEstimated: true,
      isUncertain: true,
      informationalOnly: true,
      estimatedDate: null,
      windowStart: null,
      windowEnd: null,
      note: 'Estimated ovulation is paused because reliable cycle predictions are not currently available.',
    },
    historyStats: stats,
    latestCycleStart: latestCycle ? latestCycle.startIso : null,
    hasOngoingCycle: Boolean(ongoingCycle),
    note,
    disclaimer: PREDICTION_DISCLAIMER,
  };
}

/**
 * Compute deterministic next-period prediction, date window, confidence level,
 * and optional informational ovulation window estimate.
 */
function computeCyclePrediction({
  cycles = [],
  user = {},
  currentDate = new Date(),
} = {}) {
  const nowUtc = toUtcMidnight(currentDate) || toUtcMidnight(new Date());
  const prefs = normalizeHealthPreferences(user);
  const settings = normalizeCycleSettings(user);
  const { sortedCycles, intervals, latestCycle, ongoingCycle } =
    normalizeCycleHistory(cycles, nowUtc);
  const stats = calculateIntervalStats(intervals);

  if (prefs.isIrregularOrPcos) {
    return buildPausedPrediction({
      reason: 'irregular_or_pcos_preference',
      note: 'Because your health preferences include PCOS or irregular cycles, exact date predictions are paused so you are never shown misleading calendar estimates.',
      stats,
      latestCycle,
      ongoingCycle,
    });
  }

  if (sortedCycles.length < 2 || stats.analyzedIntervals === 0) {
    return buildPausedPrediction({
      reason: 'insufficient_history',
      note: 'Record at least two distinct valid cycle start dates to generate a cycle-history prediction.',
      stats,
      latestCycle,
      ongoingCycle,
    });
  }

  const hasShortOrLong = stats.recentLengths.some(
    (len) => len < SHORT_CYCLE_DAYS || len > LONG_CYCLE_DAYS
  );
  const hasHighVariability =
    stats.analyzedIntervals >= 2 &&
    (stats.variabilityRange >= HIGH_VARIABILITY_RANGE_DAYS || stats.stdDev >= 4.0);
  const hasExtremeVariability =
    stats.analyzedIntervals >= 2 &&
    (stats.variabilityRange >= EXTREME_VARIABILITY_RANGE_DAYS || stats.stdDev >= 6.5);

  if (hasExtremeVariability) {
    return buildPausedPrediction({
      reason: 'high_variability',
      note: 'Your recent cycle lengths vary widely, so calendar date predictions are paused rather than showing an unreliable date.',
      stats,
      latestCycle,
      ongoingCycle,
    });
  }

  const estimatedCycleLength = Math.round(stats.weightedAverage);
  const daysSinceLatest = diffDays(latestCycle.startUtc, nowUtc);

  let confidence;
  let windowHalfDays;
  let confidenceNote;

  if (
    stats.analyzedIntervals >= 3 &&
    stats.variabilityRange <= 3 &&
    !hasShortOrLong
  ) {
    confidence = 'high';
    windowHalfDays = 1;
    confidenceNote =
      'Based on 3 or more recent cycles with consistent lengths.';
  } else if (
    stats.analyzedIntervals >= 2 &&
    stats.variabilityRange < HIGH_VARIABILITY_RANGE_DAYS &&
    !hasShortOrLong
  ) {
    confidence = 'moderate';
    windowHalfDays = stats.variabilityRange <= 4 ? 2 : 3;
    confidenceNote =
      'Based on multiple recent cycles with mild natural variation.';
  } else {
    confidence = 'low';
    windowHalfDays = Math.min(
      6,
      Math.max(3, Math.ceil((stats.variabilityRange || 4) / 2))
    );
    confidenceNote =
      stats.analyzedIntervals === 1
        ? 'Only two cycle starts are recorded so far; this wide window carries higher uncertainty.'
        : 'Recent cycle variations widen this estimate and reduce certainty.';
  }

  // If today is already past the end of the predicted window, pause instead of showing stale/past predictions
  if (daysSinceLatest > estimatedCycleLength + windowHalfDays) {
    return buildPausedPrediction({
      reason: 'cycle_extended',
      note: 'Your current cycle has extended past your predicted window, so upcoming period date estimates are paused until a new cycle begins.',
      stats,
      latestCycle,
      ongoingCycle,
    });
  }

  const predictedStartUtc = addUtcDays(latestCycle.startUtc, estimatedCycleLength);
  const windowStartUtc = addUtcDays(predictedStartUtc, -windowHalfDays);
  const windowEndUtc = addUtcDays(predictedStartUtc, windowHalfDays);
  const daysUntilNextStart = diffDays(nowUtc, predictedStartUtc);

  // Informational ovulation estimation only when data supports moderate/high confidence
  let ovulationEstimate = {
    available: false,
    isEstimated: true,
    isUncertain: true,
    informationalOnly: true,
    estimatedDate: null,
    windowStart: null,
    windowEnd: null,
    note: 'Informational ovulation estimates are not shown when history is limited or variable.',
  };

  if (
    (confidence === 'high' || confidence === 'moderate') &&
    estimatedCycleLength >= SHORT_CYCLE_DAYS &&
    estimatedCycleLength <= LONG_CYCLE_DAYS
  ) {
    const periodBaseline = latestCycle.periodLength ?? settings.averagePeriodLength ?? 5;
    const ovulDayOffset = Math.max(periodBaseline + 2, estimatedCycleLength - 14);
    const ovulCenterUtc = addUtcDays(latestCycle.startUtc, ovulDayOffset);
    const ovulMargin = confidence === 'high' ? 2 : 3;

    ovulationEstimate = {
      available: true,
      isEstimated: true,
      isUncertain: true,
      informationalOnly: true,
      estimatedDate: toIsoDate(ovulCenterUtc),
      windowStart: toIsoDate(addUtcDays(ovulCenterUtc, -ovulMargin)),
      windowEnd: toIsoDate(addUtcDays(ovulCenterUtc, ovulMargin)),
      note: 'For informational awareness only; actual ovulation timing can shift by several days and cannot be confirmed without biological tracking.',
    };
  }

  return {
    available: true,
    confidence,
    reason: hasHighVariability || hasShortOrLong ? 'wide_variation' : 'history_based',
    isEstimated: true,
    predictedNextStart: toIsoDate(predictedStartUtc),
    daysUntilNextStart,
    estimatedWindow: {
      startDate: toIsoDate(windowStartUtc),
      endDate: toIsoDate(windowEndUtc),
      marginDays: windowHalfDays,
    },
    estimatedCycleLength,
    ovulationEstimate,
    historyStats: stats,
    latestCycleStart: latestCycle.startIso,
    hasOngoingCycle: Boolean(ongoingCycle),
    note: confidenceNote,
    disclaimer: PREDICTION_DISCLAIMER,
  };
}

function findMaxConsecutiveFlowStreak(normalizedLogs, predicate) {
  let maxStreak = 0;
  let maxStart = null;
  let maxEnd = null;

  let currentStreak = 0;
  let currentStart = null;
  let prevDateUtc = null;

  for (const log of normalizedLogs) {
    if (!predicate(log)) {
      currentStreak = 0;
      currentStart = null;
      prevDateUtc = null;
      continue;
    }

    if (prevDateUtc && diffDays(prevDateUtc, log.dateUtc) === 1) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
      currentStart = log.dateIso;
    }

    prevDateUtc = log.dateUtc;

    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
      maxStart = currentStart;
      maxEnd = log.dateIso;
    }
  }

  return { maxStreak, startDate: maxStart, endDate: maxEnd };
}

/**
 * Detect non-diagnostic cycle and bleeding anomalies across cycle history and daily logs.
 */
function detectCycleAnomalies({
  cycles = [],
  logs = [],
  user = {},
  currentDate = new Date(),
} = {}) {
  const nowUtc = toUtcMidnight(currentDate) || toUtcMidnight(new Date());
  const prefs = normalizeHealthPreferences(user);
  const settings = normalizeCycleSettings(user);
  const { sortedCycles, intervals, ongoingCycle } = normalizeCycleHistory(cycles, nowUtc);
  const normalizedLogs = normalizeDailyLogs(logs, nowUtc);
  const stats = calculateIntervalStats(intervals);

  const alerts = [];

  // 1. Short cycle intervals (< 21 days)
  const shortIntervals = intervals.filter((item) => item.lengthDays < SHORT_CYCLE_DAYS);
  if (shortIntervals.length > 0) {
    const shortestDays = Math.min(...shortIntervals.map((item) => item.lengthDays));
    alerts.push({
      code: 'SHORT_CYCLE_INTERVAL',
      severity: shortIntervals.length >= 2 ? 'attention' : 'info',
      title: 'Shorter Cycle Interval Observed',
      summary:
        'One or more recorded cycles lasted fewer than 21 days between start dates. Occasional shifts can occur with everyday factors, though repeated short intervals are worth sharing with a healthcare provider.',
      metrics: {
        count: shortIntervals.length,
        shortestDays,
        thresholdDays: SHORT_CYCLE_DAYS,
      },
      disclaimer: ANOMALY_DISCLAIMER,
    });
  }

  // 2. Long cycle intervals (> 35 days)
  const longIntervals = intervals.filter((item) => item.lengthDays > LONG_CYCLE_DAYS);
  if (longIntervals.length > 0) {
    const longestDays = Math.max(...longIntervals.map((item) => item.lengthDays));
    alerts.push({
      code: 'LONG_CYCLE_INTERVAL',
      severity: !prefs.isIrregularOrPcos && longIntervals.length >= 2 ? 'attention' : 'info',
      title: 'Longer Cycle Interval Observed',
      summary: prefs.isIrregularOrPcos
        ? 'One or more recorded cycles exceeded 35 days, which aligns with your noted cycle preferences. Keeping a steady log can support your discussions with a healthcare provider.'
        : 'One or more recorded cycles exceeded 35 days between start dates. Cycle lengths can lengthen temporarily, and recurring long cycles are worth discussing at a routine check-in.',
      metrics: {
        count: longIntervals.length,
        longestDays,
        thresholdDays: LONG_CYCLE_DAYS,
      },
      disclaimer: ANOMALY_DISCLAIMER,
    });
  }

  // 3. Significant cycle-length variation
  if (stats.analyzedIntervals >= 2 && stats.variabilityRange >= HIGH_VARIABILITY_RANGE_DAYS) {
    alerts.push({
      code: 'HIGH_CYCLE_VARIABILITY',
      severity:
        !prefs.isIrregularOrPcos && stats.variabilityRange >= 12 ? 'attention' : 'info',
      title: 'Noticeable Cycle Length Variation',
      summary:
        'Your recent cycles varied by 8 or more days from shortest to longest. Fluctuations can stem from stress, sleep changes, or natural hormonal shifts, so calendar predictions are treated with extra caution.',
      metrics: {
        minLengthDays: stats.minLength,
        maxLengthDays: stats.maxLength,
        rangeDays: stats.variabilityRange,
        stdDevDays: stats.stdDev,
        analyzedIntervals: stats.analyzedIntervals,
      },
      disclaimer: ANOMALY_DISCLAIMER,
    });
  }

  // 4. Delayed ongoing cycle
  if (ongoingCycle) {
    const ongoingDays = diffDays(ongoingCycle.startUtc, nowUtc) + 1;
    const referenceAvg =
      stats.weightedAverage !== null
        ? Math.round(stats.weightedAverage)
        : settings.averageCycleLength;

    const delayThreshold = prefs.isIrregularOrPcos
      ? 45
      : referenceAvg !== null
      ? Math.max(referenceAvg + 5, LONG_CYCLE_DAYS)
      : LONG_CYCLE_DAYS;

    if (ongoingDays > delayThreshold) {
      alerts.push({
        code: 'DELAYED_ONGOING_CYCLE',
        severity: !prefs.isIrregularOrPcos && ongoingDays > 42 ? 'attention' : 'info',
        title: 'Extended Ongoing Cycle',
        summary:
          'Your current ongoing cycle has continued past your expected baseline length. Many everyday factors can delay a period; continue logging how you feel and consider speaking with a healthcare provider if missed periods persist.',
        metrics: {
          currentCycleDay: ongoingDays,
          baselineDays: referenceAvg,
          thresholdDays: delayThreshold,
          cycleStartDate: ongoingCycle.startIso,
        },
        disclaimer: ANOMALY_DISCLAIMER,
      });
    }
  }

  // 5. Prolonged bleeding (> 8 days from cycle records OR consecutive daily logs)
  const prolongedCycles = sortedCycles.filter(
    (c) => c.periodLength !== null && c.periodLength > PROLONGED_BLEEDING_DAYS
  );
  const bleedingStreak = findMaxConsecutiveFlowStreak(normalizedLogs, (log) =>
    BLEEDING_FLOWS.has(log.flow)
  );
  const maxPeriodFieldDays =
    prolongedCycles.length > 0
      ? Math.max(...prolongedCycles.map((c) => c.periodLength))
      : 0;
  const maxBleedingDays = Math.max(maxPeriodFieldDays, bleedingStreak.maxStreak);

  if (maxBleedingDays > PROLONGED_BLEEDING_DAYS) {
    alerts.push({
      code: 'PROLONGED_BLEEDING',
      severity: 'attention',
      title: 'Prolonged Bleeding Duration Logged',
      summary:
        'Your logs show bleeding lasting longer than 8 consecutive days. Because prolonged bleeding can contribute to fatigue or lower comfort, consider sharing these dates with a qualified healthcare professional.',
      metrics: {
        longestBleedingDays: maxBleedingDays,
        fromCycleRecordCount: prolongedCycles.length,
        fromConsecutiveLogsDays: bleedingStreak.maxStreak,
        thresholdDays: PROLONGED_BLEEDING_DAYS,
      },
      disclaimer: ANOMALY_DISCLAIMER,
    });
  }

  // 6. Three or more consecutive heavy-flow daily logs
  const heavyStreak = findMaxConsecutiveFlowStreak(
    normalizedLogs,
    (log) => log.flow === 'heavy'
  );
  if (heavyStreak.maxStreak >= HEAVY_FLOW_STREAK_THRESHOLD) {
    alerts.push({
      code: 'CONSECUTIVE_HEAVY_FLOW',
      severity: 'attention',
      title: 'Consecutive Heavy Flow Days Logged',
      summary:
        'You logged heavy menstrual flow on 3 or more consecutive days. Staying well hydrated and resting can help day-to-day comfort, and consulting a healthcare professional is helpful if heavy bleeding recurs or accompanies dizziness.',
      metrics: {
        consecutiveDays: heavyStreak.maxStreak,
        streakStartDate: heavyStreak.startDate,
        streakEndDate: heavyStreak.endDate,
        thresholdDays: HEAVY_FLOW_STREAK_THRESHOLD,
      },
      disclaimer: ANOMALY_DISCLAIMER,
    });
  }

  return alerts;
}

/**
 * Unified async helper for retrieving database state (or mockData) and returning
 * both cycle prediction and anomaly alerts together.
 */
async function analyzeCycleIntelligence({
  userId,
  currentDate = new Date(),
  mockData = null,
} = {}) {
  const nowUtc = toUtcMidnight(currentDate) || toUtcMidnight(new Date());

  let user = mockData?.user || null;
  let cycles = Array.isArray(mockData?.cycles) ? mockData.cycles : [];
  let logs = Array.isArray(mockData?.logs) ? mockData.logs : [];

  if (!mockData && userId) {
    const User = require('../models/User');
    const Cycle = require('../models/Cycle');
    const DailyLog = require('../models/DailyLog');
    const lookbackUtc = addUtcDays(nowUtc, -120);

    const [dbUser, dbCycles, dbLogs] = await Promise.all([
      User.findById(userId).lean(),
      Cycle.find({ userId }).sort({ startDate: -1 }).limit(12).lean(),
      DailyLog.find({ userId, date: { $gte: lookbackUtc, $lte: nowUtc } })
        .sort({ date: -1 })
        .lean(),
    ]);

    user = dbUser;
    cycles = Array.isArray(dbCycles) ? dbCycles : [];
    logs = Array.isArray(dbLogs) ? dbLogs : [];
  }

  const prediction = computeCyclePrediction({ cycles, user, currentDate: nowUtc });
  const anomalies = detectCycleAnomalies({ cycles, logs, user, currentDate: nowUtc });

  return {
    prediction,
    anomalies,
    disclaimer: ANOMALY_DISCLAIMER,
  };
}

module.exports = {
  computeCyclePrediction,
  detectCycleAnomalies,
  analyzeCycleIntelligence,
  PREDICTION_DISCLAIMER,
  ANOMALY_DISCLAIMER,
};
