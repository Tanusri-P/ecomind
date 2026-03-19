const jwt = require('jsonwebtoken');
const User = require('../models/User');
const GameState = require('../models/GameState');
const { createNotification } = require('../utils/notifications');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
};

// @desc Register user
// @route POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone, collectorInfo } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email and password' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const validRole = ['user', 'collector'].includes(role) ? role : 'user';
    const isApproved = validRole === 'collector' ? false : true;

    const user = await User.create({
      name,
      email,
      password,
      role: validRole,
      phone: phone || '',
      isApproved,
      collectorInfo: validRole === 'collector' ? collectorInfo : undefined
    });

    // Create initial game state for users
    if (validRole === 'user') {
      await GameState.create({
        user: user._id,
        currentChallenges: generateDailyChallenges()
      });
    }

    const token = generateToken(user._id);
    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      message: validRole === 'collector' ? 'Collector account created, awaiting admin approval' : 'Account created successfully',
      token,
      user: userObj
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Login
// @route POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account has been deactivated' });
    }

    // Update streak
    await updateStreak(user);

    const token = generateToken(user._id);
    const userObj = user.toObject();
    delete userObj.password;

    res.json({ success: true, token, user: userObj });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get current user
// @route GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Update profile
// @route PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, address, accessibilitySettings, location } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;
    if (accessibilitySettings) updateData.accessibilitySettings = accessibilitySettings;
    if (location) updateData.location = location;

    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true }).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Change password
// @route PUT /api/auth/password
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Helper: update login streak
async function updateStreak(user) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastActive = user.lastActiveDate ? new Date(user.lastActiveDate) : null;
  if (lastActive) {
    lastActive.setHours(0, 0, 0, 0);
    const diff = (today - lastActive) / (1000 * 60 * 60 * 24);
    if (diff === 1) user.streak += 1;
    else if (diff > 1) user.streak = 1;
  } else {
    user.streak = 1;
  }
  user.lastActiveDate = new Date();
  await user.save();
}

function generateDailyChallenges() {
  const challenges = [
    { id: 'c1', title: 'Log Your Carbon', description: 'Track your carbon footprint for today', target: 1, current: 0, reward: 50, type: 'carbon', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), completed: false },
    { id: 'c2', title: 'Request a Pickup', description: 'Schedule one waste pickup', target: 1, current: 0, reward: 100, type: 'waste', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), completed: false },
    { id: 'c3', title: 'Eco Chat', description: 'Ask the AI eco assistant 3 questions', target: 3, current: 0, reward: 30, type: 'chat', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), completed: false }
  ];
  return challenges;
}
