const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const InterviewSession = require('../models/interview_session');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const { startSession, getSession, runCode, upsertAnswer } = require('../controllers/interview');

// # Tighter rate limit on session creation to protect Gemini AI generation quota against rapid requests
const startSessionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { code: 'rate_limit_exceeded', message: 'Too many test sessions created. Please try again later.' },
});

// # Separate tighter limit for /run — Judge0 CE has a metered quota; even a single
// looping client could exhaust it quickly without a per-IP cap.
const runCodeLimiter = rateLimit({
  windowMs: 60 * 1000,         // 1 minute window
  max: 10,                      // 10 runs per IP per minute
  message: { code: 'rate_limit_exceeded', message: 'Too many code runs. Please wait a moment and try again.' },
});

// Middleware chain reused on all session-scoped routes.
// requireOwnership reads :sessionId (not :id) because the new routes nest under /:sessionId/...
const sessionAuth = [requireAuth, requireOwnership(InterviewSession, 'sessionId')];

router.post('/start', requireAuth, startSessionLimiter, startSession);

// GET /api/interview/:sessionId — fetch session + questions + saved answers (for resume)
router.get('/:sessionId', ...sessionAuth, getSession);

// POST /api/interview/:sessionId/questions/:questionId/run — run code against test cases via Judge0
router.post('/:sessionId/questions/:questionId/run', ...sessionAuth, runCodeLimiter, runCode);

// PATCH /api/interview/:sessionId/answers/:questionId — save/update a single answer
router.patch('/:sessionId/answers/:questionId', ...sessionAuth, upsertAnswer);

module.exports = router;
