const { z } = require('zod');
const InterviewSession = require('../models/interview_session');
const Question = require('../models/question');
const Answer = require('../models/answer');
const Resume = require('../models/resume');
const PhaseGrade = require('../models/phase_grade');
const Report = require('../models/report');
const { generateQuestions, gradePhase, generateSwotSummary, chatFollowUp } = require('../services/gemini.service');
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

const MAX_TEST_CASES = 20;
const MAX_CASE_INPUT_LENGTH = 8000;
const MAX_CASE_OUTPUT_LENGTH = 8000;

const startInterviewSchema = z.object({
  resumeId: z.string().min(1, 'Resume ID is required'),
  role: z.enum(VALID_ROLES, { errorMap: () => ({ message: 'Invalid role selected' }) }),
  targetCompany: z.string().min(1, 'Target company is required'),
});

const runCodeSchema = z.object({
  languageId: z.union([z.number(), z.string()]),
  sourceCode: z.string().min(1, 'sourceCode is required'),
  testCases: z.array(z.object({ input: z.string(), expectedOutput: z.string() })).optional(),
});

const upsertAnswerSchema = z.object({
  submittedText: z.string().optional(),
  pasteFlag: z.boolean().optional(),
});

const chatFeedbackSchema = z.object({
  questionId: z.string().min(1, 'questionId is required'),
  message: z.string().min(1, 'message is required'),
});

