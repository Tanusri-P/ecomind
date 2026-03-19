const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Auth middleware for sockets
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    console.log(`🔌 User connected: ${socket.user.name} (${userId})`);

    // Join personal room
    socket.join(`user_${userId}`);

    // Join role-based room
    socket.join(`role_${socket.user.role}`);

    // Update collector location in real-time
    socket.on('update_location', async (data) => {
      const { coordinates, requestId } = data;
      try {
        await User.findByIdAndUpdate(userId, {
          location: { type: 'Point', coordinates }
        });
        if (requestId) {
          const WasteRequest = require('../models/WasteRequest');
          const request = await WasteRequest.findByIdAndUpdate(requestId, {
            collectorLocation: { type: 'Point', coordinates }
          });
          if (request) {
            io.to(`user_${request.user}`).emit('collector_location_update', {
              requestId, coordinates, collectorId: userId
            });
          }
        }
      } catch (err) {
        console.error('Location update error:', err.message);
      }
    });

    // Join request tracking room
    socket.on('track_request', (requestId) => {
      socket.join(`request_${requestId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.user.name}`);
      // Mark collector as unavailable on disconnect (optional)
      if (socket.user.role === 'collector') {
        User.findByIdAndUpdate(userId, { 'collectorInfo.isAvailable': false }).catch(console.error);
      }
    });
  });

  return io;
}

module.exports = initSocket;
