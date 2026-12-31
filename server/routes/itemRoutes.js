const express = require('express');
const { body } = require('express-validator');
const {
  createItem,
  getItems,
  getPublicStats,
  getMyItems,
  getUserDashboard,
  getItemById,
  updateItem,
  deleteItem,
} = require('../controllers/itemController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { uploadItemImage } = require('../middleware/uploadMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { ITEM_CATEGORIES, ITEM_TYPES, ITEM_STATUSES } = require('../utils/constants');

const router = express.Router();

const createItemValidators = [
  body('title')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Item name must be between 2 and 120 characters.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('Description must be between 10 and 1500 characters.'),
  body('category')
    .isIn(ITEM_CATEGORIES)
    .withMessage('Please select a valid category.'),
  body('type')
    .isIn(ITEM_TYPES)
    .withMessage('Type must be either lost or found.'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Location must be between 2 and 200 characters.'),
  body('date')
    .isISO8601()
    .withMessage('Please provide a valid date.'),
  body('identifyingFeatures')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 600 })
    .withMessage('Identifying characteristics cannot exceed 600 characters.'),
  body('status')
    .optional()
    .isIn(['active', 'claimed', 'recovered'])
    .withMessage('Invalid item status.'),
];

const updateItemValidators = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Item name must be between 2 and 120 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('Description must be between 10 and 1500 characters.'),
  body('category')
    .optional()
    .isIn(ITEM_CATEGORIES)
    .withMessage('Please select a valid category.'),
  body('type')
    .optional()
    .isIn(ITEM_TYPES)
    .withMessage('Type must be either lost or found.'),
  body('location')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Location must be between 2 and 200 characters.'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Please provide a valid date.'),
  body('identifyingFeatures')
    .optional()
    .trim()
    .isLength({ max: 600 })
    .withMessage('Identifying characteristics cannot exceed 600 characters.'),
  body('status')
    .optional()
    .isIn(ITEM_STATUSES)
    .withMessage('Invalid item status.'),
];

// Static routes before dynamic /:id
router.get('/stats', getPublicStats);
router.get('/my', protect, getMyItems);
router.get('/dashboard-summary', protect, getUserDashboard);

router.get('/', optionalAuth, getItems);
router.get('/:id', optionalAuth, getItemById);
router.post('/', protect, uploadItemImage, createItemValidators, handleValidation, createItem);
router.put('/:id', protect, uploadItemImage, updateItemValidators, handleValidation, updateItem);
router.delete('/:id', protect, deleteItem);

module.exports = router;
