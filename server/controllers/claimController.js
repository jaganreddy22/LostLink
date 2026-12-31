const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const formatClaimForViewer = (claimDoc, viewer) => {
  const obj = typeof claimDoc.toJSON === 'function' ? claimDoc.toJSON() : { ...claimDoc };
  const claimantId = obj.claimant?._id || obj.claimant;
  const ownerId = obj.owner?._id || obj.owner;
  const isAdmin = viewer.role === 'admin';
  const isParticipant =
    String(viewer._id) === String(claimantId) || String(viewer._id) === String(ownerId);

  if (!isAdmin && !isParticipant) {
    delete obj.verificationDetails;
    delete obj.proofReference;
    delete obj.messages;
  }

  // Never expose private email addresses in claim listings; use in-app messaging instead
  if (obj.claimant && typeof obj.claimant === 'object') {
    obj.claimant = {
      _id: obj.claimant._id,
      name: obj.claimant.name,
      role: obj.claimant.role,
    };
  }
  if (obj.owner && typeof obj.owner === 'object') {
    obj.owner = {
      _id: obj.owner._id,
      name: obj.owner.name,
      role: obj.owner.role,
    };
  }
  if (Array.isArray(obj.messages)) {
    obj.messages = obj.messages.map((msg) => ({
      _id: msg._id,
      text: msg.text,
      createdAt: msg.createdAt,
      sender:
        msg.sender && typeof msg.sender === 'object'
          ? { _id: msg.sender._id, name: msg.sender.name, role: msg.sender.role }
          : msg.sender,
    }));
  }

  return obj;
};

// POST /api/claims
const createClaim = asyncHandler(async (req, res, next) => {
  const { itemId, verificationDetails, proofReference = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    return next(new AppError('Invalid item ID format.', 400));
  }

  const item = await Item.findById(itemId);
  if (!item || item.status === 'removed') {
    return next(new AppError('Item report not found.', 404));
  }

  if (item.status === 'recovered') {
    return next(new AppError('This item has already been recovered.', 400));
  }

  if (String(item.reportedBy) === String(req.user._id)) {
    return next(new AppError('You cannot submit a claim on your own report.', 400));
  }

  const existingActiveClaim = await Claim.findOne({
    item: item._id,
    claimant: req.user._id,
    status: { $in: ['pending', 'approved'] },
  });
  if (existingActiveClaim) {
    return next(
      new AppError('You already have an active claim pending or approved for this item.', 409)
    );
  }

  const claim = await Claim.create({
    item: item._id,
    claimant: req.user._id,
    owner: item.reportedBy,
    verificationDetails: String(verificationDetails).trim(),
    proofReference: String(proofReference || '').trim(),
    status: 'pending',
  });

  await createNotification({
    recipient: item.reportedBy,
    title: 'New Ownership Claim Received',
    message: `${req.user.name} submitted a verification claim for "${item.title}". Review it in My Claims.`,
    type: 'claim_submitted',
    relatedItem: item._id,
    relatedClaim: claim._id,
  });

  const populated = await Claim.findById(claim._id)
    .populate('item', 'title category type location date image status')
    .populate('claimant', 'name role')
    .populate('owner', 'name role');

  return res.status(201).json({
    success: true,
    message: 'Claim submitted successfully. The reporter or admin will review your verification details.',
    claim: formatClaimForViewer(populated, req.user),
  });
});

// GET /api/claims/my
const getMyClaims = asyncHandler(async (req, res) => {
  const [submitted, received] = await Promise.all([
    Claim.find({ claimant: req.user._id })
      .populate('item', 'title category type location date image status')
      .populate('claimant', 'name role')
      .populate('owner', 'name role')
      .populate('messages.sender', 'name role')
      .sort({ createdAt: -1 }),
    Claim.find({ owner: req.user._id })
      .populate('item', 'title category type location date image status')
      .populate('claimant', 'name role')
      .populate('owner', 'name role')
      .populate('messages.sender', 'name role')
      .sort({ createdAt: -1 }),
  ]);

  return res.status(200).json({
    success: true,
    submitted: submitted.map((c) => formatClaimForViewer(c, req.user)),
    received: received.map((c) => formatClaimForViewer(c, req.user)),
  });
});

