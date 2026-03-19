const mongoose = require('mongoose');

const GameStateSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  environment: {
    treeCount: { type: Number, default: 1 },
    pollutionLevel: { type: Number, default: 50 }, // 0=clean, 100=polluted
    waterLevel: { type: Number, default: 70 },
    biodiversityScore: { type: Number, default: 30 },
    skyClarity: { type: Number, default: 60 }, // 0=smoggy, 100=clear
    trashCount: { type: Number, default: 5 }
  },
  stats: {
    totalTreesGrown: { type: Number, default: 0 },
    totalTrashRemoved: { type: Number, default: 0 },
    totalChallengesCompleted: { type: Number, default: 0 }
  },
  currentChallenges: [{
    _id: false,
    id: { type: String },
    title: { type: String },
    description: { type: String },
    target: { type: Number },
    current: { type: Number, default: 0 },
    reward: { type: Number },
    type: { type: String },
    expiresAt: { type: Date },
    completed: { type: Boolean, default: false }
  }],
  completedChallenges: [{ type: String }],
  unlockedRewards: [{
    id: String,
    name: String,
    description: String,
    icon: String,
    unlockedAt: { type: Date, default: Date.now }
  }],
  streakData: {
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now }
  },
  lastDailyReset: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('GameState', GameStateSchema);
