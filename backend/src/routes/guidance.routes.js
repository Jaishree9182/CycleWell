const express = require('express');
const { getGuidance } = require('../controllers/guidance.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// Guidance endpoints require authentication
router.use(protect);

router.get('/', getGuidance);

module.exports = router;
