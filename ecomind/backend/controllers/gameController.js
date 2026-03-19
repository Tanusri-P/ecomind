const GameState = require('../models/GameState');
const User = require('../models/User');
const { awardPoints } = require('../utils/gamification');

// @desc Get game state
// @route GET /api/game/state
exports.getGameState = async (req, res) => {
  try {
    let gameState = await GameState.findOne({ user: req.user._id });
    if (!gameState) {
      gameState = await GameState.create({
        user: req.user._id,
        currentChallenges: generateDailyChallenges()
      });
    }

    // Check if daily challenges need reset
    const lastReset = new Date(gameState.lastDailyReset);
    const now = new Date();
    if (now.toDateString() !== lastReset.toDateString()) {
      gameState.currentChallenges = generateDailyChallenges();
      gameState.lastDailyReset = now;
      await gameState.save();
    }

    const user = await User.findById(req.user._id).select('ecoPoints level streak');
    res.json({ success: true, gameState, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Complete a challenge
// @route POST /api/game/challenge/:challengeId/complete
exports.completeChallenge = async (req, res) => {
  try {
    const gameState = await GameState.findOne({ user: req.user._id });
    if (!gameState) return res.status(404).json({ success: false, message: 'Game state not found' });

    const challenge = gameState.currentChallenges.find(c => c.id === req.params.challengeId);
    if (!challenge) return res.status(404).json({ success: false, message: 'Challenge not found' });
    if (challenge.completed) return res.status(400).json({ success: false, message: 'Challenge already completed' });

    challenge.completed = true;
    challenge.current = challenge.target;
    gameState.completedChallenges.push(challenge.id);
    gameState.stats.totalChallengesCompleted += 1;

    // Environment improvement
    gameState.environment.treeCount = Math.min(50, gameState.environment.treeCount + 1);
    gameState.environment.pollutionLevel = Math.max(0, gameState.environment.pollutionLevel - 5);
    gameState.environment.skyClarity = Math.min(100, gameState.environment.skyClarity + 3);

    await gameState.save();

    // Award eco points
    await awardPoints(req.user._id, challenge.reward, 'challenge_complete', req.app.get('io'));

    // Check for unlockable rewards
    const user = await User.findById(req.user._id);
    const newReward = checkForUnlockableReward(user.ecoPoints + challenge.reward, gameState);
    if (newReward) {
      gameState.unlockedRewards.push(newReward);
      await gameState.save();
    }

    res.json({ success: true, pointsEarned: challenge.reward, gameState, newReward });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Update challenge progress
// @route PUT /api/game/challenge/:challengeId/progress
exports.updateChallengeProgress = async (req, res) => {
  try {
    const { progress } = req.body;
    const gameState = await GameState.findOne({ user: req.user._id });
    if (!gameState) return res.status(404).json({ success: false, message: 'Game state not found' });

    const challenge = gameState.currentChallenges.find(c => c.id === req.params.challengeId);
    if (!challenge || challenge.completed) return res.json({ success: true, message: 'No update needed' });

    challenge.current = Math.min(challenge.target, (challenge.current || 0) + progress);
    if (challenge.current >= challenge.target) {
      challenge.completed = true;
    }

    await gameState.save();
    res.json({ success: true, challenge });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get leaderboard
// @route GET /api/game/leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const users = await User.find({ role: 'user', isActive: true })
      .select('name ecoPoints level streak')
      .sort({ ecoPoints: -1 })
      .limit(20);

    const leaderboard = users.map((u, i) => ({
      rank: i + 1,
      name: u.name,
      ecoPoints: u.ecoPoints,
      level: u.level,
      streak: u.streak
    }));

    res.json({ success: true, leaderboard });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

function generateDailyChallenges() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  return [
    { id: `c_carbon_${Date.now()}`, title: '🌱 Carbon Logger', description: 'Log your carbon footprint for today', target: 1, current: 0, reward: 50, type: 'carbon', expiresAt: tomorrow, completed: false },
    { id: `c_waste_${Date.now()}`, title: '♻️ Waste Warrior', description: 'Request or complete a waste pickup', target: 1, current: 0, reward: 100, type: 'waste', expiresAt: tomorrow, completed: false },
    { id: `c_chat_${Date.now()}`, title: '🤖 Eco Learner', description: 'Chat with the AI Eco Assistant 3 times', target: 3, current: 0, reward: 30, type: 'chat', expiresAt: tomorrow, completed: false },
    { id: `c_streak_${Date.now()}`, title: '🔥 Daily Streak', description: 'Login today to maintain your streak', target: 1, current: 1, reward: 20, type: 'streak', expiresAt: tomorrow, completed: true }
  ];
}

function checkForUnlockableReward(points, gameState) {
  const rewards = [
    { id: 'r_100', name: 'First Steps', description: 'Earned 100 eco points', icon: '🌱', requiredPoints: 100 },
    { id: 'r_500', name: 'Eco Warrior', description: 'Earned 500 eco points', icon: '⚡', requiredPoints: 500 },
    { id: 'r_1000', name: 'Green Champion', description: 'Earned 1000 eco points', icon: '🏆', requiredPoints: 1000 },
    { id: 'r_trees', name: 'Forest Builder', description: 'Grew 10 trees in EcoLife', icon: '🌳', requiredTrees: 10 }
  ];

  const unlocked = gameState.unlockedRewards.map(r => r.id);
  for (const reward of rewards) {
    if (unlocked.includes(reward.id)) continue;
    if (reward.requiredPoints && points >= reward.requiredPoints) {
      return { ...reward, unlockedAt: new Date() };
    }
    if (reward.requiredTrees && gameState.environment.treeCount >= reward.requiredTrees) {
      return { ...reward, unlockedAt: new Date() };
    }
  }
  return null;
}
