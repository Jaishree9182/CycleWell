const Cycle = require('../models/Cycle');

/**
 * Calculate difference in whole calendar days between two dates
 * @param {Date|string} d1 Start date
 * @param {Date|string} d2 End date
 * @returns {number}
 */
const diffDays = (d1, d2) => {
  const date1 = new Date(d1);
  const date2 = new Date(d2);
  const utc1 = Date.UTC(date1.getUTCFullYear(), date1.getUTCMonth(), date1.getUTCDate());
  const utc2 = Date.UTC(date2.getUTCFullYear(), date2.getUTCMonth(), date2.getUTCDate());
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
};

/**
 * Create a new cycle
 * POST /api/cycles
 */
const createCycle = async (req, res) => {
  try {
    const { startDate, periodEndDate, isOngoing = true, notes } = req.body;

    if (!startDate) {
      return res.status(400).json({
        status: 'error',
        message: 'startDate is required',
      });
    }

    const start = new Date(startDate);
    if (isNaN(start.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'startDate must be a valid date',
      });
    }

    let periodEnd = null;
    let periodLength = null;

    if (periodEndDate) {
      periodEnd = new Date(periodEndDate);
      if (isNaN(periodEnd.getTime())) {
        return res.status(400).json({
          status: 'error',
          message: 'periodEndDate must be a valid date',
        });
      }

      if (periodEnd < start) {
        return res.status(400).json({
          status: 'error',
          message: 'periodEndDate cannot be before startDate',
        });
      }

      // Inclusive bleeding period duration (e.g., Nov 1 to Nov 5 = 5 days)
      periodLength = diffDays(start, periodEnd) + 1;
    }

    // Check if user already has an ongoing cycle if attempting to create an ongoing one
    if (isOngoing) {
      const existingOngoing = await Cycle.findOne({
        userId: req.user._id,
        isOngoing: true,
      });

      if (existingOngoing) {
        return res.status(409).json({
          status: 'error',
          message: 'An active cycle is already ongoing. Please close the previous cycle before starting a new one.',
        });
      }
    }

    // Find the immediately preceding cycle to compute its cycleLength
    // A preceding cycle has startDate < current start
    const previousCycle = await Cycle.findOne({
      userId: req.user._id,
      startDate: { $lt: start },
    }).sort({ startDate: -1 });

    if (previousCycle) {
      const computedCycleLength = diffDays(previousCycle.startDate, start);
      if (computedCycleLength >= 10 && computedCycleLength <= 100) {
        previousCycle.cycleLength = computedCycleLength;
        // The day before the current cycle start is the previous cycle's end date
        const computedEndDate = new Date(start);
        computedEndDate.setUTCDate(computedEndDate.getUTCDate() - 1);
        previousCycle.endDate = computedEndDate;
        if (previousCycle.isOngoing) {
          previousCycle.isOngoing = false;
        }
        await previousCycle.save();
      }
    }

    const cycle = await Cycle.create({
      userId: req.user._id,
      startDate: start,
      periodEndDate: periodEnd,
      periodLength,
      isOngoing: Boolean(isOngoing),
      notes: notes ? String(notes).trim() : null,
    });

    return res.status(201).json({
      status: 'success',
      data: {
        cycle,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: 'error',
        message: 'An active cycle is already ongoing for this user.',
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
      message: 'Internal server error while creating cycle',
    });
  }
};

/**
 * Get cycle history for authenticated user
 * GET /api/cycles
 */
