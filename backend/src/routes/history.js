const express = require('express');
const router = express.Router();

const InterviewSession = require('../models/interview_session');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const { getHistory, getHistorySession } = require('../controllers/history');

// Mount routes
router.get('/', requireAuth, getHistory);
router.get('/:sessionId', requireAuth, requireOwnership(InterviewSession, 'sessionId'), getHistorySession);

module.exports = router;
