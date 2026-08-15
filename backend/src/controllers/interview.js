const { z } = require('zod');
const InterviewSession = require('../models/interview_session');
const Question = require('../models/question');
const Answer = require('../models/answer');
const Resume = require('../models/resume');
const { generateQuestions } = require('../services/gemini.service');
const { runTestCases } = require('../services/judge0.service');

const VALID_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
  'Software Engineer',
  'Data Analyst',
  'Data Scientist',
  'ML/AI Engineer',
  'DevOps Engineer',
  'Mobile Developer',
  'QA/SDET',
  'Cybersecurity',
];

const TERMINAL = ['submitted', 'expired'];

const startInterviewSchema = z.object({
  resumeId: z.string().min(1, 'Resume ID is required'),
  role: z.enum(VALID_ROLES, { errorMap: () => ({ message: 'Invalid role selected' }) }),
  targetCompany: z.string().min(1, 'Target company is required'),
});

exports.startSession = async (req, res, next) => {
  try {
    const parsed = startInterviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { resumeId, role, targetCompany } = parsed.data;

    // Verify resume belongs to the logged-in user
    const resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
    if (!resume) {
      return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
    }

    // Call Gemini AI service to infer difficulty and generate question set
    const aiOutput = await generateQuestions(resume.parsedData, role, targetCompany);

    const rawQuestions = Array.isArray(aiOutput.questions) ? aiOutput.questions : [];

    // # Group and order questions (DSA first, project second, culture-fit third) to maintain standard test section ordering (0-9)
    const dsaQuestions = rawQuestions.filter((q) => q.phase === 'dsa');
    const projectQuestions = rawQuestions.filter((q) => q.phase === 'project');
    const cultureQuestions = rawQuestions.filter((q) => q.phase === 'culture-fit');
    const remainingQuestions = rawQuestions.filter((q) => !['dsa', 'project', 'culture-fit'].includes(q.phase));

    const orderedQuestions = [...dsaQuestions, ...projectQuestions, ...cultureQuestions, ...remainingQuestions];

    const session = await InterviewSession.create({
      userId: req.user.id,
      resumeId: resume._id,
      role,
      targetCompany,
      difficulty: ['easy', 'medium', 'hard'].includes(aiOutput.difficulty) ? aiOutput.difficulty : 'medium',
      status: 'in-progress',
      startedAt: new Date(),
    });

    const questionDocs = orderedQuestions.map((q, index) => ({
      sessionId: session._id,
      phase: q.phase,
      order: index,
      questionText: q.questionText,
      rubric: q.rubric,
    }));

    const createdQuestions = await Question.insertMany(questionDocs);

    return res.status(201).json({
      session,
      questions: createdQuestions,
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/interview/:sessionId — session + questions + any saved answers so the frontend can resume mid-test */
exports.getSession = async (req, res, next) => {
  try {
    // req.resource is pre-loaded and ownership-checked by requireOwnership(InterviewSession, 'sessionId')
    const [questions, answers] = await Promise.all([
      Question.find({ sessionId: req.resource._id }).sort({ order: 1 }),
      Answer.find({ sessionId: req.resource._id }),
    ]);
    return res.json({ session: req.resource, questions, answers });
  } catch (err) {
    next(err);
  }
};

/** POST /api/interview/:sessionId/questions/:questionId/run
 *  Runs user code against the question's test cases via Judge0.
 *  Only valid for DSA-phase questions — there is nothing to execute for text answers.
 */
exports.runCode = async (req, res, next) => {
  try {
    const session = req.resource; // pre-loaded by requireOwnership

    if (TERMINAL.includes(session.status)) {
      return res.status(403).json({ code: 'session_locked', message: 'Session is no longer editable' });
    }

    // Confirm the question belongs to this session and is DSA phase
    const question = await Question.findOne({
      _id: req.params.questionId,
      sessionId: session._id,
    });

    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found in this session' });
    }

    // # Gate on DSA phase only — project/culture-fit answers are plain text, not executable code
    if (question.phase !== 'dsa') {
      return res.status(400).json({ code: 'invalid_phase', message: 'Code execution is only available for DSA questions' });
    }

    const { languageId, sourceCode, testCases } = req.body;

    if (!languageId || !sourceCode) {
      return res.status(400).json({ code: 'validation_error', message: 'languageId and sourceCode are required' });
    }

    // Default to empty test cases if none provided — executeCode still runs, result shows raw stdout
    const cases = Array.isArray(testCases) ? testCases : [];

    const result = await runTestCases(Number(languageId), sourceCode, cases);

    // Persist the latest run result so the grader (3f) can access it without re-running
    await Answer.findOneAndUpdate(
      { questionId: question._id, sessionId: session._id },
      { $set: { submittedText: sourceCode, judge0Result: result } },
      { upsert: true, new: true }
    );

    return res.json(result);
  } catch (err) {
    next(err);
  }
};

/** PATCH /api/interview/:sessionId/answers/:questionId
 *  Upserts the answer for a single question. Also appends a timestamp to
 *  navigationLog on every call — this is how we compute time-per-question later
 *  without needing a per-question timer running on the server.
 *
 *  pasteFlag detection lives on the frontend (clipboard events), not here.
 *  The backend just persists whatever the frontend reports — keeps detection
 *  logic in one place and avoids server-side heuristics that would need tuning.
 */
exports.upsertAnswer = async (req, res, next) => {
  try {
    const session = req.resource;

    if (TERMINAL.includes(session.status)) {
      return res.status(403).json({ code: 'session_locked', message: 'Session is no longer editable' });
    }

    const { questionId } = req.params;
    const { submittedText, pasteFlag } = req.body;

    // Verify the question actually belongs to this session before writing
    const question = await Question.findOne({ _id: questionId, sessionId: session._id });
    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found in this session' });
    }

    const now = new Date();

    const update = {
      $set: { submittedText: submittedText ?? '' },
      // Append a timestamp entry every time the answer is saved.
      // The array of timestamps = navigation log; diff between entries gives dwell time per question.
      // No separate per-question timer needed — the log is the timer.
      $push: { navigationLog: now },
    };

    // Only set pasteFlag when the client reports true — never write false.
    // Once a paste is detected and flagged, no later save can un-flag it.
    // The frontend is the only source of clipboard truth; we just persist it.
    if (pasteFlag === true) {
      update.$set.pasteFlag = true;
    }

    const answer = await Answer.findOneAndUpdate(
      { questionId, sessionId: session._id },
      update,
      { upsert: true, new: true }
    );

    return res.json({ answer });
  } catch (err) {
    next(err);
  }
};
