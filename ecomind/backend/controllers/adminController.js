const User = require('../models/User');
const WasteRequest = require('../models/WasteRequest');
const CarbonEntry = require('../models/CarbonEntry');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const { createNotification } = require('../utils/notifications');

// @desc Get dashboard analytics
// @route GET /api/admin/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const [totalUsers, totalCollectors, totalRequests, pendingCollectors] = await Promise.all([
      User.countDocuments({ role: 'user', isActive: true }),
      User.countDocuments({ role: 'collector', isActive: true }),
      WasteRequest.countDocuments(),
      User.countDocuments({ role: 'collector', isApproved: false })
    ]);

    const requestsByStatus = await WasteRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const requestsByWasteType = await WasteRequest.aggregate([
      { $group: { _id: '$wasteType', count: { $sum: 1 } } }
    ]);

    // Monthly signups
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlySignups = await User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Recent activity
    const recentRequests = await WasteRequest.find()
      .populate('user', 'name email')
      .populate('collector', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      analytics: {
        totals: { users: totalUsers, collectors: totalCollectors, requests: totalRequests, pendingCollectors },
        requestsByStatus: requestsByStatus.reduce((acc, r) => { acc[r._id] = r.count; return acc; }, {}),
        requestsByWasteType: requestsByWasteType.reduce((acc, r) => { acc[r._id] = r.count; return acc; }, {}),
        monthlySignups,
        recentRequests
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get all users
// @route GET /api/admin/users
exports.getUsers = async (req, res) => {
  try {
    const { role, isActive, page = 1, limit = 20, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);
    res.json({ success: true, users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Approve/reject collector
// @route PUT /api/admin/collectors/:id/approval
exports.updateCollectorApproval = async (req, res) => {
  try {
    const { isApproved } = req.body;
    const collector = await User.findOne({ _id: req.params.id, role: 'collector' });
    if (!collector) return res.status(404).json({ success: false, message: 'Collector not found' });

    collector.isApproved = isApproved;
    await collector.save();

    await createNotification({
      recipient: collector._id,
      type: 'announcement',
      title: isApproved ? 'Account Approved! 🎉' : 'Account Not Approved',
      message: isApproved
        ? 'Your collector account has been approved. You can now accept waste pickup requests!'
        : 'Your collector account application was not approved. Please contact support.',
      data: {}
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${collector._id}`).emit('account_status_update', { isApproved });
    }

    res.json({ success: true, message: `Collector ${isApproved ? 'approved' : 'rejected'} successfully`, collector });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Toggle user active status
// @route PUT /api/admin/users/:id/status
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot modify admin accounts' });

    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get all waste requests (admin)
// @route GET /api/admin/waste-requests
exports.getWasteRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const requests = await WasteRequest.find(filter)
      .populate('user', 'name email phone')
      .populate('collector', 'name phone')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await WasteRequest.countDocuments(filter);
    res.json({ success: true, requests, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Create announcement
// @route POST /api/admin/announcements
exports.createAnnouncement = async (req, res) => {
  try {
    const { title, content, type, targetRole, expiresAt } = req.body;
    const announcement = await Announcement.create({
      admin: req.user._id,
      title, content, type,
      targetRole: targetRole || 'all',
      expiresAt: expiresAt ? new Date(expiresAt) : null
    });

    // Send notifications
    const userFilter = targetRole === 'all' ? {} : { role: targetRole };
    const recipients = await User.find({ ...userFilter, isActive: true }).select('_id');

    const notifPromises = recipients.map(u =>
      createNotification({
        recipient: u._id,
        type: 'announcement',
        title,
        message: content.substring(0, 200),
        data: { announcementId: announcement._id }
      })
    );
    await Promise.all(notifPromises);

    const io = req.app.get('io');
    if (io) {
      io.emit('new_announcement', { title, content, type });
    }

    res.status(201).json({ success: true, announcement });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get announcements
// @route GET /api/admin/announcements
exports.getAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find({ isActive: true })
      .populate('admin', 'name')
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ success: true, announcements });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
