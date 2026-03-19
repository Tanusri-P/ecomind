const express = require('express');
const router = express.Router();
const { updateAvailability, updateLocation, getStats } = require('../controllers/collectorController');
const { protect, authorize, approvedCollector } = require('../middleware/auth');
router.use(protect, authorize('collector'), approvedCollector);
router.put('/availability', updateAvailability);
router.put('/location', updateLocation);
router.get('/stats', getStats);
module.exports = router;
