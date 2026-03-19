const CarbonEntry = require('../models/CarbonEntry');
const GameState = require('../models/GameState');
const { awardPoints } = require('../utils/gamification');

// Emission factors (kg CO2 per unit)
const EMISSION_FACTORS = {
  travel: {
    car_petrol: 0.21,    // per km
    car_diesel: 0.17,
    car_electric: 0.05,
    bus: 0.089,
    train: 0.041,
    flight: 0.255,       // per km (economy)
    bike: 0,
    walking: 0
  },
  electricity: {
    grid: 0.82,          // per kWh (India average)
    renewable_discount: 0.5
  },
  food: {
    meat_meal: 3.3,       // per meal
    vegetarian_meal: 0.7,
    vegan_meal: 0.4,
    dairy_serving: 0.6
  },
  shopping: {
    clothing_item: 8.0,
    electronics_item: 70.0,
    plastic_kg: 2.5
  }
};

function calculateEmissions(data) {
  const { travel, electricity, food, shopping } = data;
  
  // Travel emissions
  const travelEmissions = 
    (travel?.car?.distance || 0) * (travel?.car?.fuelType === 'electric' ? EMISSION_FACTORS.travel.car_electric : 
      travel?.car?.fuelType === 'diesel' ? EMISSION_FACTORS.travel.car_diesel : EMISSION_FACTORS.travel.car_petrol) +
    (travel?.bus?.distance || 0) * EMISSION_FACTORS.travel.bus +
    (travel?.train?.distance || 0) * EMISSION_FACTORS.travel.train +
    (travel?.flight?.distance || 0) * EMISSION_FACTORS.travel.flight;

  // Electricity emissions
  const renewableDiscount = 1 - ((electricity?.renewablePercent || 0) / 100) * EMISSION_FACTORS.electricity.renewable_discount;
  const electricityEmissions = (electricity?.usage || 0) * EMISSION_FACTORS.electricity.grid * renewableDiscount;

  // Food emissions
  const foodEmissions =
    (food?.meatMeals || 0) * EMISSION_FACTORS.food.meat_meal +
    (food?.vegetarianMeals || 0) * EMISSION_FACTORS.food.vegetarian_meal +
    (food?.veganMeals || 0) * EMISSION_FACTORS.food.vegan_meal +
    (food?.dairyServings || 0) * EMISSION_FACTORS.food.dairy_serving;

  // Shopping emissions
  const shoppingEmissions =
    (shopping?.clothing || 0) * EMISSION_FACTORS.shopping.clothing_item +
    (shopping?.electronics || 0) * EMISSION_FACTORS.shopping.electronics_item +
    (shopping?.plastic || 0) * EMISSION_FACTORS.shopping.plastic_kg;

  const total = travelEmissions + electricityEmissions + foodEmissions + shoppingEmissions;

  return {
    travel: Math.round(travelEmissions * 100) / 100,
    electricity: Math.round(electricityEmissions * 100) / 100,
    food: Math.round(foodEmissions * 100) / 100,
    shopping: Math.round(shoppingEmissions * 100) / 100,
    total: Math.round(total * 100) / 100
  };
}

function generateTips(emissions, data) {
  const tips = [];
  if (emissions.travel > 5) tips.push('Consider using public transport or carpooling to reduce travel emissions.');
  if (emissions.electricity > 3) tips.push('Switch to LED bulbs and unplug devices when not in use.');
  if (emissions.food > 4) tips.push('Try incorporating more plant-based meals into your diet.');
  if ((data?.food?.meatMeals || 0) > 3) tips.push('Reducing meat consumption by one meal/day can save ~1.2 tons CO2/year.');
  if ((data?.travel?.flight?.distance || 0) > 0) tips.push('Consider video calls instead of short-distance flights when possible.');
  if ((data?.electricity?.renewablePercent || 0) < 20) tips.push('Consider switching to a renewable energy provider.');
  return tips.slice(0, 4);
}

function calculateEcoScore(total) {
  // Average Indian daily footprint ~14 kg CO2
  if (total <= 3) return 100;
  if (total <= 7) return 80;
  if (total <= 14) return 60;
  if (total <= 20) return 40;
  return 20;
}

