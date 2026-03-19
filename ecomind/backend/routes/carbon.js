const express = require('express');
const router = express.Router();
const { logCarbon, getCarbonHistory, getCarbonStats } = require('../controllers/carbonController');
const { protect, authorize } = require('../middleware/auth');
router.use(protect, authorize('user'));
router.post('/log', logCarbon);
router.get('/history', getCarbonHistory);
router.get('/stats', getCarbonStats);
module.exports = router;
