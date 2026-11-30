const User = require('../models/User');

const VALID_CONDITIONS = ['PCOS', 'IRREGULAR_CYCLES', 'SEVERE_PMS'];
const VALID_STATUSES = ['NOT_SET', 'SELECTED', 'NONE', 'PREFER_NOT_TO_SAY'];

const DEFAULT_HEALTH_PREFERENCES = {
  conditions: [],
  preferenceStatus: 'NOT_SET',
};

/**
 * Get authenticated user's condition / health preferences
 * GET /api/conditions
 */
const getConditionPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('healthPreferences');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found',
      });
    }

    const preferences = user.healthPreferences || DEFAULT_HEALTH_PREFERENCES;

    return res.status(200).json({
      status: 'success',
      data: {
        healthPreferences: {
          conditions: preferences.conditions || [],
          preferenceStatus: preferences.preferenceStatus || 'NOT_SET',
          updatedAt: preferences.updatedAt || user.updatedAt,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve condition preferences',
    });
  }
};

/**
 * Update authenticated user's condition / health preferences
 * PUT /api/conditions
 */
const updateConditionPreferences = async (req, res) => {
  try {
    const { conditions, preferenceStatus } = req.body;

    // Validate preferenceStatus
    if (!preferenceStatus || typeof preferenceStatus !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'preferenceStatus is required and must be a string',
      });
    }

    if (!VALID_STATUSES.includes(preferenceStatus)) {
      return res.status(400).json({
        status: 'error',
        message: `Invalid preferenceStatus: ${preferenceStatus}. Allowed values are: ${VALID_STATUSES.join(', ')}`,
      });
    }

    // Validate conditions array
    if (conditions !== undefined && !Array.isArray(conditions)) {
      return res.status(400).json({
        status: 'error',
        message: 'conditions must be an array of strings',
      });
    }

    const conditionsArray = conditions || [];

    // Check for non-string entries or invalid enum values
    for (const cond of conditionsArray) {
      if (typeof cond !== 'string' || !VALID_CONDITIONS.includes(cond)) {
        return res.status(400).json({
          status: 'error',
          message: `Invalid condition value: ${cond}. Allowed values are: ${VALID_CONDITIONS.join(', ')}`,
        });
      }
    }

    // Check for duplicates
    const uniqueConditions = new Set(conditionsArray);
    if (uniqueConditions.size !== conditionsArray.length) {
      return res.status(400).json({
        status: 'error',
        message: 'Duplicate conditions are not allowed',
      });
    }

    // Mutual exclusivity / consistency validation
    if (preferenceStatus === 'NONE' || preferenceStatus === 'PREFER_NOT_TO_SAY') {
      if (conditionsArray.length > 0) {
        return res.status(400).json({
          status: 'error',
          message: `Conditions array must be empty when preferenceStatus is ${preferenceStatus}`,
        });
      }
    } else if (preferenceStatus === 'SELECTED') {
      if (conditionsArray.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'At least one condition must be selected when preferenceStatus is SELECTED',
        });
      }
    } else if (preferenceStatus === 'NOT_SET') {
      if (conditionsArray.length > 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Conditions array must be empty when preferenceStatus is NOT_SET',
        });
      }
    }

    // Update user using req.user._id only (never body._id)
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found',
      });
    }

    const updatedHealthPreferences = {
      conditions: conditionsArray,
      preferenceStatus,
      updatedAt: new Date(),
    };

    user.healthPreferences = updatedHealthPreferences;
    await user.save();

    return res.status(200).json({
      status: 'success',
      data: {
        healthPreferences: user.healthPreferences,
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

    return res.status(500).json({
      status: 'error',
      message: 'Failed to update condition preferences',
    });
  }
};

module.exports = {
  getConditionPreferences,
  updateConditionPreferences,
  VALID_CONDITIONS,
  VALID_STATUSES,
};
