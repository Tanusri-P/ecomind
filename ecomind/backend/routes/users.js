const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
router.get('/leaderboard', protect, async (req, res) => {
  try {
    const users = await User.find({ role: 'user', isActive: true })
      .select('name ecoPoints level streak')
      .sort({ ecoPoints: -1 })
      .limit(20);
    res.json({ success: true, users });
  } catch(e) { res.status(500).json({ success: false, message: e.message }); }
});
module.exports = router;
