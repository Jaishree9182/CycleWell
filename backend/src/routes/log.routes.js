const express = require('express');
const {
  upsertDailyLog,
  getDailyLogs,
  updateDailyLog,
  deleteDailyLog,
} = require('../controllers/log.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// All daily log endpoints are protected
router.use(protect);

router.post('/', upsertDailyLog);
router.get('/', getDailyLogs);
router.put('/:id', updateDailyLog);
router.delete('/:id', deleteDailyLog);

module.exports = router;
