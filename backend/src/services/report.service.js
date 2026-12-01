/**
 * Doctor-Ready Cycle & Symptom Report Service (CW-15)
 * Read-only aggregation of self-reported cycles and daily logs.
 */

const MS_PER_DAY = 86400000;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const REPORT_DISCLAIMER =
  'This report summarizes self-reported cycle and daily log information entered by the user. It is not a medical diagnosis and should be reviewed with a qualified healthcare professional.';

function parseStrictUtcDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return null;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (
    utc.getUTCFullYear() !== y ||
    utc.getUTCMonth() !== m - 1 ||
    utc.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

function toIsoDate(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function validateDateRange(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr) {
    const err = new Error('Both startDate and endDate query parameters are required (YYYY-MM-DD).');
    err.statusCode = 400;
    throw err;
  }

  const startUtc = parseStrictUtcDate(startDateStr);
  const endUtc = parseStrictUtcDate(endDateStr);

  if (!startUtc || !endUtc) {
    const err = new Error('Invalid date format. Use valid YYYY-MM-DD dates.');
    err.statusCode = 400;
    throw err;
  }

  if (startUtc > endUtc) {
    const err = new Error('startDate cannot be after endDate.');
    err.statusCode = 400;
    throw err;
  }

  return { startUtc, endUtc };
}

function computeAverage(numbers) {
  if (!Array.isArray(numbers) || numbers.length === 0) return null;
  const sum = numbers.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / numbers.length) * 10) / 10;
}

