const express = require('express');
const { body } = require('express-validator');
const {
  createClaim,
  getMyClaims,
  updateClaimStatus,
  addClaimMessage,
} = require('../controllers/claimController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('itemId').notEmpty().withMessage('Item ID is required.'),
    body('verificationDetails')
      .trim()
      .isLength({ min: 10, max: 1200 })
      .withMessage('Please provide at least 10 characters of private verification details.'),
    body('proofReference')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 300 })
      .withMessage('Proof reference cannot exceed 300 characters.'),
  ],
  handleValidation,
  createClaim
);

router.get('/my', getMyClaims);

router.patch(
  '/:id/status',
  [
    body('status')
      .isIn(['approved', 'rejected', 'recovered'])
      .withMessage('Status must be approved, rejected, or recovered.'),
    body('reviewNotes')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 600 })
      .withMessage('Review notes cannot exceed 600 characters.'),
    body('handoverNotes')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 600 })
      .withMessage('Handover notes cannot exceed 600 characters.'),
  ],
  handleValidation,
  updateClaimStatus
);

router.post(
  '/:id/messages',
  [
    body('text')
      .trim()
      .isLength({ min: 1, max: 800 })
      .withMessage('Message must be between 1 and 800 characters.'),
  ],
  handleValidation,
  addClaimMessage
);

module.exports = router;
