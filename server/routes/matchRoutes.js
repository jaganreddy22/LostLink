const express = require('express');
const { getMatchesForItem } = require('../controllers/matchController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/:itemId', optionalAuth, getMatchesForItem);

module.exports = router;
