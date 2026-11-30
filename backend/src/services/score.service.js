/**
 * Body Literacy Score Service
 * Implements CW-06A & CW-06B calculation contract and refinements.
 *
 * Measures tracking consistency, cycle completeness, physical attunement, and emotional awareness.
 * Zero penalty for cycle length variations, PCOS, irregular cycles, or missed periods.
 */

const User = require('../models/User');
const Cycle = require('../models/Cycle');
const DailyLog = require('../models/DailyLog');

const MS_PER_DAY = 86400000;

/**
 * Normalizes any valid Date object or date-like value to UTC midnight.
 * @param {Date|string|number} dateInput
 * @returns {Date|null}
 */
const toUtcMidnight = (dateInput) => {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/**
 * Calculates calendar day difference between two UTC dates.
 * @param {Date} d1 Earlier date
 * @param {Date} d2 Later date
 * @returns {number}
 */
const diffDays = (d1, d2) => {
  const utc1 = Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth(), d1.getUTCDate());
  const utc2 = Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), d2.getUTCDate());
  return Math.round((utc2 - utc1) / MS_PER_DAY);
};

/**
 * Formats a Date to YYYY-MM-DD in UTC.
 * @param {Date} d
 * @returns {string}
 */
const toIsoDateString = (d) => {
  return d.toISOString().slice(0, 10);
};

/**
 * Measures the observational richness of a daily log record.
 * Used for deterministic duplicate log resolution on the same calendar day.
 *
 * Priority / richness:
 * 1. Has non-empty notes (detailed context)
 * 2. Has symptoms or explicit symptomFree flag
 * 3. Has flow recorded (not 'none')
 * 4. Has mood recorded
 * 5. More symptoms in array
 *
 * @param {object} log
 * @returns {number}
 */
const calculateLogRichness = (log) => {
  if (!log) return 0;
  let score = 0;

  // Notes provided
  if (typeof log.notes === 'string' && log.notes.trim().length > 0) {
    score += 10;
  }

  // Symptoms or explicit symptomFree
  if (Array.isArray(log.symptoms) && log.symptoms.length > 0) {
    score += 5 + log.symptoms.length;
  } else if (log.symptomFree === true) {
    score += 5;
  }

  // Flow recorded
  if (log.flow && log.flow !== 'none') {
    score += 3;
  }

  // Mood recorded
  if (typeof log.mood === 'string' && log.mood.trim().length > 0) {
    score += 2;
  }

  return score;
};

/**
 * Checks if a cycle record is valid.
 * A valid cycle must be an object with a valid startDate.
 * Excludes corrupted or invalid cycle entries.
 *
 * @param {object} cycle
 * @returns {boolean}
 */
const isValidCycle = (cycle) => {
  if (!cycle || typeof cycle !== 'object') return false;
  const start = toUtcMidnight(cycle.startDate);
  return start !== null;
};

/**
 * Calculates the Body Literacy Score for a given user.
 * Can accept database records directly (for pure testing or external injection)
 * or fetch automatically from Mongoose models using userId.
 *
 * @param {object} params
 * @param {string|object} [params.userId]
 * @param {Date|string} [params.currentDate] Evaluation reference date (defaults to current date)
 * @param {object} [params.mockData] Injected mock data for pure unit tests
 * @param {object} [params.mockData.user]
 * @param {Array<object>} [params.mockData.cycles]
 * @param {Array<object>} [params.mockData.logs]
 * @returns {Promise<object>|object}
 */
