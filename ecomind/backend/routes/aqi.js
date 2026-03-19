const express = require('express');
const router = express.Router();
const { getAQIByCity, getAQIByGeo } = require('../controllers/aqiController');
const { protect } = require('../middleware/auth');
router.use(protect);
router.get('/city/:city', getAQIByCity);
router.get('/geo', getAQIByGeo);
module.exports = router;
