/**
 * Smart Reminders Service (CW-13)
 * Provides user-controlled, non-diagnostic cycle estimate reminders and daily logging prompts.
 */

const MS_PER_DAY = 86400000;
const PREDICTION_DISCLAIMER =
  'Upcoming period dates are estimates based on your recorded cycle history and are not guaranteed.';

const DEFAULT_PREFERENCES = {
  periodReminderEnabled: true,
  periodReminderDaysBefore: 2,
  dailyLogReminderEnabled: true,
  dailyLogReminderTime: '20:00',
};

function toUtcMidnight(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function toIsoDate(d) {
  return d.toISOString().slice(0, 10);
}

function diffDays(d1, d2) {
  const utc1 = Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth(), d1.getUTCDate());
  const utc2 = Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), d2.getUTCDate());
  return Math.round((utc2 - utc1) / MS_PER_DAY);
}

function validatePreferenceUpdates(updates) {
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    const err = new Error('Preferences payload must be an object.');
    err.statusCode = 400;
    throw err;
  }

  const sanitized = {};

  if (updates.periodReminderEnabled !== undefined) {
    if (typeof updates.periodReminderEnabled !== 'boolean') {
      const err = new Error('periodReminderEnabled must be a boolean.');
      err.statusCode = 400;
      throw err;
    }
    sanitized.periodReminderEnabled = updates.periodReminderEnabled;
  }

  if (updates.dailyLogReminderEnabled !== undefined) {
    if (typeof updates.dailyLogReminderEnabled !== 'boolean') {
      const err = new Error('dailyLogReminderEnabled must be a boolean.');
      err.statusCode = 400;
      throw err;
    }
    sanitized.dailyLogReminderEnabled = updates.dailyLogReminderEnabled;
  }

  if (updates.periodReminderDaysBefore !== undefined) {
    const days = Number(updates.periodReminderDaysBefore);
    if (!Number.isInteger(days) || days < 1 || days > 7) {
      const err = new Error('periodReminderDaysBefore must be an integer between 1 and 7.');
      err.statusCode = 400;
      throw err;
    }
    sanitized.periodReminderDaysBefore = days;
  }

  if (updates.dailyLogReminderTime !== undefined) {
    if (
      typeof updates.dailyLogReminderTime !== 'string' ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(updates.dailyLogReminderTime)
    ) {
      const err = new Error('dailyLogReminderTime must be in HH:MM 24-hour format.');
      err.statusCode = 400;
      throw err;
    }
    sanitized.dailyLogReminderTime = updates.dailyLogReminderTime;
  }

  return sanitized;
}

function computePeriodEstimate({ user, cycles, nowUtc }) {
  const prefStatus = user?.healthPreferences?.preferenceStatus;
  const conditions = Array.isArray(user?.healthPreferences?.conditions)
    ? user.healthPreferences.conditions
    : [];

  const isIrregularOrPcos =
    prefStatus === 'SELECTED' &&
    (conditions.includes('PCOS') || conditions.includes('IRREGULAR_CYCLES'));

  if (isIrregularOrPcos) {
    return {
      available: false,
      isEstimated: true,
      estimatedDate: null,
      daysUntil: null,
      note: 'Because your preferences include irregular cycles or PCOS, precise period date predictions are paused to avoid unreliable estimates.',
      disclaimer: PREDICTION_DISCLAIMER,
    };
  }

  const uniqueByDay = new Map();
  for (const c of Array.isArray(cycles) ? cycles : []) {
    if (!c || typeof c !== 'object') continue;
    const startUtc = toUtcMidnight(c.startDate);
    if (!startUtc) continue;
    const key = toIsoDate(startUtc);
    if (!uniqueByDay.has(key)) {
      uniqueByDay.set(key, startUtc);
    }
  }

  const sortedStarts = Array.from(uniqueByDay.values()).sort((a, b) => a - b);

  if (sortedStarts.length < 2) {
    return {
      available: false,
      isEstimated: true,
      estimatedDate: null,
      daysUntil: null,
      note: 'Record at least two distinct cycle start dates to see a history-based period estimate.',
      disclaimer: PREDICTION_DISCLAIMER,
    };
  }

  const validIntervals = [];
  for (let i = 1; i < sortedStarts.length; i += 1) {
    const length = diffDays(sortedStarts[i - 1], sortedStarts[i]);
    if (length >= 10 && length <= 100) {
      validIntervals.push(length);
    }
  }

  if (validIntervals.length === 0) {
    return {
      available: false,
      isEstimated: true,
      estimatedDate: null,
      daysUntil: null,
      note: 'At least two cycles with valid intervals (10–100 days) are needed to estimate your next period.',
      disclaimer: PREDICTION_DISCLAIMER,
    };
  }

  const avgLength = Math.round(
    validIntervals.reduce((sum, len) => sum + len, 0) / validIntervals.length
  );

  const latestStart = sortedStarts[sortedStarts.length - 1];
  const estimatedDate = new Date(latestStart.getTime() + avgLength * MS_PER_DAY);
  const daysUntil = diffDays(nowUtc, estimatedDate);

  if (daysUntil < 0) {
    return {
      available: false,
      isEstimated: true,
      estimatedDate: null,
      daysUntil: null,
      note: 'Your current cycle has extended past your historical average length, so a date estimate is not shown.',
      disclaimer: PREDICTION_DISCLAIMER,
    };
  }

  return {
    available: true,
    isEstimated: true,
    estimatedDate: toIsoDate(estimatedDate),
    daysUntil,
    note:
      daysUntil === 0
        ? 'Your next period is estimated around today.'
        : `Estimated in ${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} (${toIsoDate(estimatedDate)}).`,
    disclaimer: PREDICTION_DISCLAIMER,
  };
}

