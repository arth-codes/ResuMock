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

// # Cap the number of test cases executed per run and the size of each input to
// # keep sandbox CPU/memory usage bounded for every request.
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

    // Verify resume belongs to the logged-in user
    const resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
    if (!resume) {
      return res.status(403).json({ code: 'forbidden', message: 'Access denied' });
    }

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
      // # Test cases are produced by the same AI call that writes the question,
      // # so there is no extra LLM round-trip or latency for code verification.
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

    const parsed = runCodeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }

    const { languageId, sourceCode, testCases } = parsed.data;

    // # Prefer the question's own test cases (generated with the question) when the
    // # client does not supply any. Sanitize to bounded, comparable plain text.
    const rawCases = Array.isArray(testCases) && testCases.length > 0 ? testCases : (question.testCases || []);
    const cases = rawCases
      .slice(0, MAX_TEST_CASES)
      .map((tc) => ({
        input: String(tc.input ?? '').slice(0, MAX_CASE_INPUT_LENGTH),
        expectedOutput: String(tc.expectedOutput ?? '').slice(0, MAX_CASE_OUTPUT_LENGTH),
      }));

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
    const parsed = upsertAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }
    const { submittedText, pasteFlag } = parsed.data;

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

/** Helper to wrap a function with a single retry strategy */
async function callWithRetry(fn, ...args) {
  try {
    return await fn(...args);
  } catch (err) {
    console.warn(`Gemini call failed: ${err.message}. Retrying once...`);
    // Wait 1 second before retrying
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return await fn(...args);
  }
}

/** Helper to truncate question text for the frontend breakdown list */
function getQuestionTitle(text) {
  if (!text) return 'Question';
  const firstLine = text.split('\n')[0].trim();
  const firstSentence = firstLine.split(/[.!?]/)[0].trim();
  return firstSentence.length > 60 ? firstSentence.substring(0, 57) + '...' : firstSentence;
}

/** POST /api/interview/:sessionId/submit
 *  Submits the test, fires 3 parallel grading calls via Promise.all,
 *  saves PhaseGrades, generates SWOT report, and returns the report.
 */
exports.submitSession = async (req, res, next) => {
  try {
    const session = req.resource; // Pre-loaded by requireOwnership

    // No re-grading allowed if already completed
    if (session.status === 'completed') {
      const existingReport = await Report.findOne({ sessionId: session._id });
      if (existingReport) {
        return res.json(existingReport);
      }
      return res.status(400).json({ code: 'session_locked', message: 'Session is already submitted' });
    }

    const submittedAt = new Date();
    // Compute total test duration
    const totalTimeSeconds = session.startedAt 
      ? Math.round((submittedAt - session.startedAt) / 1000) 
      : 0;

    // Fetch all questions and candidate answers for this session
    const [questions, answers] = await Promise.all([
      Question.find({ sessionId: session._id }),
      Answer.find({ sessionId: session._id }),
    ]);

    // 1. Calculate time spent per question using navigation timeline
    // Sort all questions by order to know the start question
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

    // Sort navigation logs chronologically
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

    // Group questions by phase
    const dsaQuestions = questions.filter(q => q.phase === 'dsa');
    const projectQuestions = questions.filter(q => q.phase === 'project');
    const cultureQuestions = questions.filter(q => q.phase === 'culture-fit');

    // 2. Fire 3 AI grading calls in PARALLEL using Promise.all to minimize latency.
    // Wrap with retry wrapper to handle temporary API rate limits or failures.
    let dsaGrade, projectGrade, cultureGrade;
    try {
      [dsaGrade, projectGrade, cultureGrade] = await Promise.all([
        callWithRetry(gradePhase, 'dsa', dsaQuestions, answers),
        callWithRetry(gradePhase, 'project', projectQuestions, answers),
        callWithRetry(gradePhase, 'culture-fit', cultureQuestions, answers),
      ]);
    } catch (err) {
      // Handle the partial failure case cleanly by failing the overall request if retries exhaust
      const gradingError = new Error('AI grading failed or timed out. Please try submitting again.');
      gradingError.statusCode = 502;
      gradingError.code = 'grading_failed';
      throw gradingError;
    }

    // 3. Save each phase result as its own PhaseGrade document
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

    const [dsaPG, projectPG, culturePG] = await Promise.all([
      savePhaseGrade('dsa', dsaGrade),
      savePhaseGrade('project', projectGrade),
      savePhaseGrade('culture-fit', cultureGrade),
    ]);

    // 4. Aggregate the overallScore: average score of all questions across all 3 phases
    const allGrades = [
      ...dsaGrade.questions,
      ...projectGrade.questions,
      ...cultureGrade.questions
    ];
    const totalScore = allGrades.reduce((sum, g) => sum + (g.score || 0), 0);
    const overallScore = allGrades.length > 0 ? Math.round(totalScore / allGrades.length) : 0;

    // 5. Build SWOT inputs to give context to our 4th SWOT call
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

    // 6. Build the perQuestionBreakdown array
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

    // 7. Extract integrityFlags (reads from already-stored pasteFlag field)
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

    // 8. Create and persist Report document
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

    // 9. Transition session status to completed
    session.status = 'completed';
    session.submittedAt = submittedAt;
    session.totalTimeSeconds = totalTimeSeconds;
    await session.save();

    return res.status(200).json(report);
  } catch (err) {
    next(err);
  }
};

/** GET /api/interview/:sessionId/report
 *  Retrieves the finalized report for a session.
 */
exports.getReport = async (req, res, next) => {
  try {
    const session = req.resource; // Pre-loaded by requireOwnership
    const report = await Report.findOne({ sessionId: session._id });
    if (!report) {
      return res.status(404).json({ code: 'not_found', message: 'Report not found' });
    }
    return res.json(report);
  } catch (err) {
    next(err);
  }
};

/** POST /api/interview/:sessionId/chat — follow-up chatbot for a specific question */
exports.chatFeedback = async (req, res, next) => {
  try {
    const session = req.resource; // Pre-loaded by requireOwnership
    const parsed = chatFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'validation_error', message: parsed.error.errors[0].message });
    }
    const { questionId, message } = parsed.data;

    // Verify question belongs to this session
    const question = await Question.findOne({ _id: questionId, sessionId: session._id });
    if (!question) {
      return res.status(404).json({ code: 'not_found', message: 'Question not found in this session' });
    }

    // Retrieve candidate answer and evaluator's feedback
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
