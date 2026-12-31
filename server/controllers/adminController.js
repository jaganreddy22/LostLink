const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { ITEM_STATUSES } = require('../utils/constants');
const { formatClaimForViewer } = require('./claimController');

// GET /api/admin/dashboard
const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalLost,
    totalFound,
    totalRecovered,
    removedReports,
    totalClaims,
    pendingClaims,
    categoryStats,
    statusStats,
    recentReports,
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments({ type: 'lost', status: { $ne: 'removed' } }),
    Item.countDocuments({ type: 'found', status: { $ne: 'removed' } }),
    Item.countDocuments({ status: 'recovered' }),
    Item.countDocuments({ status: 'removed' }),
    Claim.countDocuments(),
    Claim.countDocuments({ status: 'pending' }),
    Item.aggregate([
      { $match: { status: { $ne: 'removed' } } },
      {
        $group: {
          _id: '$category',
          lost: { $sum: { $cond: [{ $eq: ['$type', 'lost'] }, 1, 0] } },
          found: { $sum: { $cond: [{ $eq: ['$type', 'found'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 8 },
    ]),
    Item.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Item.find()
      .populate('reportedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const totalActiveReports = totalLost + totalFound;
  const recoveryRate =
    totalActiveReports > 0 ? Math.round((totalRecovered / totalActiveReports) * 100) : 0;

  return res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalLost,
      totalFound,
      totalRecovered,
      removedReports,
      totalClaims,
      pendingClaims,
      recoveryRate,
    },
    charts: {
      byCategory: categoryStats.map((c) => ({
        category: c._id,
        lost: c.lost,
        found: c.found,
        total: c.total,
      })),
      byStatus: statusStats.map((s) => ({
        status: s._id,
        count: s.count,
      })),
    },
    recentReports,
  });
});

// GET /api/admin/users
const getAdminUsers = asyncHandler(async (_req, res) => {
  const [users, itemCounts, claimCounts] = await Promise.all([
    User.find().select('-password').sort({ createdAt: -1 }).lean(),
    Item.aggregate([
      { $group: { _id: '$reportedBy', count: { $sum: 1 } } },
    ]),
    Claim.aggregate([
      { $group: { _id: '$claimant', count: { $sum: 1 } } },
    ]),
  ]);

  const itemMap = new Map(itemCounts.map((i) => [String(i._id), i.count]));
  const claimMap = new Map(claimCounts.map((c) => [String(c._id), c.count]));

  const enrichedUsers = users.map((u) => ({
    ...u,
    reportCount: itemMap.get(String(u._id)) || 0,
    claimCount: claimMap.get(String(u._id)) || 0,
  }));

  return res.status(200).json({
    success: true,
    users: enrichedUsers,
  });
});

// GET /api/admin/reports
const getAdminReports = asyncHandler(async (req, res) => {
  const { type, status, search } = req.query;
  const filter = {};
  if (type && ['lost', 'found'].includes(type)) filter.type = type;
  if (status && ITEM_STATUSES.includes(status)) filter.status = status;
  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { location: regex }, { category: regex }];
  }

  const reports = await Item.find(filter)
    .populate('reportedBy', 'name email role')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    reports,
  });
});

// GET /api/admin/claims
const getAdminClaims = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ['pending', 'approved', 'rejected', 'recovered'].includes(status)) {
    filter.status = status;
  }

  const claims = await Claim.find(filter)
    .populate('item', 'title category type location date image status')
    .populate('claimant', 'name role')
    .populate('owner', 'name role')
    .populate('messages.sender', 'name role')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    claims: claims.map((c) => formatClaimForViewer(c, req.user)),
  });
});

// PATCH /api/admin/reports/:id/status
const updateReportStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, reason = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid report ID format.', 400));
  }

  if (!ITEM_STATUSES.includes(status)) {
    return next(new AppError(`Status must be one of: ${ITEM_STATUSES.join(', ')}`, 400));
  }

  const item = await Item.findById(id);
  if (!item) {
    return next(new AppError('Report not found.', 404));
  }

  item.status = status;
  await item.save();

  await createNotification({
    recipient: item.reportedBy,
    title: 'Report Status Updated by Admin',
    message: `Your report "${item.title}" has been marked as "${status}".${
      reason ? ` Reason: ${String(reason).trim()}` : ''
    }`,
    type: 'report_moderated',
    relatedItem: item._id,
  });

  const populated = await Item.findById(item._id).populate('reportedBy', 'name email role');

  return res.status(200).json({
    success: true,
    message: `Report status updated to ${status}.`,
    report: populated,
  });
});

module.exports = {
  getAdminDashboard,
  getAdminUsers,
  getAdminReports,
  getAdminClaims,
  updateReportStatus,
};