const calculateScore = async ({ userId, currentDate = new Date(), mockData = null }) => {
  const nowUtc = toUtcMidnight(currentDate) || toUtcMidnight(new Date());

  let user = mockData ? mockData.user : null;
  let rawCycles = mockData ? mockData.cycles : null;
  let allLogs = mockData ? mockData.logs : null;

  if (!mockData) {
    if (!userId) {
      throw new Error('userId is required when mockData is not provided');
    }

    user = await User.findById(userId).select('createdAt');
    rawCycles = await Cycle.find({ userId }).sort({ startDate: -1 });
    allLogs = await DailyLog.find({ userId });
  }

  // Filter valid cycle records
  const validCycles = Array.isArray(rawCycles) ? rawCycles.filter(isValidCycle) : [];
  // Sort valid cycles descending by startDate
  validCycles.sort((a, b) => {
    const da = toUtcMidnight(a.startDate);
    const db = toUtcMidnight(b.startDate);
    return db.getTime() - da.getTime();
  });

  // 1. Determine Account Age
  let accountAgeDays = 1;
  const userCreatedAtUtc = user && user.createdAt ? toUtcMidnight(user.createdAt) : null;

  if (userCreatedAtUtc) {
    accountAgeDays = Math.max(1, diffDays(userCreatedAtUtc, nowUtc) + 1);
  } else {
    // Fallback: Check earliest valid cycle or log timestamp
    let earliestDate = nowUtc;
    if (validCycles.length > 0) {
      for (const c of validCycles) {
        const cDate = toUtcMidnight(c.createdAt || c.startDate);
        if (cDate && cDate < earliestDate) earliestDate = cDate;
      }
    }
    if (allLogs && Array.isArray(allLogs) && allLogs.length > 0) {
      for (const l of allLogs) {
        const lDate = toUtcMidnight(l.createdAt || l.date);
        if (lDate && lDate < earliestDate) earliestDate = lDate;
      }
    }
    accountAgeDays = Math.max(1, diffDays(earliestDate, nowUtc) + 1);
  }

  // 2. Rolling 30-Day Window & Deterministic Duplicate Resolution
  const windowStartUtc = new Date(nowUtc.getTime() - 29 * MS_PER_DAY);
  const deduplicatedLogsMap = new Map();

  if (allLogs && Array.isArray(allLogs)) {
    for (const log of allLogs) {
      if (!log) continue;
      const logDateUtc = toUtcMidnight(log.date);
      if (!logDateUtc) continue;

      // Exclude future-dated logs
      if (logDateUtc > nowUtc) continue;

      // Exclude logs before rolling 30-day window
      if (logDateUtc < windowStartUtc) continue;

      const dateKey = toIsoDateString(logDateUtc);

      // Deterministic deduplication: choose the record with greater observational richness
      if (!deduplicatedLogsMap.has(dateKey)) {
        deduplicatedLogsMap.set(dateKey, log);
      } else {
        const existing = deduplicatedLogsMap.get(dateKey);
        const existingRichness = calculateLogRichness(existing);
        const currentRichness = calculateLogRichness(log);

        if (currentRichness > existingRichness) {
          deduplicatedLogsMap.set(dateKey, log);
        }
      }
    }
  }

  const windowLogs = Array.from(deduplicatedLogsMap.values());
  const distinctDaysLogged = deduplicatedLogsMap.size;

  // Determine Onboarding vs Active Status
  const isAccountNew = accountAgeDays < 14;
  const hasFewLogs = distinctDaysLogged < 3;
  const status = isAccountNew || hasFewLogs ? 'onboarding' : 'active';

  // 3. Component 1: Tracking Consistency (Max 35)
  let daysExpected = 12;
  if (accountAgeDays < 30) {
    daysExpected = Math.max(3, Math.min(12, Math.ceil(accountAgeDays * 0.4)));
  }

  const consistencyRatio = Math.min(1, distinctDaysLogged / daysExpected);
  const consistencyScore = Math.round(35 * consistencyRatio);

  // 4. Component 2: Cycle Awareness & Record Completeness (Max 25)
  const totalCycles = validCycles.length;

  let cyclePresenceScore = 0;
  let periodCompletenessScore = 0;
  let cycleNotesScore = 0;
  let eligiblePeriodCyclesCount = 0;
  let completedPeriodCyclesCount = 0;

  if (totalCycles > 0) {
    cyclePresenceScore = 10;

    // Evaluate up to the 3 most recent valid cycles
    const recentCycles = validCycles.slice(0, 3);

    for (const cycle of recentCycles) {
      const cycleStartUtc = toUtcMidnight(cycle.startDate);

      // A cycle is complete when it has a valid periodEndDate or a positive periodLength
      const hasPeriodEnd = cycle.periodEndDate !== null && cycle.periodEndDate !== undefined;
      const hasPeriodLength =
        typeof cycle.periodLength === 'number' &&
        Number.isFinite(cycle.periodLength) &&
        cycle.periodLength > 0;
      const isPeriodComplete = hasPeriodEnd || hasPeriodLength;

      if (isPeriodComplete) {
        completedPeriodCyclesCount++;
        eligiblePeriodCyclesCount++;
      } else if (cycle.isOngoing && cycleStartUtc) {
        // Ongoing cycle grace rule:
        // If current ongoing cycle is on cycle day 1–7, bleeding is still underway.
        // It must NOT be penalized, and artificial points must NOT be awarded.
        // The cycle is excluded from the period completeness denominator.
        const currentCycleDay = diffDays(cycleStartUtc, nowUtc) + 1;
        if (currentCycleDay >= 1 && currentCycleDay <= 7) {
          // Grace applied: bleeding underway, exclude from denominator
          continue;
        } else {
          // Ongoing cycle past day 7 without period end: eligible and incomplete
          eligiblePeriodCyclesCount++;
        }
      } else {
        // Completed or past cycle without period end: eligible and incomplete
        eligiblePeriodCyclesCount++;
      }
    }

    if (eligiblePeriodCyclesCount > 0) {
      periodCompletenessScore = Math.round(
        10 * (completedPeriodCyclesCount / eligiblePeriodCyclesCount)
      );
    } else {
      // If all evaluated cycles were ongoing cycles within grace period (or none eligible), score is 0
      periodCompletenessScore = 0;
    }

    // Check for non-empty notes in at least one valid cycle
    const hasNotes = validCycles.some(
      (c) => typeof c.notes === 'string' && c.notes.trim().length > 0
    );
    if (hasNotes) {
      cycleNotesScore = 5;
    }
  }

  const cycleAwarenessScore = cyclePresenceScore + periodCompletenessScore + cycleNotesScore;

  // 5. Component 3: Symptom Awareness & Physical Attunement (Max 20)
  let observantLogsCount = 0;
  const totalLogsInWindow = windowLogs.length;

  if (totalLogsInWindow > 0) {
    for (const log of windowLogs) {
      const hasSymptoms = Array.isArray(log.symptoms) && log.symptoms.length > 0;
      const isSymptomFree = log.symptomFree === true;
      const hasFlow = log.flow && log.flow !== 'none';
      const hasNotes = typeof log.notes === 'string' && log.notes.trim().length > 0;

      // Any conscious physical recording counts as observant
      if (hasSymptoms || isSymptomFree || hasFlow || hasNotes) {
        observantLogsCount++;
      }
    }
  }

  const observedRatio = totalLogsInWindow > 0 ? observantLogsCount / totalLogsInWindow : 0;
  const symptomScore =
    totalLogsInWindow > 0
      ? Math.round(20 * Math.min(1, observedRatio / 0.4))
      : 0;

  // 6. Component 4: Emotional & Mind-Body Awareness (Max 20)
  let moodLogsCount = 0;
  if (totalLogsInWindow > 0) {
    for (const log of windowLogs) {
      if (log.mood && typeof log.mood === 'string' && log.mood.trim().length > 0) {
        moodLogsCount++;
      }
    }
  }

  const moodRatio = totalLogsInWindow > 0 ? moodLogsCount / totalLogsInWindow : 0;
  const emotionalScore =
    totalLogsInWindow > 0
      ? Math.round(20 * Math.min(1, moodRatio / 0.5))
      : 0;

  // 7. Total Score & Clamping (Strictly 0–100)
  const rawTotalScore = consistencyScore + cycleAwarenessScore + symptomScore + emotionalScore;
  const totalScore = Math.max(0, Math.min(100, rawTotalScore));

  // 8. Literacy Tier Determination
  let tier = '';
  if (status === 'onboarding') {
    tier = 'New Explorer (Establishing Baseline)';
  } else if (totalScore >= 85) {
    tier = 'Body Literacy Master';
  } else if (totalScore >= 60) {
    tier = 'Cycle Attuned';
  } else if (totalScore >= 30) {
    tier = 'Mindful Tracker';
  } else {
    tier = 'Budding Observer';
  }

  // 9. Recommendation Selection Engine
  let recommendation = { key: '', text: '' };

  if (totalCycles === 0) {
    // Explicit Exception: Zero recorded cycles
    recommendation = {
      key: 'cycle_zero',
      text: 'Log the start date of your current or most recent period to establish your cycle foundation.',
    };
  } else if (status === 'active' && totalScore >= 85) {
    // Approved CW-06A Mastery Rule: Active user with score >= 85
    recommendation = {
      key: 'mastery',
      text: 'Exceptional body awareness! You have built a detailed and reliable personal record of your body’s signals.',
    };
  } else {
    // Compute deficit ratios
    const deficits = [
      {
        key: 'consistency',
        deficit: (35 - consistencyScore) / 35,
        priority: 1,
      },
      {
        key: 'cycle',
        deficit: (25 - cycleAwarenessScore) / 25,
        priority: 2,
      },
      {
        key: 'symptoms',
        deficit: (20 - symptomScore) / 20,
        priority: 3,
      },
      {
        key: 'mood',
        deficit: (20 - emotionalScore) / 20,
        priority: 4,
      },
    ];

    // Sort by largest deficit ratio, break ties with priority order (consistency > cycle > symptoms > mood)
    deficits.sort((a, b) => {
      if (Math.abs(b.deficit - a.deficit) > 0.0001) {
        return b.deficit - a.deficit;
      }
      return a.priority - b.priority;
    });

    const chosen = deficits[0];

    if (chosen.key === 'consistency') {
      recommendation = {
        key: 'consistency',
        text: 'Checking in 2 to 3 times a week helps build a consistent reflection of your unique rhythms over time.',
      };
    } else if (chosen.key === 'cycle') {
      // Recommendation specificity:
      // 1. If eligible period records are incomplete -> recommend period end
      // 2. If period completeness is complete (or no eligible period records) AND notes are missing -> recommend notes
      // 3. Fallback: only recommend period end if period completeness was actually incomplete; otherwise notes
      const isPeriodMissing = eligiblePeriodCyclesCount > 0 && periodCompletenessScore < 10;
      const isNotesMissing = cycleNotesScore < 5;

      if (isPeriodMissing) {
        recommendation = {
          key: 'cycle_period',
          text: 'When your period concludes, recording your period end date helps capture your exact bleeding duration.',
        };
      } else if (isNotesMissing) {
        recommendation = {
          key: 'cycle_notes',
          text: 'Try adding a brief note to your cycle record to capture lifestyle shifts, energy, or observations.',
        };
      } else {
        // Neither period end nor notes are missing; cycle awareness has no deficit
        // Fallback to consistency or general habit reinforcement
        recommendation = {
          key: 'consistency',
          text: 'Checking in 2 to 3 times a week helps build a consistent reflection of your unique rhythms over time.',
        };
      }
    } else if (chosen.key === 'symptoms') {
      recommendation = {
        key: 'symptoms',
        text: 'When you check in, notice physical signals like energy, cramps, or mark yourself as symptom-free.',
      };
    } else {
      recommendation = {
        key: 'mood',
        text: 'Try pairing your check-in with a mood selection to observe how emotional patterns shift across your cycle.',
      };
    }
  }

  return {
    score: totalScore,
    status,
    tier,
    evaluatedDays: 30,
    breakdown: {
      consistency: {
        score: consistencyScore,
        max: 35,
        daysLogged: distinctDaysLogged,
        daysExpected,
        ratio: Number(consistencyRatio.toFixed(2)),
      },
      cycleAwareness: {
        score: cycleAwarenessScore,
        max: 25,
        hasCycle: totalCycles > 0,
        periodCompletenessScore,
        notesScore: cycleNotesScore,
      },
      symptomAwareness: {
        score: symptomScore,
        max: 20,
        observedRatio: Number(observedRatio.toFixed(2)),
        targetRatio: 0.4,
      },
      emotionalAwareness: {
        score: emotionalScore,
        max: 20,
        moodRatio: Number(moodRatio.toFixed(2)),
        targetRatio: 0.5,
      },
    },
    recommendation,
  };
};

module.exports = {
  calculateScore,
  isValidCycle,
  calculateLogRichness,
  toUtcMidnight,
  diffDays,
};
