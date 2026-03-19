const WasteRequest = require('../models/WasteRequest');
const User = require('../models/User');
const GameState = require('../models/GameState');
const { createNotification } = require('../utils/notifications');
const { awardPoints } = require('../utils/gamification');

// @desc Create waste pickup request
// @route POST /api/waste/request
exports.createRequest = async (req, res) => {
  try {
    const {
      wasteType, wasteTypes, quantity, description,
      scheduledDate, scheduledTimeSlot, pickupAddress,
      coordinates, estimatedWeight
    } = req.body;

    const request = await WasteRequest.create({
      user: req.user._id,
      wasteType,
      wasteTypes: wasteTypes || [wasteType],
      quantity,
      description,
      scheduledDate: new Date(scheduledDate),
      scheduledTimeSlot,
      pickupAddress,
      location: {
        type: 'Point',
        coordinates: coordinates || [0, 0]
      },
      estimatedWeight,
      statusHistory: [{ status: 'pending', note: 'Request created by user' }]
    });

    // Notify nearby collectors
    const collectors = await User.find({
      role: 'collector',
      isApproved: true,
      isActive: true,
      'collectorInfo.isAvailable': true
    });

    const io = req.app.get('io');
    for (const collector of collectors) {
      await createNotification({
        recipient: collector._id,
        sender: req.user._id,
        type: 'pickup_new_request',
        title: 'New Pickup Request Nearby',
        message: `A new ${wasteType} waste pickup has been requested at ${pickupAddress}`,
        data: { requestId: request._id }
      });
      if (io) {
        io.to(`user_${collector._id}`).emit('new_pickup_request', {
          requestId: request._id,
          wasteType,
          pickupAddress,
          scheduledDate
        });
      }
    }

    await request.populate('user', 'name email phone');
    res.status(201).json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get user's requests
// @route GET /api/waste/my-requests
exports.getMyRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const requests = await WasteRequest.find(filter)
      .populate('collector', 'name phone collectorInfo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await WasteRequest.countDocuments(filter);
    res.json({ success: true, requests, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get all pending requests (for collectors)
// @route GET /api/waste/available
exports.getAvailableRequests = async (req, res) => {
  try {
    const { lat, lng, maxDistance = 50000, wasteType } = req.query; // maxDistance in meters

    let filter = { status: 'pending' };
    if (wasteType) filter.wasteType = wasteType;

    let query = WasteRequest.find(filter);

    // Geo-query if coordinates provided
    if (lat && lng) {
      query = WasteRequest.find({
        ...filter,
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
            $maxDistance: parseInt(maxDistance)
          }
        }
      });
    }

    const requests = await query
      .populate('user', 'name phone address')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Accept pickup request
// @route PUT /api/waste/:id/accept
exports.acceptRequest = async (req, res) => {
  try {
    const request = await WasteRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    request.collector = req.user._id;
    request.status = 'accepted';
    request.statusHistory.push({ status: 'accepted', note: 'Accepted by collector' });
    await request.save();

    await createNotification({
      recipient: request.user,
      sender: req.user._id,
      type: 'pickup_accepted',
      title: 'Pickup Request Accepted!',
      message: `Your waste pickup request has been accepted by ${req.user.name}`,
      data: { requestId: request._id }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${request.user}`).emit('request_status_update', {
        requestId: request._id,
        status: 'accepted',
        collectorName: req.user.name
      });
    }

    await request.populate(['user', 'collector']);
    res.json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Update request status (collector)
// @route PUT /api/waste/:id/status
exports.updateStatus = async (req, res) => {
  try {
    const { status, collectorLocation, actualWeight } = req.body;
    const request = await WasteRequest.findById(req.params.id);

    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.collector?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const validTransitions = {
      accepted: ['on_the_way', 'cancelled'],
      on_the_way: ['completed', 'cancelled'],
    };

    if (!validTransitions[request.status]?.includes(status)) {
      return res.status(400).json({ success: false, message: `Cannot transition from ${request.status} to ${status}` });
    }

    request.status = status;
    if (collectorLocation) {
      request.collectorLocation = { type: 'Point', coordinates: collectorLocation };
    }
    if (actualWeight) request.actualWeight = actualWeight;
    request.statusHistory.push({ status, note: `Status updated to ${status}` });

    // If completed, award points
    if (status === 'completed') {
      const points = 100;
      request.ecoPointsAwarded = points;
      await awardPoints(request.user, points, 'waste_pickup', req.app.get('io'));

      // Update game state
      const gameState = await GameState.findOne({ user: request.user });
      if (gameState) {
        gameState.environment.trashCount = Math.max(0, gameState.environment.trashCount - 1);
        gameState.environment.pollutionLevel = Math.max(0, gameState.environment.pollutionLevel - 5);
        gameState.stats.totalTrashRemoved += 1;
        await gameState.save();
      }

      // Update collector stats
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { 'collectorInfo.completedPickups': 1 }
      });

      await createNotification({
        recipient: request.user,
        type: 'pickup_completed',
        title: 'Pickup Completed! 🎉',
        message: `Your waste pickup is done. You earned ${points} eco points!`,
        data: { requestId: request._id, pointsEarned: points }
      });
    } else {
      const notifType = status === 'on_the_way' ? 'pickup_on_way' : 'pickup_rejected';
      await createNotification({
        recipient: request.user,
        type: notifType,
        title: `Pickup ${status === 'on_the_way' ? 'On The Way!' : 'Cancelled'}`,
        message: status === 'on_the_way' ? 'The collector is heading to you' : 'Pickup was cancelled',
        data: { requestId: request._id }
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${request.user}`).emit('request_status_update', {
        requestId: request._id,
        status,
        collectorLocation: collectorLocation || null
      });
    }

    await request.populate(['user', 'collector']);
    res.json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Rate completed pickup
// @route PUT /api/waste/:id/rate
exports.ratePickup = async (req, res) => {
  try {
    const { rating, feedback } = req.body;
    const request = await WasteRequest.findOne({ _id: req.params.id, user: req.user._id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only rate completed pickups' });
    }

    request.rating = rating;
    request.feedback = feedback;
    await request.save();

    // Update collector's average rating
    if (request.collector) {
      const collector = await User.findById(request.collector);
      const totalRatings = collector.collectorInfo.totalRatings + 1;
      const newRating = ((collector.collectorInfo.rating * collector.collectorInfo.totalRatings) + rating) / totalRatings;
      collector.collectorInfo.rating = Math.round(newRating * 10) / 10;
      collector.collectorInfo.totalRatings = totalRatings;
      await collector.save();
    }

    res.json({ success: true, message: 'Rating submitted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get collector's requests
// @route GET /api/waste/collector-requests
exports.getCollectorRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { collector: req.user._id };
    if (status) filter.status = status;
    const requests = await WasteRequest.find(filter)
      .populate('user', 'name phone address')
      .sort({ createdAt: -1 });
    res.json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get single request
// @route GET /api/waste/:id
exports.getRequest = async (req, res) => {
  try {
    const request = await WasteRequest.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('collector', 'name phone collectorInfo');
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