const getCycles = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };

    const [totalCycles, cycles] = await Promise.all([
      Cycle.countDocuments(filter),
      Cycle.find(filter)
        .sort({ startDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const totalPages = Math.ceil(totalCycles / limit);

    return res.status(200).json({
      status: 'success',
      results: cycles.length,
      pagination: {
        totalCycles,
        totalPages,
        currentPage: page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      data: {
        cycles,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while retrieving cycles',
    });
  }
};

/**
 * Update an existing cycle
 * PUT /api/cycles/:id
 */
const updateCycle = async (req, res) => {
  try {
    const { id } = req.params;

    const cycle = await Cycle.findOne({ _id: id, userId: req.user._id });
    if (!cycle) {
      return res.status(404).json({
        status: 'error',
        message: 'Cycle not found',
      });
    }

    const { startDate, periodEndDate, endDate, isOngoing, notes } = req.body;

    // Check updates to dates
    const newStart = startDate !== undefined ? new Date(startDate) : cycle.startDate;
    if (isNaN(newStart.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'startDate must be a valid date',
      });
    }

    let newPeriodEnd = periodEndDate !== undefined ? (periodEndDate ? new Date(periodEndDate) : null) : cycle.periodEndDate;
    if (newPeriodEnd && isNaN(newPeriodEnd.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'periodEndDate must be a valid date',
      });
    }

    if (newPeriodEnd && newPeriodEnd < newStart) {
      return res.status(400).json({
        status: 'error',
        message: 'periodEndDate cannot be before startDate',
      });
    }

    let newEnd = endDate !== undefined ? (endDate ? new Date(endDate) : null) : cycle.endDate;
    if (newEnd && isNaN(newEnd.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'endDate must be a valid date',
      });
    }

    if (newEnd && newEnd < newStart) {
      return res.status(400).json({
        status: 'error',
        message: 'endDate cannot be before startDate',
      });
    }

    // Check ongoing constraint if flipping isOngoing to true
    if (isOngoing === true && !cycle.isOngoing) {
      const existingOngoing = await Cycle.findOne({
        userId: req.user._id,
        isOngoing: true,
        _id: { $ne: cycle._id },
      });

      if (existingOngoing) {
        return res.status(409).json({
          status: 'error',
          message: 'Another cycle is already marked as ongoing',
        });
      }
    }

    // Apply allowed modifications
    cycle.startDate = newStart;
    cycle.periodEndDate = newPeriodEnd;
    cycle.endDate = newEnd;

    if (isOngoing !== undefined) {
      cycle.isOngoing = Boolean(isOngoing);
    }

    if (notes !== undefined) {
      cycle.notes = notes ? String(notes).trim() : null;
    }

    // Recalculate periodLength
    if (cycle.periodEndDate && cycle.startDate) {
      cycle.periodLength = diffDays(cycle.startDate, cycle.periodEndDate) + 1;
    } else if (periodEndDate === null) {
      cycle.periodLength = null;
    }

    // Recalculate cycleLength if consecutive cycle exists or explicit endDate exists
    const nextCycle = await Cycle.findOne({
      userId: req.user._id,
      startDate: { $gt: cycle.startDate },
      _id: { $ne: cycle._id },
    }).sort({ startDate: 1 });

    if (nextCycle) {
      const calculatedLength = diffDays(cycle.startDate, nextCycle.startDate);
      if (calculatedLength >= 10 && calculatedLength <= 100) {
        cycle.cycleLength = calculatedLength;
      }
    } else if (cycle.endDate && cycle.startDate) {
      const calculatedLength = diffDays(cycle.startDate, cycle.endDate) + 1;
      if (calculatedLength >= 10 && calculatedLength <= 100) {
        cycle.cycleLength = calculatedLength;
      }
    }

    await cycle.save();

    return res.status(200).json({
      status: 'success',
      data: {
        cycle,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: 'error',
        message: 'Another cycle is already marked as ongoing',
      });
    }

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
        message: 'Cycle not found',
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while updating cycle',
    });
  }
};

/**
 * Delete a cycle
 * DELETE /api/cycles/:id
 */
const deleteCycle = async (req, res) => {
  try {
    const { id } = req.params;

    const cycle = await Cycle.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!cycle) {
      return res.status(404).json({
        status: 'error',
        message: 'Cycle not found',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Cycle deleted successfully',
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        status: 'error',
        message: 'Cycle not found',
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while deleting cycle',
    });
  }
};

module.exports = {
  createCycle,
  getCycles,
  updateCycle,
  deleteCycle,
};
