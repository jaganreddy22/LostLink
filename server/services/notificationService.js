const Notification = require('../models/Notification');

const createNotification = async ({
  recipient,
  title,
  message,
  type = 'system',
  relatedItem = null,
  relatedClaim = null,
}) => {
  if (!recipient) return null;
  return Notification.create({
    recipient,
    title,
    message,
    type,
    relatedItem,
    relatedClaim,
  });
};

module.exports = {
  createNotification,
};
