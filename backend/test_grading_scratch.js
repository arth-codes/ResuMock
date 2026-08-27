const dotenv = require('dotenv');
const path = require('path');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const User = require('./src/models/user');
const Resume = require('./src/models/resume');
const InterviewSession = require('./src/models/interview_session');
const Question = require('./src/models/question');
const Answer = require('./src/models/answer');
const Report = require('./src/models/report');
const PhaseGrade = require('./src/models/phase_grade');

const { submitSession } = require('./src/controllers/interview');

async function test() {
  try {
    await connectDB();
    console.log('Connected to DB');

    // Create a mock user if none exists
    let user = await User.findOne({ email: 'test_grader@resumock.com' });
    if (!user) {
      user = await User.create({
        email: 'test_grader@resumock.com',
        passwordHash: 'hashedpassword123',
      });
      console.log('Created test user:', user._id);
    }

    // Create a mock resume if none exists
    let resume = await Resume.findOne({ userId: user._id });
    if (!resume) {
      resume = await Resume.create({
        userId: user._id,
        fileName: 'mock_resume.pdf',
        cloudinaryUrl: 'https://cloudinary.com/mock.pdf',
        parsedData: {
          skills: ['JavaScript', 'Node.js', 'React'],
          projects: [{ title: 'Chat App', description: 'Real-time chat application', technologies: ['Socket.io'] }],
          experience: [{ role: 'Developer', company: 'Tech Inc', duration: '1 year', description: 'Coding' }],
        },
      });
      console.log('Created test resume:', resume._id);
    }

    // Create a mock session
    const session = await InterviewSession.create({
      userId: user._id,
      resumeId: resume._id,
      role: 'Full-Stack Developer',
      targetCompany: 'Google',
      difficulty: 'medium',
      status: 'in-progress',
      startedAt: new Date(Date.now() - 30 * 60 * 1000), // Started 30 mins ago
    });
    console.log('Created session:', session._id);

    // Create questions
    const q1 = await Question.create({
      sessionId: session._id,
      phase: 'dsa',
      order: 0,
      questionText: 'Reverse a linked list in-place.',
      rubric: 'Assess pointer manipulation.',
    });
    const q2 = await Question.create({
      sessionId: session._id,
      phase: 'project',
      order: 1,
      questionText: 'Explain Socket.io integration in Chat App.',
      rubric: 'Assess socket protocol understanding.',
    });
    const q3 = await Question.create({
      sessionId: session._id,
      phase: 'culture-fit',
      order: 2,
      questionText: 'Why Google?',
      rubric: 'Assess cultural alignment.',
    });
    console.log('Created questions');

    // Create answers
    const a1 = await Answer.create({
      questionId: q1._id,
      sessionId: session._id,
      submittedText: 'function reverse(head) { /* implementation */ }',
      judge0Result: { passed: 3, total: 3, status: 'Accepted' },
      pasteFlag: false,
      navigationLog: [
        new Date(Date.now() - 25 * 60 * 1000),
        new Date(Date.now() - 20 * 60 * 1000)
      ],
    });
    const a2 = await Answer.create({
      questionId: q2._id,
      sessionId: session._id,
      submittedText: 'We use Socket.io for bidirectional communication.',
      pasteFlag: true, // test paste detection
      navigationLog: [
        new Date(Date.now() - 15 * 60 * 1000),
        new Date(Date.now() - 10 * 60 * 1000)
      ],
    });
    const a3 = await Answer.create({
      questionId: q3._id,
      sessionId: session._id,
      submittedText: 'I love Google products and scale.',
      pasteFlag: false,
      navigationLog: [
        new Date(Date.now() - 5 * 60 * 1000),
        new Date(Date.now() - 2 * 60 * 1000)
      ],
    });
    console.log('Created answers');

    // Mock Express req and res
    const req = {
      resource: session,
      params: { sessionId: session._id.toString() },
      user: { id: user._id.toString() },
    };

    let responseData = null;
    let responseStatus = null;
    const res = {
      status: (code) => {
        responseStatus = code;
        return res;
      },
      json: (data) => {
        responseData = data;
        return res;
      },
    };

    console.log('Submitting session...');
    await submitSession(req, res, (err) => {
      if (err) throw err;
    });

    console.log('Response Status:', responseStatus || 200);
    console.log('Report Data:', JSON.stringify(responseData, null, 2));

    // Verify in DB
    const reportInDb = await Report.findOne({ sessionId: session._id });
    console.log('Report in DB:', reportInDb ? 'Found' : 'Not Found');

    const updatedSession = await InterviewSession.findById(session._id);
    console.log('Session Status:', updatedSession.status);
    console.log('Session Total Time Seconds:', updatedSession.totalTimeSeconds);

    const phaseGrades = await PhaseGrade.find({ sessionId: session._id });
    console.log('Number of PhaseGrade documents:', phaseGrades.length);

    const answersInDb = await Answer.find({ sessionId: session._id });
    console.log('Answer 1 timeSpentSeconds:', answersInDb.find(a => a.questionId.toString() === q1._id.toString()).timeSpentSeconds);
    console.log('Answer 2 timeSpentSeconds:', answersInDb.find(a => a.questionId.toString() === q2._id.toString()).timeSpentSeconds);
    console.log('Answer 3 timeSpentSeconds:', answersInDb.find(a => a.questionId.toString() === q3._id.toString()).timeSpentSeconds);

  } catch (e) {
    console.error('Test failed:', e);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

test();
