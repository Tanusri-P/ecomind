const User = require('../models/User');
const WasteRequest = require('../models/WasteRequest');

// @desc Update collector availability & location
// @route PUT /api/collector/availability
exports.updateAvailability = async (req, res) => {
  try {
    const { isAvailable, coordinates } = req.body;
    const update = { 'collectorInfo.isAvailable': isAvailable };
    if (coordinates) {
      update.location = { type: 'Point', coordinates };
    }
    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true }).select('-password');
    const io = req.app.get('io');
    if (io) {
      io.emit('collector_availability_update', { collectorId: req.user._id, isAvailable, coordinates });
    }
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Update collector live location
// @route PUT /api/collector/location
exports.updateLocation = async (req, res) => {
  try {
    const { coordinates, requestId } = req.body;
    await User.findByIdAndUpdate(req.user._id, {
      location: { type: 'Point', coordinates }
    });

    if (requestId) {
      const request = await WasteRequest.findByIdAndUpdate(requestId, {
        collectorLocation: { type: 'Point', coordinates }
      }, { new: true });

      const io = req.app.get('io');
      if (io && request) {
        io.to(`user_${request.user}`).emit('collector_location_update', {
          requestId,
          coordinates,
          collectorId: req.user._id
        });
      }
    }

    res.json({ success: true, message: 'Location updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get collector stats
// @route GET /api/collector/stats
exports.getStats = async (req, res) => {
  try {
    const [totalAccepted, completed, rejected, pending] = await Promise.all([
      WasteRequest.countDocuments({ collector: req.user._id }),
      WasteRequest.countDocuments({ collector: req.user._id, status: 'completed' }),
      WasteRequest.countDocuments({ collector: req.user._id, status: 'rejected' }),
      WasteRequest.countDocuments({ collector: req.user._id, status: { $in: ['accepted', 'on_the_way'] } })
    ]);

    const recentRequests = await WasteRequest.find({ collector: req.user._id })
      .populate('user', 'name phone')
      .sort({ updatedAt: -1 })
      .limit(5);

    const user = await User.findById(req.user._id).select('collectorInfo name');
    res.json({
      success: true,
      stats: { totalAccepted, completed, rejected, pending, rating: user.collectorInfo.rating },
      recentRequests
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
