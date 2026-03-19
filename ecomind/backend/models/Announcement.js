const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
  admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  type: { type: String, enum: ['info', 'warning', 'success', 'critical'], default: 'info' },
  targetRole: { type: String, enum: ['all', 'user', 'collector'], default: 'all' },
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Announcement', AnnouncementSchema);