async function getReminders({ userId, currentDate = new Date(), mockData = null } = {}) {
  const nowUtc = toUtcMidnight(currentDate) || toUtcMidnight(new Date());
  const todayIso = toIsoDate(nowUtc);

  let user = mockData?.user || null;
  let cycles = Array.isArray(mockData?.cycles) ? mockData.cycles : [];
  let logs = Array.isArray(mockData?.logs) ? mockData.logs : [];
  let preferences = mockData?.preferences
    ? { ...DEFAULT_PREFERENCES, ...mockData.preferences }
    : { ...DEFAULT_PREFERENCES };
  let existingReminders = Array.isArray(mockData?.existingReminders)
    ? [...mockData.existingReminders]
    : [];

  if (!mockData && userId) {
    const User = require('../models/User');
    const Cycle = require('../models/Cycle');
    const DailyLog = require('../models/DailyLog');
    const { Reminder, ReminderPreference } = require('../models/Reminder');

    const [dbUser, dbCycles, dbLogs, dbPref, dbReminders] = await Promise.all([
      User.findById(userId).lean(),
      Cycle.find({ userId }).sort({ startDate: -1 }).limit(5).lean(),
      DailyLog.find({ userId, date: nowUtc }).lean(),
      ReminderPreference.findOne({ userId }).lean(),
      Reminder.find({ userId }).sort({ scheduledDate: -1, createdAt: -1 }).limit(20).lean(),
    ]);

    user = dbUser;
    cycles = Array.isArray(dbCycles) ? dbCycles : [];
    logs = Array.isArray(dbLogs) ? dbLogs : [];
    if (dbPref) {
      preferences = { ...DEFAULT_PREFERENCES, ...dbPref };
    }
    existingReminders = Array.isArray(dbReminders) ? dbReminders : [];
  }

  const periodEstimate = computePeriodEstimate({ user, cycles, nowUtc });
  const existingKeys = new Set(existingReminders.map((r) => r.dedupeKey));
  const newlyGenerated = [];

  if (
    preferences.periodReminderEnabled &&
    periodEstimate.available &&
    periodEstimate.daysUntil <= preferences.periodReminderDaysBefore
  ) {
    const dedupeKey = `period_estimate:${periodEstimate.estimatedDate}`;
    if (!existingKeys.has(dedupeKey)) {
      newlyGenerated.push({
        userId,
        type: 'period_estimate',
        title: 'Upcoming Period Estimate',
        message: `${periodEstimate.note} This is an estimate, not a guarantee.`,
        scheduledDate: nowUtc,
        dedupeKey,
        isEstimated: true,
        status: 'active',
      });
      existingKeys.add(dedupeKey);
    }
  }

  const hasLoggedToday = logs.some((l) => {
    const d = l && toUtcMidnight(l.date);
    return d && toIsoDate(d) === todayIso;
  });

  if (preferences.dailyLogReminderEnabled && !hasLoggedToday) {
    const dedupeKey = `daily_log:${todayIso}`;
    if (!existingKeys.has(dedupeKey)) {
      newlyGenerated.push({
        userId,
        type: 'daily_log',
        title: 'Daily Wellness Check-In',
        message: 'Take a gentle moment to log your mood, flow, or any symptoms today.',
        scheduledDate: nowUtc,
        dedupeKey,
        isEstimated: false,
        status: 'active',
      });
      existingKeys.add(dedupeKey);
    }
  }

  if (!mockData && userId && newlyGenerated.length > 0) {
    const { Reminder } = require('../models/Reminder');
    for (const item of newlyGenerated) {
      try {
        const created = await Reminder.create(item);
        existingReminders.unshift(created.toObject());
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
  } else if (newlyGenerated.length > 0) {
    existingReminders = [...newlyGenerated, ...existingReminders];
  }

  const activeReminders = existingReminders.filter((r) => {
    if (r.status === 'dismissed') return false;
    if (hasLoggedToday && r.dedupeKey === `daily_log:${todayIso}`) return false;
    return true;
  });

  return {
    preferences: {
      periodReminderEnabled: preferences.periodReminderEnabled,
      periodReminderDaysBefore: preferences.periodReminderDaysBefore,
      dailyLogReminderEnabled: preferences.dailyLogReminderEnabled,
      dailyLogReminderTime: preferences.dailyLogReminderTime,
    },
    periodEstimate,
    reminders: activeReminders,
  };
}

async function updateReminderPreferences({ userId, updates, mockPreferences = null } = {}) {
  const sanitized = validatePreferenceUpdates(updates);

  if (mockPreferences) {
    return { ...DEFAULT_PREFERENCES, ...mockPreferences, ...sanitized };
  }

  const { ReminderPreference } = require('../models/Reminder');
  const updated = await ReminderPreference.findOneAndUpdate(
    { userId },
    { $set: sanitized, $setOnInsert: { userId } },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  return {
    periodReminderEnabled: updated.periodReminderEnabled,
    periodReminderDaysBefore: updated.periodReminderDaysBefore,
    dailyLogReminderEnabled: updated.dailyLogReminderEnabled,
    dailyLogReminderTime: updated.dailyLogReminderTime,
  };
}

async function dismissReminder({ userId, reminderId }) {
  const { Reminder } = require('../models/Reminder');
  const updated = await Reminder.findOneAndUpdate(
    { _id: reminderId, userId },
    { $set: { status: 'dismissed' } },
    { new: true }
  ).lean();

  if (!updated) {
    const err = new Error('Reminder not found.');
    err.statusCode = 404;
    throw err;
  }

  return updated;
}

module.exports = {
  getReminders,
  updateReminderPreferences,
  dismissReminder,
  validatePreferenceUpdates,
  DEFAULT_PREFERENCES,
  PREDICTION_DISCLAIMER,
};
