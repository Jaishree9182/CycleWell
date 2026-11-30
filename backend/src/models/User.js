const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false,
    },
    cycleSettings: {
      averageCycleLength: {
        type: Number,
        default: 28,
        min: [15, 'Average cycle length must be at least 15 days'],
        max: [60, 'Average cycle length cannot exceed 60 days'],
      },
      averagePeriodLength: {
        type: Number,
        default: 5,
        min: [1, 'Average period length must be at least 1 day'],
        max: [15, 'Average period length cannot exceed 15 days'],
      },
    },
    healthPreferences: {
      conditions: {
        type: [String],
        enum: ['PCOS', 'IRREGULAR_CYCLES', 'SEVERE_PMS'],
        default: [],
      },
      preferenceStatus: {
        type: String,
        enum: ['NOT_SET', 'SELECTED', 'NONE', 'PREFER_NOT_TO_SAY'],
        default: 'NOT_SET',
      },
      updatedAt: {
        type: Date,
        default: Date.now,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving if modified
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method to compare candidate password with stored hash
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
