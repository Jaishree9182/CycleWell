const express = require('express');
const {
  createCycle,
  getCycles,
  updateCycle,
  deleteCycle,
} = require('../controllers/cycle.controller');
const { getCycleInsights } = require('../controllers/prediction.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// All cycle endpoints are protected
router.use(protect);

router.post('/', createCycle);
router.get('/', getCycles);
router.get('/insights', getCycleInsights);
router.put('/:id', updateCycle);
router.delete('/:id', deleteCycle);

module.exports = router;
