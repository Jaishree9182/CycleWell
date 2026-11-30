const DailyLog = require('../models/DailyLog');
const Cycle = require('../models/Cycle');

/**
 * Normalize any valid date or ISO string to UTC midnight
 * @param {Date|string} inputDate
 * @returns {Date}
 */
const toUtcMidnight = (inputDate) => {
  const d = new Date(inputDate);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/**
 * Create or upsert a daily log
 * POST /api/logs
 */
const upsertDailyLog = async (req, res) => {
  try {
    const { date, flow, symptoms, symptomFree, mood, notes, cycleId } = req.body;

    if (!date) {
      return res.status(400).json({
        status: 'error',
        message: 'date is required',
      });
    }

    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'date must be a valid date',
      });
    }

    // Mutual exclusion validation: symptomFree cannot be true when symptoms are selected
    const effectiveSymptomFree = Boolean(symptomFree);
    if (effectiveSymptomFree && Array.isArray(symptoms) && symptoms.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'symptomFree cannot be true when symptoms are selected.',
      });
    }

    const normalizedDate = toUtcMidnight(parsedDate);

    // If cycleId provided, verify it belongs to this user
    let validatedCycleId = null;
    if (cycleId) {
      const cycle = await Cycle.findOne({ _id: cycleId, userId: req.user._id });
      if (!cycle) {
        return res.status(404).json({
          status: 'error',
          message: 'Referenced cycle not found',
        });
      }
      validatedCycleId = cycle._id;
    }

    // Check if a document already exists for this user and normalized date
    const existingLog = await DailyLog.findOne({
      userId: req.user._id,
      date: normalizedDate,
    });

    const isUpdate = Boolean(existingLog);

    const updateData = {
      userId: req.user._id,
      date: normalizedDate,
    };

    if (flow !== undefined) updateData.flow = flow;
    if (symptoms !== undefined) updateData.symptoms = symptoms;
    if (symptomFree !== undefined) {
      updateData.symptomFree = Boolean(symptomFree);
    } else if (!isUpdate) {
      updateData.symptomFree = false;
    }
    if (mood !== undefined) updateData.mood = mood;
    if (notes !== undefined) updateData.notes = notes ? String(notes).trim() : null;
    if (cycleId !== undefined) updateData.cycleId = validatedCycleId;

    // Use atomic findOneAndUpdate with upsert: true and runValidators: true
    const dailyLog = await DailyLog.findOneAndUpdate(
      {
        userId: req.user._id,
        date: normalizedDate,
      },
      { $set: updateData },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(isUpdate ? 200 : 201).json({
      status: 'success',
      data: {
        dailyLog,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: 'error',
        message: 'A log entry already exists for this date',
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        status: 'error',
        message: messages.join(', '),
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while saving daily log',
    });
  }
};

/**
 * Retrieve daily logs by date range
 * GET /api/logs?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 */
const getDailyLogs = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        status: 'error',
        message: 'startDate and endDate query parameters are required',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'startDate and endDate must be valid dates',
      });
    }

    const utcStart = toUtcMidnight(start);
    const utcEnd = toUtcMidnight(end);

    if (utcStart > utcEnd) {
      return res.status(400).json({
        status: 'error',
        message: 'startDate cannot be after endDate',
      });
    }

    const logs = await DailyLog.find({
      userId: req.user._id,
      date: {
        $gte: utcStart,
        $lte: utcEnd,
      },
    }).sort({ date: 1 });

    return res.status(200).json({
      status: 'success',
      results: logs.length,
      data: {
        dailyLogs: logs,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while retrieving daily logs',
    });
  }
};

/**
 * Update an existing daily log by ID
 * PUT /api/logs/:id
 */
const updateDailyLog = async (req, res) => {
  try {
    const { id } = req.params;

    const log = await DailyLog.findOne({ _id: id, userId: req.user._id });
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Daily log not found',
      });
    }

    const { flow, symptoms, symptomFree, mood, notes } = req.body;

    // Determine final symptoms and final symptomFree state to validate mutual exclusion
    const finalSymptomFree = symptomFree !== undefined ? Boolean(symptomFree) : Boolean(log.symptomFree);
    const finalSymptoms = symptoms !== undefined ? symptoms : log.symptoms;

    if (finalSymptomFree && Array.isArray(finalSymptoms) && finalSymptoms.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'symptomFree cannot be true when symptoms are selected.',
      });
    }

    if (flow !== undefined) log.flow = flow;
    if (symptoms !== undefined) log.symptoms = symptoms;
    if (symptomFree !== undefined) log.symptomFree = Boolean(symptomFree);
    if (mood !== undefined) log.mood = mood;
    if (notes !== undefined) log.notes = notes ? String(notes).trim() : null;

    await log.save();

    return res.status(200).json({
      status: 'success',
      data: {
        dailyLog: log,
      },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        status: 'error',
        message: messages.join(', '),
      });
    }

    if (error.name === 'CastError') {
      return res.status(404).json({
        status: 'error',
        message: 'Daily log not found',
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while updating daily log',
    });
  }
};

/**
 * Delete a daily log by ID
 * DELETE /api/logs/:id
 */
const deleteDailyLog = async (req, res) => {
  try {
    const { id } = req.params;

    const log = await DailyLog.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Daily log not found',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Daily log deleted successfully',
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        status: 'error',
        message: 'Daily log not found',
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while deleting daily log',
    });
  }
};

module.exports = {
  upsertDailyLog,
  getDailyLogs,
  updateDailyLog,
  deleteDailyLog,
};
