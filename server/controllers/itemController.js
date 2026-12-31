const mongoose = require('mongoose');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadImage, deleteImage } = require('../services/storageService');
const { findPotentialMatches } = require('../services/matchingService');
const { createNotification } = require('../services/notificationService');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizePublicItem = (itemDoc, viewer = null) => {
  const obj = typeof itemDoc.toJSON === 'function' ? itemDoc.toJSON() : { ...itemDoc };
  const ownerId = obj.reportedBy && obj.reportedBy._id ? obj.reportedBy._id : obj.reportedBy;
  const isOwnerOrAdmin =
    viewer && (viewer.role === 'admin' || String(viewer._id) === String(ownerId));

  // Hide private email from public item responses
  if (obj.reportedBy && typeof obj.reportedBy === 'object') {
    obj.reportedBy = {
      _id: obj.reportedBy._id,
      name: obj.reportedBy.name,
      role: obj.reportedBy.role,
    };
  }

  // Keep identifyingFeatures private to owner and admin (used for claim verification)
  if (!isOwnerOrAdmin) {
    obj.hasIdentifyingFeatures = Boolean(obj.identifyingFeatures && obj.identifyingFeatures.trim());
    delete obj.identifyingFeatures;
  } else {
    obj.hasIdentifyingFeatures = Boolean(obj.identifyingFeatures && obj.identifyingFeatures.trim());
  }

  return obj;
};

// POST /api/items
const createItem = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    type,
    location,
    date,
    identifyingFeatures = '',
    status = 'active',
  } = req.body;

  const allowedInitialStatus = ['active', 'claimed'].includes(status) ? status : 'active';

  let imageUrl = '';
  let imagePublicId = '';
  if (req.file) {
    const uploaded = await uploadImage(req.file);
    imageUrl = uploaded.url;
    imagePublicId = uploaded.publicId;
  }

  const item = await Item.create({
    title: String(title).trim(),
    description: String(description).trim(),
    category,
    type,
    location: String(location).trim(),
    date: new Date(date),
    image: imageUrl,
    imagePublicId,
    identifyingFeatures: String(identifyingFeatures || '').trim(),
    status: allowedInitialStatus,
    reportedBy: req.user._id,
    isDemo: false,
  });

  // Compute immediate potential matches and notify owners of strong matches (>= 70)
  const oppositeType = item.type === 'lost' ? 'found' : 'lost';
  const candidates = await Item.find({
    type: oppositeType,
    status: { $in: ['active', 'claimed'] },
    _id: { $ne: item._id },
  })
    .populate('reportedBy', 'name role')
    .lean();

  const topMatches = findPotentialMatches(item, candidates, { minScore: 60, limit: 5 });

  // Notify matching reporters (non-blocking)
  const notifiedUsers = new Set();
  for (const match of topMatches) {
    if (match.totalScore >= 75 && match.item.reportedBy?._id) {
      const targetUserId = String(match.item.reportedBy._id);
      if (targetUserId !== String(req.user._id) && !notifiedUsers.has(targetUserId)) {
        notifiedUsers.add(targetUserId);
        createNotification({
          recipient: targetUserId,
          title: `Strong Match Found (${match.totalScore}%)`,
          message: `A newly reported ${item.type} item "${item.title}" strongly matches your report "${match.item.title}".`,
          type: 'match_found',
          relatedItem: item._id,
        }).catch(() => {});
      }
    }
  }

  const populated = await Item.findById(item._id).populate('reportedBy', 'name role');

  return res.status(201).json({
    success: true,
    message: `${type === 'lost' ? 'Lost' : 'Found'} item reported successfully.`,
    item: sanitizePublicItem(populated, req.user),
    topMatchesCount: topMatches.length,
  });
});