async function generateDoctorReport({
  userId,
  startDate,
  endDate,
  generatedAt = new Date(),
  mockData = null,
} = {}) {
  const { startUtc, endUtc } = validateDateRange(startDate, endDate);

  let cycles = Array.isArray(mockData?.cycles) ? mockData.cycles : [];
  let logs = Array.isArray(mockData?.logs) ? mockData.logs : [];

  if (!mockData && userId) {
    const Cycle = require('../models/Cycle');
    const DailyLog = require('../models/DailyLog');

    const [dbCycles, dbLogs] = await Promise.all([
      Cycle.find({ userId, startDate: { $gte: startUtc, $lte: endUtc } })
        .sort({ startDate: 1 })
        .lean(),
      DailyLog.find({ userId, date: { $gte: startUtc, $lte: endUtc } })
        .sort({ date: 1 })
        .lean(),
    ]);

    cycles = Array.isArray(dbCycles) ? dbCycles : [];
    logs = Array.isArray(dbLogs) ? dbLogs : [];
  }

  const filteredCycles = cycles
    .filter((c) => {
      if (!c || typeof c !== 'object') return false;
      const iso = toIsoDate(c.startDate);
      return iso && iso >= startDate && iso <= endDate;
    })
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

  const filteredLogs = logs
    .filter((l) => {
      if (!l || typeof l !== 'object') return false;
      const iso = toIsoDate(l.date);
      return iso && iso >= startDate && iso <= endDate;
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  // Cycle Summary
  const validCycleLengths = [];
  const validPeriodLengths = [];
  let ongoingCount = 0;
  const cycleNotes = [];

  const formattedCycles = filteredCycles.map((c) => {
    const startIso = toIsoDate(c.startDate);
    const periodEndIso = c.periodEndDate ? toIsoDate(c.periodEndDate) : null;
    const cycleLength =
      typeof c.cycleLength === 'number' &&
      Number.isFinite(c.cycleLength) &&
      c.cycleLength >= 10 &&
      c.cycleLength <= 100
        ? c.cycleLength
        : null;
    const periodLength =
      typeof c.periodLength === 'number' &&
      Number.isFinite(c.periodLength) &&
      c.periodLength >= 1 &&
      c.periodLength <= 20
        ? c.periodLength
        : null;

    if (cycleLength !== null) validCycleLengths.push(cycleLength);
    if (periodLength !== null) validPeriodLengths.push(periodLength);
    if (c.isOngoing) ongoingCount += 1;
    if (typeof c.notes === 'string' && c.notes.trim()) {
      cycleNotes.push({ date: startIso, note: c.notes.trim() });
    }

    return {
      startDate: startIso,
      periodEndDate: periodEndIso,
      cycleLength,
      periodLength,
      isOngoing: Boolean(c.isOngoing),
      notes: typeof c.notes === 'string' && c.notes.trim() ? c.notes.trim() : null,
    };
  });

  // Daily Logs Aggregation
  const symptomCounts = {};
  const flowHistory = { spotting: [], light: [], medium: [], heavy: [] };
  const moodCounts = {};
  const moodRecords = [];
  const dailyLogNotes = [];
  let symptomFreeDaysCount = 0;
  const loggedDateSet = new Set();

  const dailyRecords = filteredLogs.map((l) => {
    const dateIso = toIsoDate(l.date);
    if (dateIso) loggedDateSet.add(dateIso);

    const symptoms = Array.isArray(l.symptoms)
      ? l.symptoms.filter((s) => typeof s === 'string' && s.trim())
      : [];

    for (const sym of symptoms) {
      symptomCounts[sym] = (symptomCounts[sym] || 0) + 1;
    }

    if (l.symptomFree === true && symptoms.length === 0) {
      symptomFreeDaysCount += 1;
    }

    const flow = typeof l.flow === 'string' ? l.flow : 'none';
    if (flowHistory[flow]) {
      flowHistory[flow].push(dateIso);
    }

    const mood = typeof l.mood === 'string' && l.mood.trim() ? l.mood.trim() : null;
    if (mood) {
      moodCounts[mood] = (moodCounts[mood] || 0) + 1;
      moodRecords.push({ date: dateIso, mood });
    }

    const note = typeof l.notes === 'string' && l.notes.trim() ? l.notes.trim() : null;
    if (note) {
      dailyLogNotes.push({ date: dateIso, note });
    }

    return {
      date: dateIso,
      flow,
      symptoms,
      symptomFree: Boolean(l.symptomFree),
      mood,
      notes: note,
    };
  });

  const symptomFrequencies = Object.entries(symptomCounts)
    .map(([symptom, count]) => ({ symptom, count }))
    .sort((a, b) => b.count - a.count || a.symptom.localeCompare(b.symptom));

  const maxSymptomCount = symptomFrequencies.length > 0 ? symptomFrequencies[0].count : 0;
  const mostFrequentSymptoms = symptomFrequencies
    .filter((item) => item.count === maxSymptomCount)
    .map((item) => item.symptom);

  const moodFrequencies = Object.entries(moodCounts)
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count || a.mood.localeCompare(b.mood));

  const totalDaysInRange = Math.round((endUtc - startUtc) / MS_PER_DAY) + 1;
  const loggedDaysCount = loggedDateSet.size;
  const missingDaysCount = Math.max(0, totalDaysInRange - loggedDaysCount);

  return {
    metadata: {
      startDate,
      endDate,
      generatedAt: new Date(generatedAt).toISOString(),
    },
    cycleSummary: {
      totalCycles: formattedCycles.length,
      ongoingCount,
      averageCycleLength: computeAverage(validCycleLengths),
      averagePeriodLength: computeAverage(validPeriodLengths),
      cycles: formattedCycles,
    },
    symptomHistory: {
      symptomFrequencies,
      mostFrequentSymptoms,
      symptomFreeDaysCount,
    },
    flowHistory,
    moodHistory: {
      moodFrequencies,
      moodRecords,
    },
    personalNotes: {
      cycleNotes,
      dailyLogNotes,
    },
    dataCompleteness: {
      totalDaysInRange,
      loggedDaysCount,
      symptomFreeDaysCount,
      missingDaysCount,
    },
    dailyRecords,
    disclaimer: REPORT_DISCLAIMER,
  };
}

module.exports = {
  generateDoctorReport,
  validateDateRange,
  REPORT_DISCLAIMER,
};
