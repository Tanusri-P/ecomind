const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['user', 'collector', 'admin'], default: 'user' },
  avatar: { type: String, default: '' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }
  },
  isApproved: { type: Boolean, default: true }, // collectors need admin approval
  isActive: { type: Boolean, default: true },
  ecoPoints: { type: Number, default: 0 },
  level: { type: String, enum: ['Beginner', 'Eco Warrior', 'Eco Hero', 'Earth Guardian'], default: 'Beginner' },
  streak: { type: Number, default: 0 },
  lastActiveDate: { type: Date, default: Date.now },
  totalCarbonReduced: { type: Number, default: 0 },
  totalWastePickups: { type: Number, default: 0 },
  accessibilitySettings: {
    easyReadMode: { type: Boolean, default: false },
    textToSpeech: { type: Boolean, default: false },
    fontSize: { type: String, enum: ['small', 'medium', 'large', 'xlarge'], default: 'medium' },
    highContrast: { type: Boolean, default: false }
  },
  // Collector-specific fields
  collectorInfo: {
    vehicleType: { type: String, default: '' },
    licenseNumber: { type: String, default: '' },
    serviceArea: { type: String, default: '' },
    isAvailable: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    completedPickups: { type: Number, default: 0 }
  }
}, { timestamps: true });

UserSchema.index({ location: '2dsphere' });

UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

UserSchema.methods.updateLevel = function() {
  if (this.ecoPoints >= 5000) this.level = 'Earth Guardian';
  else if (this.ecoPoints >= 2000) this.level = 'Eco Hero';
  else if (this.ecoPoints >= 500) this.level = 'Eco Warrior';
  else this.level = 'Beginner';
};

module.exports = mongoose.model('User', UserSchema);