// GET /api/items
const getItems = asyncHandler(async (req, res) => {
  const {
    search,
    type,
    category,
    location,
    status,
    dateFrom,
    dateTo,
    sort = 'newest',
    page = 1,
    limit = 9,
  } = req.query;

  const filter = {
    status: { $ne: 'removed' },
  };

  if (type && ['lost', 'found'].includes(type)) {
    filter.type = type;
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (status && ['active', 'claimed', 'recovered'].includes(status)) {
    filter.status = status;
  }

  if (location && String(location).trim()) {
    filter.location = { $regex: escapeRegex(String(location).trim()), $options: 'i' };
  }

  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) {
      const from = new Date(dateFrom);
      if (!Number.isNaN(from.getTime())) filter.date.$gte = from;
    }
    if (dateTo) {
      const to = new Date(dateTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filter.date.$lte = to;
      }
    }
    if (Object.keys(filter.date).length === 0) delete filter.date;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { location: regex }, { category: regex }];
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  else if (sort === 'date_desc') sortOption = { date: -1 };
  else if (sort === 'date_asc') sortOption = { date: 1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('reportedBy', 'name role')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Item.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    items: items.map((doc) => sanitizePublicItem(doc, req.user)),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      hasNext: pageNum * limitNum < total,
      hasPrev: pageNum > 1,
    },
  });
});

// GET /api/items/stats (public summary stats for landing page)
const getPublicStats = asyncHandler(async (_req, res) => {
  const [totalLost, totalFound, totalRecovered, activeReports] = await Promise.all([
    Item.countDocuments({ type: 'lost', status: { $ne: 'removed' } }),
    Item.countDocuments({ type: 'found', status: { $ne: 'removed' } }),
    Item.countDocuments({ status: 'recovered' }),
    Item.countDocuments({ status: 'active' }),
  ]);

  const totalReports = totalLost + totalFound;
  const recoveryRate = totalReports > 0 ? Math.round((totalRecovered / totalReports) * 100) : 0;

  return res.status(200).json({
    success: true,
    stats: {
      totalReports,
      totalLost,
      totalFound,
      totalRecovered,
      activeReports,
      recoveryRate,
    },
  });
});

// GET /api/items/my
const getMyItems = asyncHandler(async (req, res) => {
  const { type, status } = req.query;
  const filter = { reportedBy: req.user._id };

  if (type && ['lost', 'found'].includes(type)) filter.type = type;
  if (status && ['active', 'claimed', 'recovered', 'removed'].includes(status)) {
    filter.status = status;
  }

  const items = await Item.find(filter)
    .populate('reportedBy', 'name role')
    .sort({ createdAt: -1 });

  // Attach claim counts for each report
  const itemIds = items.map((i) => i._id);
  const claimCounts = await Claim.aggregate([
    { $match: { item: { $in: itemIds } } },
    {
      $group: {
        _id: '$item',
        totalClaims: { $sum: 1 },
        pendingClaims: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
        },
      },
    },
  ]);

  const claimCountMap = new Map(claimCounts.map((c) => [String(c._id), c]));

  const enriched = items.map((doc) => {
    const obj = sanitizePublicItem(doc, req.user);
    const counts = claimCountMap.get(String(doc._id)) || { totalClaims: 0, pendingClaims: 0 };
    obj.claimStats = {
      totalClaims: counts.totalClaims,
      pendingClaims: counts.pendingClaims,
    };
    return obj;
  });

  return res.status(200).json({
    success: true,
    items: enriched,
  });
});

