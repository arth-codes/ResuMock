const { z } = require('zod');
const InterviewSession = require('../models/interview_session');
const Answer = require('../models/answer');
const { executeCode } = require('../services/judge0.service');

const TERMINAL = ['submitted', 'expired'];

const saveAnswersSchema = z.object({
  answers: z.array(z.object({
    questionId: z.string().min(1),
    submittedText: z.string().default(''),
  })).min(1, '`answers` array is required'),
});

const executeAnswerSchema = z.object({
  questionId: z.string().min(1, 'questionId is required'),
  languageId: z.union([z.number(), z.string()]),
  sourceCode: z.string().min(1, 'sourceCode is required'),
  stdin: z.string().optional(),
});

exports.getSession = async (req, res, next) => {
  try {
    const answers = await Answer.find({ sessionId: req.resource._id });
    return res.json({ session: req.resource, answers });
  } catch (err) {
    next(err);
  }
};

exports.saveAnswers = async (req, res, next) => {
  try {
    const session = req.resource;

    if (TERMINAL.includes(session.status)) {
      return res.status(403).json({ code: 'session_locked', message: 'Session is no longer editable' });
    }

    const parsed = saveAnswersSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { answers } = parsed.data;

    const ops = answers.map(({ questionId, submittedText }) => ({
      updateOne: {
        filter: { questionId, sessionId: session._id },
        update: { $set: { submittedText } },
        upsert: true,
      },
    }));

    await Answer.bulkWrite(ops);
    await InterviewSession.findByIdAndUpdate(session._id, { lastSavedAt: new Date() });

    return res.json({ message: 'Saved' });
  } catch (err) {
    next(err);
  }
};

exports.executeAnswer = async (req, res, next) => {
  try {
    const session = req.resource;

    if (TERMINAL.includes(session.status)) {
      return res.status(403).json({ code: 'session_locked', message: 'Session is no longer editable' });
    }

    const parsed = executeAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { questionId, languageId, sourceCode, stdin } = parsed.data;

    const result = await executeCode(Number(languageId), sourceCode, stdin);

    await Answer.findOneAndUpdate(
      { questionId, sessionId: session._id },
      { $set: { submittedText: sourceCode, judge0Result: result } },
      { upsert: true }
    );

    return res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.submitSession = async (req, res, next) => {
  try {
    const session = req.resource;

    if (TERMINAL.includes(session.status)) {
      return res.status(409).json({ code: 'already_submitted', message: 'Session has already ended' });
    }

    const submittedAt = new Date();
    const startedAt = session.startedAt || submittedAt;
    const totalTimeSeconds = Math.max(0, Math.round((submittedAt - startedAt) / 1000));

    await InterviewSession.findByIdAndUpdate(session._id, {
      status: 'submitted',
      submittedAt,
      startedAt,
      totalTimeSeconds,
    });

    return res.json({ message: 'Submitted', submittedAt, totalTimeSeconds });
  } catch (err) {
    next(err);
  }
};
