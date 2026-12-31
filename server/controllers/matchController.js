const mongoose = require('mongoose');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { findPotentialMatches } = require('../services/matchingService');
const { sanitizePublicItem } = require('./itemController');

// GET /api/matches/:itemId
const getMatchesForItem = asyncHandler(async (req, res, next) => {
  const { itemId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    return next(new AppError('Invalid item ID format.', 400));
  }

  const sourceItem = await Item.findById(itemId).populate('reportedBy', 'name role');
  if (!sourceItem || sourceItem.status === 'removed') {
    return next(new AppError('Item report not found.', 404));
  }

  const oppositeType = sourceItem.type === 'lost' ? 'found' : 'lost';
  const minScore = Math.max(0, Math.min(100, parseInt(req.query.minScore, 10) || 20));
  const limit = Math.max(1, Math.min(30, parseInt(req.query.limit, 10) || 10));

  const candidates = await Item.find({
    type: oppositeType,
    status: { $ne: 'removed' },
    _id: { $ne: sourceItem._id },
  })
    .populate('reportedBy', 'name role')
    .lean();

  const matches = findPotentialMatches(sourceItem, candidates, { minScore, limit }).map((m) => ({
    ...m,
    item: sanitizePublicItem(m.item, req.user),
  }));

  return res.status(200).json({
    success: true,
    sourceItem: {
      _id: sourceItem._id,
      title: sourceItem.title,
      type: sourceItem.type,
      category: sourceItem.category,
      location: sourceItem.location,
      date: sourceItem.date,
    },
    algorithmWeights: {
      category: 25,
      title: 25,
      description: 20,
      location: 20,
      date: 10,
    },
    matches,
  });
});

module.exports = {
  getMatchesForItem,
};
