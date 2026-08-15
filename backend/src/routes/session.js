const express = require('express');
const router = express.Router();

const InterviewSession = require('../models/interview_session');
const requireAuth = require('../middleware/requireAuth');
const requireOwnership = require('../middleware/requireOwnership');
const { getSession, saveAnswers, executeAnswer, submitSession } = require('../controllers/sessionController');

// All session routes require authentication and session ownership.
// requireOwnership pre-loads the session into req.resource, eliminating redundant DB calls downstream.
const auth = [requireAuth, requireOwnership(InterviewSession)];

router.get('/:id',           ...auth, getSession);
router.put('/:id/save',      ...auth, saveAnswers);
router.post('/:id/execute',  ...auth, executeAnswer);
router.post('/:id/submit',   ...auth, submitSession);

module.exports = router;
