/**
 * Doctor Reports Controller (CW-15)
 */

const { generateDoctorReport } = require('../services/report.service');

const getDoctorReport = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ status: 'error', message: 'Not authorized' });
    }

    const { startDate, endDate } = req.query || {};
    const report = await generateDoctorReport({
      userId: req.user._id,
      startDate,
      endDate,
    });

    return res.status(200).json({
      status: 'success',
      data: report,
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({
        status: 'error',
        message: error.message,
      });
    }

    console.error('Error generating doctor report:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while generating report',
    });
  }
};

module.exports = {
  getDoctorReport,
};