// GET /api/items/dashboard-summary (authenticated user dashboard)
const getUserDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [myItems, myClaimsSubmitted, myClaimsReceived, oppositeItems] = await Promise.all([
    Item.find({ reportedBy: userId, status: { $ne: 'removed' } }).sort({ createdAt: -1 }).lean(),
    Claim.find({ claimant: userId }).lean(),
    Claim.find({ owner: userId }).lean(),
    Item.find({ reportedBy: { $ne: userId }, status: { $in: ['active', 'claimed'] } }).lean(),
  ]);

  const lostCount = myItems.filter((i) => i.type === 'lost').length;
  const foundCount = myItems.filter((i) => i.type === 'found').length;
  const recoveredCount = myItems.filter((i) => i.status === 'recovered').length;
  const pendingClaims =
    myClaimsSubmitted.filter((c) => c.status === 'pending').length +
    myClaimsReceived.filter((c) => c.status === 'pending').length;

  let potentialMatchesCount = 0;
  const matchPreview = [];
  for (const item of myItems.filter((i) => i.status === 'active').slice(0, 8)) {
    const matches = findPotentialMatches(item, oppositeItems, { minScore: 60, limit: 3 });
    potentialMatchesCount += matches.length;
    if (matches.length > 0 && matchPreview.length < 4) {
      matchPreview.push({
        sourceItem: { _id: item._id, title: item.title, type: item.type, category: item.category },
        bestMatch: {
          item: {
            _id: matches[0].item._id,
            title: matches[0].item.title,
            type: matches[0].item.type,
            location: matches[0].item.location,
            image: matches[0].item.image,
          },
          totalScore: matches[0].totalScore,
          classification: matches[0].classification,
        },
      });
    }
  }

  // Category distribution for user's reports
  const categoryMap = new Map();
  for (const item of myItems) {
    categoryMap.set(item.category, (categoryMap.get(item.category) || 0) + 1);
  }
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, count]) => ({
    name,
    count,
  }));

  return res.status(200).json({
    success: true,
    summary: {
      totalLost: lostCount,
      totalFound: foundCount,
      totalRecovered: recoveredCount,
      potentialMatches: potentialMatchesCount,
      pendingClaims,
      submittedClaimsCount: myClaimsSubmitted.length,
      receivedClaimsCount: myClaimsReceived.length,
      recentItems: myItems.slice(0, 5),
      matchPreview,
      categoryBreakdown,
    },
  });
});

// GET /api/items/:id
const getItemById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid item ID format.', 400));
  }

  const item = await Item.findById(id).populate('reportedBy', 'name role');
  if (!item) {
    return next(new AppError('Item report not found.', 404));
  }

  const isOwnerOrAdmin =
    req.user && (req.user.role === 'admin' || String(req.user._id) === String(item.reportedBy?._id));

  if (item.status === 'removed' && !isOwnerOrAdmin) {
    return next(new AppError('This report is no longer available.', 404));
  }

  return res.status(200).json({
    success: true,
    item: sanitizePublicItem(item, req.user),
  });
});

// PUT /api/items/:id
const updateItem = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid item ID format.', 400));
  }

  const item = await Item.findById(id).select('+imagePublicId');
  if (!item) {
    return next(new AppError('Item report not found.', 404));
  }

  const isOwner = String(item.reportedBy) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return next(new AppError('You are not authorized to edit this report.', 403));
  }

  const editableFields = [
    'title',
    'description',
    'category',
    'type',
    'location',
    'date',
    'identifyingFeatures',
    'status',
  ];

  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      if (field === 'status' && req.body[field] === 'removed' && !isAdmin) {
        continue; // Only admins can set moderation status 'removed'
      }
      if (field === 'date') {
        item.date = new Date(req.body.date);
      } else {
        item[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }
  }

  if (req.file) {
    const oldUrl = item.image;
    const oldPublicId = item.imagePublicId;
    const uploaded = await uploadImage(req.file);
    item.image = uploaded.url;
    item.imagePublicId = uploaded.publicId;
    if (oldUrl) {
      deleteImage(oldUrl, oldPublicId).catch(() => {});
    }
  }

  await item.save();
  const populated = await Item.findById(item._id).populate('reportedBy', 'name role');

  return res.status(200).json({
    success: true,
    message: 'Report updated successfully.',
    item: sanitizePublicItem(populated, req.user),
  });
});

// DELETE /api/items/:id
const deleteItem = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid item ID format.', 400));
  }

  const item = await Item.findById(id).select('+imagePublicId');
  if (!item) {
    return next(new AppError('Item report not found.', 404));
  }

  const isOwner = String(item.reportedBy) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return next(new AppError('You are not authorized to delete this report.', 403));
  }

  const { image, imagePublicId } = item;
  await Claim.deleteMany({ item: item._id });
  await item.deleteOne();

  if (image) {
    deleteImage(image, imagePublicId).catch(() => {});
  }

  return res.status(200).json({
    success: true,
    message: 'Report deleted successfully.',
  });
});

module.exports = {
  createItem,
  getItems,
  getPublicStats,
  getMyItems,
  getUserDashboard,
  getItemById,
  updateItem,
  deleteItem,
  sanitizePublicItem,
};
