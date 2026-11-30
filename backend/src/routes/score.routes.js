const express = require('express');
const { getScore } = require('../controllers/score.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// Score endpoints require authentication
router.use(protect);

router.get('/', getScore);

module.exports = router;
