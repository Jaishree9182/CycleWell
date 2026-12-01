/**
 * Smart Reminders Controller (CW-13)
 */

const {
  getReminders,
  updateReminderPreferences,
  dismissReminder,
} = require('../services/reminder.service');

const getUserReminders = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ status: 'error', message: 'Not authorized' });
    }

    const data = await getReminders({ userId: req.user._id });
    return res.status(200).json({ status: 'success', data });
  } catch (error) {
    console.error('Error fetching reminders:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while fetching reminders',
    });
  }
};

const updateUserReminderPreferences = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ status: 'error', message: 'Not authorized' });
    }

    const preferences = await updateReminderPreferences({
      userId: req.user._id,
      updates: req.body,
    });

    return res.status(200).json({
      status: 'success',
      data: { preferences },
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ status: 'error', message: error.message });
    }

    console.error('Error updating reminder preferences:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while updating reminder preferences',
    });
  }
};

const dismissUserReminder = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ status: 'error', message: 'Not authorized' });
    }

    const reminderId = req.params?.id;
    if (typeof reminderId !== 'string' || !/^[a-fA-F0-9]{24}$/.test(reminderId)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid reminder ID format',
      });
    }

    const reminder = await dismissReminder({
      userId: req.user._id,
      reminderId,
    });

    return res.status(200).json({
      status: 'success',
      data: { reminder },
    });
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ status: 'error', message: error.message });
    }

    console.error('Error dismissing reminder:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while dismissing reminder',
    });
  }
};

module.exports = {
  getUserReminders,
  updateUserReminderPreferences,
  dismissUserReminder,
};
