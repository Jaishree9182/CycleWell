/**
 * Body Literacy Score Controller
 * Handles requests for calculating and retrieving user Body Literacy Scores.
 */

const { calculateScore } = require('../services/score.service');

/**
 * Retrieve Body Literacy Score for authenticated user
 * GET /api/score
 */
const getScore = async (req, res) => {
  try {
    const userId = req.user._id;

    const result = await calculateScore({ userId });

    return res.status(200).json({
      status: 'success',
      data: {
        score: result.score,
        status: result.status,
        tier: result.tier,
        evaluatedDays: result.evaluatedDays,
        breakdown: result.breakdown,
        recommendation: result.recommendation,
      },
    });
  } catch (error) {
    // Log error internally without exposing details or stack traces to client
    console.error('Error calculating Body Literacy Score:', error.message);

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while calculating Body Literacy Score',
    });
  }
};

module.exports = {
  getScore,
};