// @desc Log carbon entry
// @route POST /api/carbon/log
exports.logCarbon = async (req, res) => {
  try {
    const { travel, electricity, food, shopping, date } = req.body;
    const emissions = calculateEmissions({ travel, electricity, food, shopping });
    const ecoScore = calculateEcoScore(emissions.total);
    const tips = generateTips(emissions, { travel, electricity, food, shopping });

    const entry = await CarbonEntry.create({
      user: req.user._id,
      date: date ? new Date(date) : new Date(),
      travel, electricity, food, shopping,
      emissions,
      ecoScore,
      tips
    });

    // Award points based on eco score
    const points = Math.floor(ecoScore / 10) * 5;
    await awardPoints(req.user._id, points, 'carbon_log', req.app.get('io'));

    // Update game state
    const gameState = await GameState.findOne({ user: req.user._id });
    if (gameState) {
      if (emissions.total < 7) {
        gameState.environment.treeCount = Math.min(50, gameState.environment.treeCount + 1);
        gameState.environment.pollutionLevel = Math.max(0, gameState.environment.pollutionLevel - 3);
        gameState.environment.skyClarity = Math.min(100, gameState.environment.skyClarity + 2);
        gameState.stats.totalTreesGrown += 1;
      } else if (emissions.total > 20) {
        gameState.environment.pollutionLevel = Math.min(100, gameState.environment.pollutionLevel + 5);
        gameState.environment.skyClarity = Math.max(0, gameState.environment.skyClarity - 3);
      }
      await gameState.save();
    }

    res.status(201).json({ success: true, entry, pointsEarned: points });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get carbon history
// @route GET /api/carbon/history
exports.getCarbonHistory = async (req, res) => {
  try {
    const { period = '30', page = 1, limit = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    const entries = await CarbonEntry.find({
      user: req.user._id,
      date: { $gte: startDate }
    }).sort({ date: -1 }).skip((page - 1) * limit).limit(parseInt(limit));

    // Calculate totals
    const totals = entries.reduce((acc, e) => {
      acc.travel += e.emissions.travel;
      acc.electricity += e.emissions.electricity;
      acc.food += e.emissions.food;
      acc.shopping += e.emissions.shopping;
      acc.total += e.emissions.total;
      return acc;
    }, { travel: 0, electricity: 0, food: 0, shopping: 0, total: 0 });

    Object.keys(totals).forEach(k => totals[k] = Math.round(totals[k] * 100) / 100);

    const avgEcoScore = entries.length ? Math.round(entries.reduce((s, e) => s + e.ecoScore, 0) / entries.length) : 0;

    res.json({ success: true, entries, totals, avgEcoScore, count: entries.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get carbon stats for dashboard
// @route GET /api/carbon/stats
exports.getCarbonStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);

    const [monthlyEntries, weeklyEntries] = await Promise.all([
      CarbonEntry.find({ user: req.user._id, date: { $gte: startOfMonth } }),
      CarbonEntry.find({ user: req.user._id, date: { $gte: startOfWeek } })
    ]);

    const sumEmissions = (entries) => entries.reduce((s, e) => s + e.emissions.total, 0);

    res.json({
      success: true,
      stats: {
        monthlyTotal: Math.round(sumEmissions(monthlyEntries) * 100) / 100,
        weeklyTotal: Math.round(sumEmissions(weeklyEntries) * 100) / 100,
        monthlyEntryCount: monthlyEntries.length,
        avgDailyEmissions: monthlyEntries.length ? Math.round(sumEmissions(monthlyEntries) / monthlyEntries.length * 100) / 100 : 0,
        latestEcoScore: monthlyEntries.length ? monthlyEntries.sort((a, b) => b.date - a.date)[0].ecoScore : 0,
        trend: calculateTrend(monthlyEntries)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

function calculateTrend(entries) {
  if (entries.length < 2) return 'stable';
  const sorted = entries.sort((a, b) => a.date - b.date);
  const firstHalf = sorted.slice(0, Math.floor(sorted.length / 2));
  const secondHalf = sorted.slice(Math.floor(sorted.length / 2));
  const avgFirst = firstHalf.reduce((s, e) => s + e.emissions.total, 0) / firstHalf.length;
  const avgSecond = secondHalf.reduce((s, e) => s + e.emissions.total, 0) / secondHalf.length;
  if (avgSecond < avgFirst * 0.9) return 'improving';
  if (avgSecond > avgFirst * 1.1) return 'worsening';
  return 'stable';
}
