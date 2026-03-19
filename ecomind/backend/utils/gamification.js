const User = require('../models/User');
const { createNotification } = require('./notifications');

const LEVELS = [
  { name: 'Beginner', minPoints: 0 },
  { name: 'Eco Warrior', minPoints: 500 },
  { name: 'Eco Hero', minPoints: 2000 },
  { name: 'Earth Guardian', minPoints: 5000 }
];

async function awardPoints(userId, points, reason, io) {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    const oldLevel = user.level;
    user.ecoPoints += points;
    user.updateLevel();
    await user.save();

    // Emit points update via socket
    if (io) {
      io.to(`user_${userId}`).emit('points_update', {
        ecoPoints: user.ecoPoints,
        pointsEarned: points,
        reason,
        level: user.level
      });
    }

    // Level up notification
    if (user.level !== oldLevel) {
      await createNotification({
        recipient: userId,
        type: 'level_up',
        title: `Level Up! You are now ${user.level} 🎉`,
        message: `Congratulations! You've reached ${user.level} status. Keep up the great eco work!`,
        data: { newLevel: user.level, ecoPoints: user.ecoPoints }
      });

      if (io) {
        io.to(`user_${userId}`).emit('level_up', { newLevel: user.level, ecoPoints: user.ecoPoints });
      }
    }

    return { ecoPoints: user.ecoPoints, level: user.level, pointsEarned: points };
  } catch (error) {
    console.error('Award points error:', error.message);
  }
}

module.exports = { awardPoints, LEVELS };
