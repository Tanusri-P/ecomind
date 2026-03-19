const Notification = require('../models/Notification');

async function createNotification({ recipient, sender = null, type, title, message, data = {} }) {
  try {
    const notification = await Notification.create({ recipient, sender, type, title, message, data });
    return notification;
  } catch (error) {
    console.error('Create notification error:', error.message);
  }
}

module.exports = { createNotification };
