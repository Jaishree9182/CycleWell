const mongoose = require('mongoose');

const cycleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Cycle must belong to a user'],
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    periodEndDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    cycleLength: {
      type: Number,
      min: [10, 'Cycle length must be at least 10 days'],
      max: [100, 'Cycle length cannot exceed 100 days'],
      default: null,
    },
    periodLength: {
      type: Number,
      min: [1, 'Period length must be at least 1 day'],
      max: [20, 'Period length cannot exceed 20 days'],
      default: null,
    },
    isOngoing: {
      type: Boolean,
      default: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying recent cycles ordered by start date
cycleSchema.index({ userId: 1, startDate: -1 });

// Partial unique index: ensures only one ongoing cycle per user
cycleSchema.index(
  { userId: 1, isOngoing: 1 },
  {
    unique: true,
    partialFilterExpression: { isOngoing: true },
  }
);

const Cycle = mongoose.model('Cycle', cycleSchema);

module.exports = Cycle;
