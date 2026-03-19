const mongoose = require('mongoose');

const CarbonEntrySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
  // Travel
  travel: {
    car: { distance: { type: Number, default: 0 }, fuelType: { type: String, default: 'petrol' } },
    bus: { distance: { type: Number, default: 0 } },
    train: { distance: { type: Number, default: 0 } },
    flight: { distance: { type: Number, default: 0 } },
    bike: { distance: { type: Number, default: 0 } },
    walking: { distance: { type: Number, default: 0 } }
  },
  // Electricity
  electricity: {
    usage: { type: Number, default: 0 }, // kWh
    renewablePercent: { type: Number, default: 0 }
  },
  // Food
  food: {
    meatMeals: { type: Number, default: 0 },
    vegetarianMeals: { type: Number, default: 0 },
    veganMeals: { type: Number, default: 0 },
    dairyServings: { type: Number, default: 0 }
  },
  // Shopping
  shopping: {
    clothing: { type: Number, default: 0 }, // items
    electronics: { type: Number, default: 0 },
    plastic: { type: Number, default: 0 } // kg
  },
  // Calculated emissions in kg CO2
  emissions: {
    travel: { type: Number, default: 0 },
    electricity: { type: Number, default: 0 },
    food: { type: Number, default: 0 },
    shopping: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  ecoScore: { type: Number, default: 100 }, // 0-100
  tips: [{ type: String }]
}, { timestamps: true });

CarbonEntrySchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('CarbonEntry', CarbonEntrySchema);
