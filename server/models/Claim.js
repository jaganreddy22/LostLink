const mongoose = require('mongoose');
const { CLAIM_STATUSES } = require('../utils/constants');

const claimMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: [800, 'Message cannot exceed 800 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item reference is required'],
    },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Claimant reference is required'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
    },
    verificationDetails: {
      type: String,
      required: [true, 'Verification details are required to prove ownership'],
      trim: true,
      minlength: [10, 'Please provide at least 10 characters of identifying proof'],
      maxlength: [1200, 'Verification details cannot exceed 1200 characters'],
    },
    proofReference: {
      type: String,
      trim: true,
      maxlength: [300, 'Proof reference cannot exceed 300 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: CLAIM_STATUSES,
        message: 'Invalid claim status',
      },
      default: 'pending',
    },
    reviewNotes: {
      type: String,
      trim: true,
      maxlength: [600, 'Review notes cannot exceed 600 characters'],
      default: '',
    },
    handoverNotes: {
      type: String,
      trim: true,
      maxlength: [600, 'Handover notes cannot exceed 600 characters'],
      default: '',
    },
    messages: {
      type: [claimMessageSchema],
      default: [],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    recoveredAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

claimSchema.index({ item: 1, claimant: 1 });
claimSchema.index({ claimant: 1, createdAt: -1 });
claimSchema.index({ owner: 1, status: 1, createdAt: -1 });
claimSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Claim', claimSchema);
