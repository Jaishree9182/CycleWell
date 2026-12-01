const express = require('express');
const {
  getUserReminders,
  updateUserReminderPreferences,
  dismissUserReminder,
} = require('../controllers/reminder.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/', getUserReminders);
router.put('/preferences', updateUserReminderPreferences);
router.patch('/:id/dismiss', dismissUserReminder);

module.exports = router;
