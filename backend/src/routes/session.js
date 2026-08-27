const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const InterviewSession = require('../models/interview_session');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const { getSession, saveAnswers, executeAnswer, submitSession } = require('../controllers/sessionController');

// Rate limits
const runCodeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { code: 'rate_limit_exceeded', message: 'Too many code runs. Please wait a moment and try again.' },
});

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { code: 'rate_limit_exceeded', message: 'Too many submission requests. Please try again later.' },
});

// All session routes require authentication and session ownership.
const auth = [requireAuth, requireOwnership(InterviewSession)];

router.get('/:id',           ...auth, getSession);
router.put('/:id/save',      ...auth, saveAnswers);
router.post('/:id/execute',  ...auth, runCodeLimiter, executeAnswer);
router.post('/:id/submit',   ...auth, submitLimiter, submitSession);

module.exports = router;
