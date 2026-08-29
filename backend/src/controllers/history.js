const InterviewSession = require('../models/interview_session');
const Question = require('../models/question');
const Answer = require('../models/answer');
const Report = require('../models/report');

exports.getHistory = async (req, res, next) => {
  try {
    const sessions = await InterviewSession.find({ userId: req.user.id }).sort({ startedAt: -1 });
    const sessionIds = sessions.map(s => s._id);

    const reports = await Report.find({ sessionId: { $in: sessionIds } });
    const reportMap = reports.reduce((acc, r) => {
      acc[r.sessionId.toString()] = r.overallScore;
      return acc;
    }, {});

    const history = sessions.map(session => ({
      sessionId: session._id,
      date: session.startedAt,
      role: session.role,
      targetCompany: session.targetCompany,
      difficulty: session.difficulty,
      overallScore: reportMap[session._id.toString()] ?? null,
      status: session.status,
    }));

    return res.json(history);
  } catch (err) {
    next(err);
  }
};

exports.getHistorySession = async (req, res, next) => {
  try {
    const [questions, answers, report] = await Promise.all([
      Question.find({ sessionId: req.resource._id }).sort({ order: 1 }),
      Answer.find({ sessionId: req.resource._id }),
      Report.findOne({ sessionId: req.resource._id }),
    ]);

    return res.json({
      session: req.resource,
      questions,
      answers,
      report,
    });
  } catch (err) {
    next(err);
  }
};