// PATCH /api/claims/:id/status
const updateClaimStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, reviewNotes = '', handoverNotes = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid claim ID format.', 400));
  }

  const claim = await Claim.findById(id).populate('item');
  if (!claim) {
    return next(new AppError('Claim not found.', 404));
  }

  const isOwner = String(claim.owner) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    return next(new AppError('Only the item reporter or an admin can review this claim.', 403));
  }

  if (!['approved', 'rejected', 'recovered'].includes(status)) {
    return next(new AppError('Status must be approved, rejected, or recovered.', 400));
  }

  if (claim.status === 'recovered' && status !== 'recovered') {
    return next(new AppError('A recovered claim cannot be reverted.', 400));
  }

  if (status === 'recovered' && claim.status !== 'approved' && !isAdmin) {
    return next(new AppError('Approve the claim before marking the item as recovered.', 400));
  }

  claim.status = status;
  claim.reviewedBy = req.user._id;
  claim.reviewedAt = new Date();
  if (reviewNotes) claim.reviewNotes = String(reviewNotes).trim();
  if (handoverNotes) claim.handoverNotes = String(handoverNotes).trim();
  if (status === 'recovered') {
    claim.recoveredAt = new Date();
  }
  await claim.save();

  const item = claim.item;
  if (item) {
    if (status === 'approved') {
      item.status = 'claimed';
      await item.save();

      // Automatically notify claimant
      await createNotification({
        recipient: claim.claimant,
        title: 'Claim Approved',
        message: `Your claim for "${item.title}" was approved! Use in-app messaging in My Claims to arrange safe handover.`,
        type: 'claim_approved',
        relatedItem: item._id,
        relatedClaim: claim._id,
      });

      await createNotification({
        recipient: claim.owner,
        title: 'Claim Approved Successfully',
        message: `You approved a claim for "${item.title}". Coordinate handover securely via in-app messaging.`,
        type: 'claim_approved',
        relatedItem: item._id,
        relatedClaim: claim._id,
      });
    } else if (status === 'rejected') {
      // Revert item to active only if there are no other approved claims
      const otherApproved = await Claim.countDocuments({
        item: item._id,
        _id: { $ne: claim._id },
        status: 'approved',
      });
      if (otherApproved === 0 && item.status === 'claimed') {
        item.status = 'active';
        await item.save();
      }

      await createNotification({
        recipient: claim.claimant,
        title: 'Claim Update: Not Approved',
        message: `Your claim for "${item.title}" could not be verified at this time.${
          reviewNotes ? ` Note: ${String(reviewNotes).trim()}` : ''
        }`,
        type: 'claim_rejected',
        relatedItem: item._id,
        relatedClaim: claim._id,
      });
    } else if (status === 'recovered') {
      item.status = 'recovered';
      await item.save();

      // Reject any remaining pending claims on this item
      const otherPending = await Claim.find({
        item: item._id,
        _id: { $ne: claim._id },
        status: 'pending',
      });
      for (const pending of otherPending) {
        pending.status = 'rejected';
        pending.reviewNotes = 'Item has been successfully recovered by its verified owner.';
        pending.reviewedAt = new Date();
        pending.reviewedBy = req.user._id;
        await pending.save();
        await createNotification({
          recipient: pending.claimant,
          title: 'Item Recovered',
          message: `"${item.title}" has been verified and recovered by another claimant.`,
          type: 'claim_rejected',
          relatedItem: item._id,
          relatedClaim: pending._id,
        });
      }

      // Notify both parties of successful recovery
      await Promise.all([
        createNotification({
          recipient: claim.claimant,
          title: 'Recovery Complete!',
          message: `"${item.title}" has been marked as Recovered. Thank you for using LostLink.`,
          type: 'item_recovered',
          relatedItem: item._id,
          relatedClaim: claim._id,
        }),
        createNotification({
          recipient: claim.owner,
          title: 'Handover Recorded',
          message: `"${item.title}" is now marked as Recovered. Great job helping it find its way home!`,
          type: 'item_recovered',
          relatedItem: item._id,
          relatedClaim: claim._id,
        }),
      ]);
    }
  }

  const updated = await Claim.findById(claim._id)
    .populate('item', 'title category type location date image status')
    .populate('claimant', 'name role')
    .populate('owner', 'name role')
    .populate('messages.sender', 'name role');

  return res.status(200).json({
    success: true,
    message:
      status === 'recovered'
        ? 'Handover recorded. Item status updated to Recovered.'
        : `Claim ${status} successfully.`,
    claim: formatClaimForViewer(updated, req.user),
  });
});

// POST /api/claims/:id/messages (secure in-app messaging without exposing personal contact info)
const addClaimMessage = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { text } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid claim ID format.', 400));
  }

  const claim = await Claim.findById(id).populate('item', 'title');
  if (!claim) {
    return next(new AppError('Claim not found.', 404));
  }

  const isClaimant = String(claim.claimant) === String(req.user._id);
  const isOwner = String(claim.owner) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isClaimant && !isOwner && !isAdmin) {
    return next(new AppError('You are not authorized to message on this claim.', 403));
  }

  claim.messages.push({
    sender: req.user._id,
    text: String(text).trim(),
    createdAt: new Date(),
  });
  await claim.save();

  const recipientId = isClaimant ? claim.owner : claim.claimant;
  if (String(recipientId) !== String(req.user._id)) {
    await createNotification({
      recipient: recipientId,
      title: 'New In-App Message',
      message: `${req.user.name} sent a message regarding "${claim.item?.title || 'a claimed item'}".`,
      type: 'message_received',
      relatedItem: claim.item?._id || null,
      relatedClaim: claim._id,
    });
  }

  const updated = await Claim.findById(claim._id)
    .populate('item', 'title category type location date image status')
    .populate('claimant', 'name role')
    .populate('owner', 'name role')
    .populate('messages.sender', 'name role');

  return res.status(201).json({
    success: true,
    message: 'Message sent securely.',
    claim: formatClaimForViewer(updated, req.user),
  });
});

module.exports = {
  createClaim,
  getMyClaims,
  updateClaimStatus,
  addClaimMessage,
  formatClaimForViewer,
};
