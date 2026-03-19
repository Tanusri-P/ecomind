require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const GameState = require('./models/GameState');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clean existing demo accounts
    await User.deleteMany({ email: { $in: ['admin@demo.com', 'user@demo.com', 'collector@demo.com'] } });

    // Admin
    await User.create({
      name: 'Platform Admin',
      email: 'admin@demo.com',
      password: 'demo1234',
      role: 'admin',
      isApproved: true
    });
    console.log('✅ Admin created: admin@demo.com / demo1234');

    // Regular user
    const user = await User.create({
      name: 'Eco User',
      email: 'user@demo.com',
      password: 'demo1234',
      role: 'user',
      ecoPoints: 250,
      streak: 3,
      level: 'Beginner'
    });
    const tomorrow = new Date(Date.now() + 86400000);

    await GameState.create({
      user: user._id,
      environment: {
        treeCount: 3,
        pollutionLevel: 40,
        waterLevel: 70,
        biodiversityScore: 35,
        skyClarity: 65,
        trashCount: 2
      },
      currentChallenges: [
        {
          id: 'c1',
          title: '🌱 Carbon Logger',
          description: 'Log your carbon footprint',
          target: 1,
          current: 0,
          reward: 50,
          type: 'carbon',
          expiresAt: tomorrow,
          completed: false
        },
        {
          id: 'c2',
          title: '♻️ Waste Warrior',
          description: 'Request a waste pickup',
          target: 1,
          current: 0,
          reward: 100,
          type: 'waste',
          expiresAt: tomorrow,
          completed: false
        },
        {
          id: 'c3',
          title: '🤖 Eco Learner',
          description: 'Chat with AI 3 times',
          target: 3,
          current: 1,
          reward: 30,
          type: 'chat',
          expiresAt: tomorrow,
          completed: false
        }
      ]
    });
    console.log('✅ User created: user@demo.com / demo1234');

    // Collector (pre-approved)
    await User.create({
      name: 'Raj Collector',
      email: 'collector@demo.com',
      password: 'demo1234',
      role: 'collector',
      isApproved: true,
      phone: '+91 98765 43210',
      collectorInfo: {
        vehicleType: 'Van',
        licenseNumber: 'TN-01-AB-1234',
        serviceArea: 'Coimbatore Central',
        isAvailable: true,
        rating: 4.8,
        totalRatings: 24,
        completedPickups: 24
      },
      location: { type: 'Point', coordinates: [76.9558, 11.0168] }
    });
    console.log('✅ Collector created: collector@demo.com / demo1234');

    console.log('\n🌱 Seed complete! You can now login with the demo accounts.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
}

seed();
