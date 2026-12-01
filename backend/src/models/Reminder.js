const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reminder must belong to a user'],
      index: true,
    },
    type: {
      type: String,
      enum: ['period_estimate', 'daily_log'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    dedupeKey: {
      type: String,
      required: true,
    },
    isEstimated: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['active', 'dismissed'],
      default: 'active',
    },
  },
  { timestamps: true }
);

reminderSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true });

const reminderPreferenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    periodReminderEnabled: {
      type: Boolean,
      default: true,
    },
    periodReminderDaysBefore: {
      type: Number,
      default: 2,
      min: 1,
      max: 7,
    },
    dailyLogReminderEnabled: {
      type: Boolean,
      default: true,
    },
    dailyLogReminderTime: {
      type: String,
      default: '20:00',
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM format'],
    },
  },
  { timestamps: true }
);

const Reminder = mongoose.model('Reminder', reminderSchema);
const ReminderPreference = mongoose.model('ReminderPreference', reminderPreferenceSchema);

module.exports = {
  Reminder,
  ReminderPreference,
};
