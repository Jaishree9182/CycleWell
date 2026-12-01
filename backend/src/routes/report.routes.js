const express = require('express');
const { getDoctorReport } = require('../controllers/report.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);
router.get('/', getDoctorReport);

module.exports = router;
