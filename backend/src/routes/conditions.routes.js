const express = require('express');
const {
  getConditionPreferences,
  updateConditionPreferences,
} = require('../controllers/conditions.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// Both routes are protected by authMiddleware
router.get('/', protect, getConditionPreferences);
router.put('/', protect, updateConditionPreferences);

module.exports = router;
