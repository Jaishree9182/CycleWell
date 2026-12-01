/**
 * Cycle Prediction & Insights Controller (CW-17 – Phase 2)
 * Exposes cycle prediction, summary stats, and non-diagnostic anomaly detection
 * for the authenticated user without modifying existing /api/cycles endpoints.
 */

const User = require('../models/User');
const Cycle = require('../models/Cycle');
const DailyLog = require('../models/DailyLog');
const { analyzeCycleIntelligence } = require('../services/prediction.service');

const MS_PER_DAY = 86400000;
const CYCLE_HISTORY_LIMIT = 24;
const LOG_LOOKBACK_DAYS = 120;

function toUtcMidnight(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Retrieve personalized cycle predictions and anomaly alerts for the authenticated user
 * GET /api/cycles/insights
 */
const getCycleInsights = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        status: 'error',
        message: 'Not authorized, user context is missing',
      });
    }

    const userId = req.user._id;
    const nowUtc = toUtcMidnight(new Date());
    const lookbackUtc = new Date(nowUtc.getTime() - LOG_LOOKBACK_DAYS * MS_PER_DAY);

    const [dbUser, dbCycles, dbLogs] = await Promise.all([
      User.findById(userId).select('cycleSettings healthPreferences').lean(),
      Cycle.find({ userId })
        .sort({ startDate: -1 })
        .limit(CYCLE_HISTORY_LIMIT)
        .lean(),
      DailyLog.find({
        userId,
        date: { $gte: lookbackUtc, $lte: nowUtc },
      })
        .sort({ date: -1 })
        .lean(),
    ]);

    const safeCycles = Array.isArray(dbCycles) ? dbCycles : [];
    const safeLogs = Array.isArray(dbLogs) ? dbLogs : [];
    const safeUser = dbUser
      ? {
          cycleSettings: dbUser.cycleSettings || {},
          healthPreferences: dbUser.healthPreferences || {},
        }
      : {};

    const activeCycle =
      safeCycles.find((c) => c && typeof c === 'object' && c.isOngoing === true) ||
      null;

    const { prediction, anomalies, disclaimer } = await analyzeCycleIntelligence({
      userId,
      currentDate: nowUtc,
      mockData: {
        user: safeUser,
        cycles: safeCycles,
        logs: safeLogs,
      },
    });

    const stats = prediction?.historyStats || {};
    const summaryStats = {
      totalRecordedCycles: safeCycles.length,
      analyzedIntervals: stats.analyzedIntervals ?? 0,
      averageCycleLength: stats.arithmeticAverage ?? null,
      weightedCycleLength: stats.weightedAverage ?? null,
      minCycleLength: stats.minLength ?? null,
      maxCycleLength: stats.maxLength ?? null,
      variabilityRange: stats.variabilityRange ?? null,
      recentLogCount: safeLogs.length,
      hasActiveCycle: Boolean(activeCycle),
      activeCycleStartDate: activeCycle?.startDate
        ? new Date(activeCycle.startDate).toISOString().slice(0, 10)
        : null,
    };

    return res.status(200).json({
      success: true,
      prediction,
      anomalies,
      summaryStats,
      disclaimer,
    });
  } catch (error) {
    console.error('Error generating cycle insights:', error.message);
    return res.status(500).json({
      success: false,
      status: 'error',
      message: 'Internal server error while generating cycle insights',
    });
  }
};

module.exports = {
  getCycleInsights,
};
