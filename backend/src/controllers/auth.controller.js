const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'cyclewell_fallback_dev_secret';
const JWT_EXPIRES_IN = '7d';

/**
 * Generate a signed JWT token
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {string}
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

/**
 * Register a new user
 * POST /api/auth/register
 */
const register = async (req, res) => {
  try {
    const { name, email, password, cycleSettings } = req.body;

    // Explicit field validation
    if (!name || !email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Name, email, and password are required',
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 6 characters long',
      });
    }

    // Check for existing user
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists',
      });
    }

    // Prepare cycle settings if provided
    const newUserData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    };

    if (cycleSettings && typeof cycleSettings === 'object') {
      newUserData.cycleSettings = {};
      if (cycleSettings.averageCycleLength !== undefined) {
        newUserData.cycleSettings.averageCycleLength = Number(cycleSettings.averageCycleLength);
      }
      if (cycleSettings.averagePeriodLength !== undefined) {
        newUserData.cycleSettings.averagePeriodLength = Number(cycleSettings.averagePeriodLength);
      }
    }

    const user = await User.create(newUserData);

    const token = generateToken(user._id);

    // Return response without password
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      cycleSettings: user.cycleSettings,
      healthPreferences: user.healthPreferences || {
        conditions: [],
        preferenceStatus: 'NOT_SET',
      },
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return res.status(201).json({
      status: 'success',
      data: {
        user: userResponse,
        token,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists',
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
      message: 'Internal server error',
    });
  }
};

/**
 * Login an existing user
 * POST /api/auth/login
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password are required',
      });
    }

    // Explicitly select password for comparison
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
    }

    const token = generateToken(user._id);

    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      cycleSettings: user.cycleSettings,
      healthPreferences: user.healthPreferences || {
        conditions: [],
        preferenceStatus: 'NOT_SET',
      },
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return res.status(200).json({
      status: 'success',
      data: {
        user: userResponse,
        token,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error',
    });
  }
};

/**
 * Get authenticated user profile
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  try {
    // req.user is populated by authMiddleware
    return res.status(200).json({
      status: 'success',
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error',
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  generateToken,
};
