const express = require('express');
const router = express.Router();
const { generateMonthlyReport, getReportSummary } = require('../controllers/reportsController');
const { protect } = require('../middleware/auth');
router.use(protect);
router.get('/monthly', generateMonthlyReport);
router.get('/summary', getReportSummary);
module.exports = router;
