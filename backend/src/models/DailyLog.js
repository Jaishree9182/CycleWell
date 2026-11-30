const mongoose = require('mongoose');

const dailyLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Daily log must belong to a user'],
      index: true,
    },
    cycleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cycle',
      default: null,
    },
    date: {
      type: Date,
      required: [true, 'Log date is required'],
    },
    flow: {
      type: String,
      enum: {
        values: ['none', 'spotting', 'light', 'medium', 'heavy'],
        message: '{VALUE} is not a valid flow level',
      },
      default: 'none',
    },
    symptoms: [
      {
        type: String,
        enum: {
          values: [
            'cramps',
            'headache',
            'bloating',
            'fatigue',
            'acne',
            'backache',
            'breast_tenderness',
            'nausea',
            'insomnia',
          ],
          message: '{VALUE} is not a valid symptom',
        },
      },
    ],
    symptomFree: {
      type: Boolean,
      default: false,
    },
    mood: {
      type: String,
      enum: {
        values: [
          'happy',
          'calm',
          'sensitive',
          'sad',
          'irritable',
          'anxious',
          'energetic',
          'tired',
        ],
        message: '{VALUE} is not a valid mood',
      },
      default: null,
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

// Normalize date to UTC midnight before validation
dailyLogSchema.pre('validate', function () {
  if (this.date) {
    const d = new Date(this.date);
    this.date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
});

// Unique compound index: one log per user per day
dailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

// Compound index for date-range queries
dailyLogSchema.index({ userId: 1, date: -1 });

const DailyLog = mongoose.model('DailyLog', dailyLogSchema);

module.exports = DailyLog;
