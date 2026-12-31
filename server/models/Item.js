const mongoose = require('mongoose');
const { ITEM_CATEGORIES, ITEM_TYPES, ITEM_STATUSES } = require('../utils/constants');

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [120, 'Item name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ITEM_CATEGORIES,
        message: 'Invalid item category',
      },
    },
    type: {
      type: String,
      required: [true, 'Report type (lost or found) is required'],
      enum: {
        values: ITEM_TYPES,
        message: 'Type must be either lost or found',
      },
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [200, 'Location cannot exceed 200 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date lost or found is required'],
    },
    image: {
      type: String,
      default: '',
    },
    imagePublicId: {
      type: String,
      default: '',
      select: false,
    },
    identifyingFeatures: {
      type: String,
      trim: true,
      maxlength: [600, 'Identifying characteristics cannot exceed 600 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ITEM_STATUSES,
        message: 'Invalid item status',
      },
      default: 'active',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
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
        delete ret.imagePublicId;
        return ret;
      },
    },
  }
);

itemSchema.index({ type: 1, status: 1, createdAt: -1 });
itemSchema.index({ category: 1, type: 1 });
itemSchema.index({ location: 1 });
itemSchema.index({ date: -1 });
itemSchema.index({ reportedBy: 1, createdAt: -1 });
itemSchema.index(
  { title: 'text', description: 'text', location: 'text' },
  { weights: { title: 10, location: 5, description: 3 } }
);

module.exports = mongoose.model('Item', itemSchema);
