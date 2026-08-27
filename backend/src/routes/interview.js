const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const InterviewSession = require('../models/interview_session');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const { startSession, getSession, runCode, upsertAnswer, submitSession, getReport, chatFeedback } = require('../controllers/interview');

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

// # Tighter rate limit on submission to protect Gemini API grading quota against spam
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 submissions per IP per 15 minutes
  message: { code: 'rate_limit_exceeded', message: 'Too many submission requests. Please try again later.' },
});

// # Tighter rate limit on chatbot endpoint to protect AI API quota against excessive chats
const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 requests per IP per minute
  message: { code: 'rate_limit_exceeded', message: 'Too many chat messages. Please wait a moment and try again.' },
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

// POST /api/interview/:sessionId/submit — submit test and generate report
router.post('/:sessionId/submit', ...sessionAuth, submitLimiter, submitSession);

// GET /api/interview/:sessionId/report — retrieve report for a session
router.get('/:sessionId/report', ...sessionAuth, getReport);

// POST /api/interview/:sessionId/chat — follow-up chatbot for a specific question
router.post('/:sessionId/chat', ...sessionAuth, chatLimiter, chatFeedback);

module.exports = router;


