const express = require('express');
const { body } = require('express-validator');
const {
  getAdminDashboard,
  getAdminUsers,
  getAdminReports,
  getAdminClaims,
  updateReportStatus,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { ITEM_STATUSES } = require('../utils/constants');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.get('/reports', getAdminReports);
router.get('/claims', getAdminClaims);
router.patch(
  '/reports/:id/status',
  [
    body('status')
      .isIn(ITEM_STATUSES)
      .withMessage(`Status must be one of: ${ITEM_STATUSES.join(', ')}`),
    body('reason')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 400 })
      .withMessage('Reason cannot exceed 400 characters.'),
  ],
  handleValidation,
  updateReportStatus
);

module.exports = router;
