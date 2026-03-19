const mongoose = require('mongoose');

const WasteRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  collector: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  wasteType: {
    type: String,
    enum: ['recyclable', 'organic', 'hazardous', 'electronic', 'general', 'medical'],
    required: true
  },
  wasteTypes: [{ type: String }], // Multiple types
  quantity: { type: String, enum: ['small', 'medium', 'large'], required: true },
  description: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'on_the_way', 'completed', 'cancelled', 'rejected'],
    default: 'pending'
  },
  scheduledDate: { type: Date, required: true },
  scheduledTimeSlot: { type: String, default: 'anytime' }, // e.g., "9am-12pm"
  pickupAddress: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  collectorLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }
  },
  images: [{ type: String }],
  rating: { type: Number, min: 1, max: 5, default: null },
  feedback: { type: String, default: '' },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String
  }],
  ecoPointsAwarded: { type: Number, default: 0 },
  estimatedWeight: { type: Number, default: 0 }, // in kg
  actualWeight: { type: Number, default: 0 }
}, { timestamps: true });

WasteRequestSchema.index({ location: '2dsphere' });
WasteRequestSchema.index({ status: 1, scheduledDate: 1 });

module.exports = mongoose.model('WasteRequest', WasteRequestSchema);
