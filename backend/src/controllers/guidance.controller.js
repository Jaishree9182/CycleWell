/**
 * Lifestyle Guidance Controller
 * Handles authenticated requests for personalized lifestyle guidance.
 */

const { generateLifestyleGuidance } = require('../services/guidance.service');

/**
 * Retrieve personalized lifestyle guidance for authenticated user
 * GET /api/guidance
 */
const getGuidance = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        status: 'error',
        message: 'Not authorized, user context is missing',
      });
    }

    const userId = req.user._id;
    const guidance = await generateLifestyleGuidance({ userId });

    return res.status(200).json({
      status: 'success',
      data: guidance,
    });
  } catch (error) {
    console.error('Error generating lifestyle guidance:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while generating lifestyle guidance',
    });
  }
};

module.exports = {
  getGuidance,
};