exports.startSession = async (req, res, next) => {
  try {
    const parsed = startInterviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { resumeId, role, targetCompany } = parsed.data;

    const resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
    if (!resume) {
      return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
    }

    const aiOutput = await generateQuestions(resume.parsedData, role, targetCompany);

    const rawQuestions = Array.isArray(aiOutput.questions) ? aiOutput.questions : [];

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
      testCases: Array.isArray(q.testCases) && q.testCases.length > 0
        ? q.testCases
            .filter((tc) => tc && (tc.input !== undefined || tc.expectedOutput !== undefined))
            .slice(0, MAX_TEST_CASES)
            .map((tc) => ({
              input: String(tc.input ?? ''),
              expectedOutput: String(tc.expectedOutput ?? ''),
            }))
        : undefined,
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

exports.getSession = async (req, res, next) => {
  try {
    const [questions, answers] = await Promise.all([
      Question.find({ sessionId: req.resource._id }).sort({ order: 1 }),
      Answer.find({ sessionId: req.resource._id }),
    ]);
    return res.json({ session: req.resource, questions, answers });
  } catch (err) {
    next(err);
  }
};

exports.runCode = async (req, res, next) => {
  try {
    const session = req.resource;

    if (TERMINAL.includes(session.status)) {
      return res.status(403).json({ code: 'session_locked', message: 'Session is no longer editable' });
    }

    const question = await Question.findOne({
      _id: req.params.questionId,
      sessionId: session._id,
    });

    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found in this session' });
    }

    if (question.phase !== 'dsa') {
      return res.status(400).json({ code: 'invalid_phase', message: 'Code execution is only available for DSA questions' });
    }

    const parsed = runCodeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { languageId, sourceCode, testCases } = parsed.data;

    const rawCases = Array.isArray(testCases) && testCases.length > 0 ? testCases : (question.testCases || []);
    const cases = rawCases
      .slice(0, MAX_TEST_CASES)
      .map((tc) => ({
        input: String(tc.input ?? '').slice(0, MAX_CASE_INPUT_LENGTH),
        expectedOutput: String(tc.expectedOutput ?? '').slice(0, MAX_CASE_OUTPUT_LENGTH),
      }));

    const result = await runTestCases(Number(languageId), sourceCode, cases);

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

exports.upsertAnswer = async (req, res, next) => {
  try {
    const session = req.resource;

    if (TERMINAL.includes(session.status)) {
      return res.status(403).json({ code: 'session_locked', message: 'Session is no longer editable' });
    }

    const { questionId } = req.params;
    const parsed = upsertAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }
    const { submittedText, pasteFlag } = parsed.data;

    const question = await Question.findOne({ _id: questionId, sessionId: session._id });
    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found in this session' });
    }

    const now = new Date();

    const update = {
      $set: { submittedText: submittedText ?? '' },
      $push: { navigationLog: now },
    };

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

async function callWithRetry(fn, ...args) {
  try {
    return await fn(...args);
  } catch (err) {
    console.warn(`Gemini call failed: ${err.message}. Retrying once...`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return await fn(...args);
  }
}

function getQuestionTitle(text) {
  if (!text) return 'Question';
  const firstLine = text.split('\n')[0].trim();
  const firstSentence = firstLine.split(/[.!?]/)[0].trim();
  return firstSentence.length > 60 ? firstSentence.substring(0, 57) + '...' : firstSentence;
}

exports.submitSession = async (req, res, next) => {
  try {
    const session = req.resource;

    if (session.status === 'completed') {
      const existingReport = await Report.findOne({ sessionId: session._id });
      if (existingReport) {
        return res.json(existingReport);
      }
      return res.status(400).json({ code: 'session_locked', message: 'Session is already submitted' });
    }

    const submittedAt = new Date();
    const totalTimeSeconds = session.startedAt
      ? Math.round((submittedAt - session.startedAt) / 1000)
      : 0;

    const [questions, answers] = await Promise.all([
      Question.find({ sessionId: session._id }),
      Answer.find({ sessionId: session._id }),
    ]);

    const sortedQuestions = [...questions].sort((a, b) => a.order - b.order);
    const firstQuestionId = sortedQuestions[0]?._id.toString();

    const logs = [];
    if (session.startedAt) {
      logs.push({ time: new Date(session.startedAt).getTime(), questionId: firstQuestionId });
    }

    for (const ans of answers) {
      if (ans.navigationLog && ans.navigationLog.length > 0) {
        for (const timestamp of ans.navigationLog) {
          logs.push({ time: new Date(timestamp).getTime(), questionId: ans.questionId.toString() });
        }
      }
    }

    logs.sort((a, b) => a.time - b.time);

    const timeSpentMap = {};
    for (const q of questions) {
      timeSpentMap[q._id.toString()] = 0;
    }

    for (let i = 0; i < logs.length; i++) {
      const current = logs[i];
      const nextTime = (i < logs.length - 1) ? logs[i+1].time : submittedAt.getTime();
      const diffSeconds = Math.max(0, (nextTime - current.time) / 1000);
      if (current.questionId) {
        timeSpentMap[current.questionId] = (timeSpentMap[current.questionId] || 0) + diffSeconds;
      }
    }

    for (const ans of answers) {
      const seconds = Math.round(timeSpentMap[ans.questionId.toString()] || 0);
      ans.timeSpentSeconds = seconds;
      await ans.save();
    }

    const dsaQuestions = questions.filter(q => q.phase === 'dsa');
    const projectQuestions = questions.filter(q => q.phase === 'project');
    const cultureQuestions = questions.filter(q => q.phase === 'culture-fit');

    let dsaGrade, projectGrade, cultureGrade;
    try {
      [dsaGrade, projectGrade, cultureGrade] = await Promise.all([
        callWithRetry(gradePhase, 'dsa', dsaQuestions, answers),
        callWithRetry(gradePhase, 'project', projectQuestions, answers),
        callWithRetry(gradePhase, 'culture-fit', cultureQuestions, answers),
      ]);
    } catch (err) {
      const gradingError = new Error('AI grading failed or timed out. Please try submitting again.');
      gradingError.statusCode = 502;
      gradingError.code = 'grading_failed';
      throw gradingError;
    }

    const savePhaseGrade = async (phase, gradeObj) => {
      return await PhaseGrade.findOneAndUpdate(
        { sessionId: session._id, phase },
        {
          sessionId: session._id,
          phase,
          questionScores: gradeObj.questions.map(g => ({
            questionId: g.questionId,
            score: g.score,
            feedback: g.feedback,
            testCasesPassed: typeof g.testCasesPassed === 'number' ? g.testCasesPassed : undefined,
          })),
          gradedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    };

    await Promise.all([
      savePhaseGrade('dsa', dsaGrade),
      savePhaseGrade('project', projectGrade),
      savePhaseGrade('culture-fit', cultureGrade),
    ]);

    const allGrades = [
      ...dsaGrade.questions,
      ...projectGrade.questions,
      ...cultureGrade.questions
    ];
    const totalScore = allGrades.reduce((sum, g) => sum + (g.score || 0), 0);
    const overallScore = allGrades.length > 0 ? Math.round(totalScore / allGrades.length) : 0;

    const swotInput = [
      {
        phase: 'dsa',
        questions: dsaQuestions.map(q => {
          const g = dsaGrade.questions.find(x => x.questionId === q._id.toString());
          const ans = answers.find(a => a.questionId.toString() === q._id.toString());
          return {
            questionText: q.questionText,
            answer: ans?.submittedText || '',
            score: g?.score ?? 0,
            feedback: g?.feedback || '',
          };
        }),
      },
      {
        phase: 'project',
        questions: projectQuestions.map(q => {
          const g = projectGrade.questions.find(x => x.questionId === q._id.toString());
          const ans = answers.find(a => a.questionId.toString() === q._id.toString());
          return {
            questionText: q.questionText,
            answer: ans?.submittedText || '',
            score: g?.score ?? 0,
            feedback: g?.feedback || '',
          };
        }),
      },
      {
        phase: 'culture-fit',
        questions: cultureQuestions.map(q => {
          const g = cultureGrade.questions.find(x => x.questionId === q._id.toString());
          const ans = answers.find(a => a.questionId.toString() === q._id.toString());
          return {
            questionText: q.questionText,
            answer: ans?.submittedText || '',
            score: g?.score ?? 0,
            feedback: g?.feedback || '',
          };
        }),
      }
    ];

    const swotResult = await callWithRetry(generateSwotSummary, session.role, session.targetCompany, swotInput);

    const perQuestionBreakdown = questions.map((q) => {
      const ans = answers.find(a => a.questionId.toString() === q._id.toString());
      let phaseGrade;
      if (q.phase === 'dsa') phaseGrade = dsaGrade;
      else if (q.phase === 'project') phaseGrade = projectGrade;
      else phaseGrade = cultureGrade;

      const qGrade = phaseGrade?.questions?.find(qs => qs.questionId.toString() === q._id.toString());

      let testCasesPassedStr = undefined;
      if (q.phase === 'dsa' && ans?.judge0Result) {
        testCasesPassedStr = `${ans.judge0Result.passed}/${ans.judge0Result.total}`;
      }

      return {
        questionId: q._id.toString(),
        phase: q.phase,
        questionTitle: getQuestionTitle(q.questionText),
        score: qGrade?.score ?? 0,
        feedback: qGrade?.feedback ?? 'No feedback provided.',
        timeSpentSeconds: Math.round(timeSpentMap[q._id.toString()] || 0),
        testCasesPassed: testCasesPassedStr,
        badgeVariant: q.phase === 'culture-fit' ? 'culture' : q.phase,
      };
    });

    const integrityFlags = [];
    for (const ans of answers) {
      if (ans.pasteFlag) {
        integrityFlags.push({
          questionId: ans.questionId.toString(),
          type: 'paste',
          detail: 'This answer appears to have been pasted.',
        });
      }
    }

    const report = await Report.findOneAndUpdate(
      { sessionId: session._id },
      {
        sessionId: session._id,
        overallScore,
        performanceRating: swotResult.performanceRating || 'Completed',
        summaryText: swotResult.summaryText || 'Evaluation finished.',
        swotSummary: swotResult.swotSummary || { strengths: [], weaknesses: [], opportunities: [], threats: [] },
        perQuestionBreakdown,
        integrityFlags,
        generatedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    session.status = 'completed';
    session.submittedAt = submittedAt;
    session.totalTimeSeconds = totalTimeSeconds;
    await session.save();

    return res.status(200).json(report);
  } catch (err) {
    next(err);
  }
};

exports.getReport = async (req, res, next) => {
  try {
    const session = req.resource;
    const report = await Report.findOne({ sessionId: session._id });
    if (!report) {
      return res.status(404).json({ code: 'not_found', message: 'Report not found' });
    }
    return res.json(report);
  } catch (err) {
    next(err);
  }
};

exports.chatFeedback = async (req, res, next) => {
  try {
    const session = req.resource;
    const parsed = chatFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }
    const { questionId, message } = parsed.data;

    const question = await Question.findOne({ _id: questionId, sessionId: session._id });
    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found in this session' });
    }

    const [answer, report] = await Promise.all([
      Answer.findOne({ questionId, sessionId: session._id }),
      Report.findOne({ sessionId: session._id }),
    ]);

    const breakdown = report?.perQuestionBreakdown?.find(
      (b) => b.questionId.toString() === questionId.toString()
    );
    const feedback = breakdown?.feedback || 'No feedback provided.';

    const result = await chatFollowUp(
      question.questionText,
      answer?.submittedText || '',
      feedback,
      message
    );

    return res.json(result);
  } catch (err) {
    next(err);
  }
};
