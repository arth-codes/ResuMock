const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const app = require('./src/app');

const PORT = 5055;
let server;

async function runTests() {
  try {
    await connectDB();
    console.log('Connected to Database');

    // Start local server
    server = app.listen(PORT, async () => {
      console.log(`Test server running on port ${PORT}`);

      try {
        const baseUrl = `http://localhost:${PORT}/api`;
        let cookieHeader = '';

        // 1. SIGNUP
        console.log('\n--- 1. Testing Signup ---');
        const signupRes = await fetch(`${baseUrl}/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: `stage3g_${Date.now()}@test.com`,
            password: 'password123',
            name: 'Original Name'
          })
        });
        const signupData = await signupRes.json();
        console.log('Signup response:', signupData);
        if (signupRes.status !== 201) throw new Error('Signup failed');

        // Extract cookie
        const rawCookie = signupRes.headers.get('set-cookie');
        if (rawCookie) {
          cookieHeader = rawCookie.split(';')[0];
        }
        console.log('Auth cookie received:', cookieHeader ? 'Yes' : 'No');

        // 2. PATCH account update
        console.log('\n--- 2. Testing PATCH /api/auth/account ---');
        const updateRes = await fetch(`${baseUrl}/auth/account`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': cookieHeader
          },
          body: JSON.stringify({
            name: 'Updated Name',
            email: `updated_stage3g_${Date.now()}@test.com`
          })
        });
        const updateData = await updateRes.json();
        console.log('Update Account response:', updateData);
        if (updateRes.status !== 200) throw new Error('Update account failed');

        // Update cookie if email/token changed (our auth cookie binds to userId, so it should still be valid)

        // 3. Create dummy session & questions to test history & chatbot
        console.log('\n--- Preparing database state for history and chatbot tests ---');
        const userId = signupData.user.id;
        
        // Let's create a Resume, InterviewSession, Question, Answer, and Report directly via mongoose
        const Resume = require('./src/models/resume');
        const InterviewSession = require('./src/models/interview_session');
        const Question = require('./src/models/question');
        const Answer = require('./src/models/answer');
        const Report = require('./src/models/report');
        const Bookmark = require('./src/models/bookmark');

        const resume = await Resume.create({
          userId,
          fileName: 'test_resume.pdf',
          cloudinaryUrl: 'https://cloudinary.com/test.pdf',
          cloudinaryPublicId: 'resumes/test_public_id',
          parsedData: { skills: ['Node.js'] }
        });

        const session = await InterviewSession.create({
          userId,
          resumeId: resume._id,
          role: 'Backend Developer',
          targetCompany: 'Meta',
          difficulty: 'hard',
          status: 'completed',
          startedAt: new Date()
        });

        const question = await Question.create({
          sessionId: session._id,
          phase: 'project',
          order: 0,
          questionText: 'Tell me about Node.js event loop.',
          rubric: 'Assess node event loop knowledge.'
        });

        const answer = await Answer.create({
          questionId: question._id,
          sessionId: session._id,
          submittedText: 'Node.js has a single-threaded event loop that handles async tasks.'
        });

        const report = await Report.create({
          sessionId: session._id,
          overallScore: 90,
          performanceRating: 'Strong Hire',
          summaryText: 'Excellent session.',
          swotSummary: { strengths: ['Node.js knowledge'], weaknesses: [], opportunities: [], threats: [] },
          perQuestionBreakdown: [{
            questionId: question._id.toString(),
            phase: 'project',
            questionTitle: 'Tell me about Node.js...',
            score: 90,
            feedback: 'Perfect understanding of the event loop.',
            timeSpentSeconds: 150
          }],
          integrityFlags: []
        });

        console.log('Dummy database data seeded successfully.');

        // 4. GET history
        console.log('\n--- 4. Testing GET /api/history ---');
        const historyRes = await fetch(`${baseUrl}/history`, {
          method: 'GET',
          headers: { 'Cookie': cookieHeader }
        });
        const historyData = await historyRes.json();
        console.log('History list:', historyData);
        if (historyRes.status !== 200) throw new Error('GET /api/history failed');
        if (historyData.length === 0) throw new Error('No history items found');
        const item = historyData[0];
        if (!item.sessionId || !item.role || !item.overallScore || item.questions || item.answers) {
          throw new Error('History list payload contains incorrect or extra fields');
        }

        // 5. GET history/:sessionId
        console.log('\n--- 5. Testing GET /api/history/:sessionId ---');
        const historyDetailRes = await fetch(`${baseUrl}/history/${session._id}`, {
          method: 'GET',
          headers: { 'Cookie': cookieHeader }
        });
        const historyDetailData = await historyDetailRes.json();
        console.log('History detail keys:', Object.keys(historyDetailData));
        if (historyDetailRes.status !== 200) throw new Error('GET /api/history/:sessionId failed');
        if (!historyDetailData.session || !historyDetailData.questions || !historyDetailData.answers || !historyDetailData.report) {
          throw new Error('History detail payload is missing combined fields');
        }

        // 6. Bookmarks CRUD
        console.log('\n--- 6. Testing Bookmarks CRUD ---');
        
        // POST bookmark
        const postBookmarkRes = await fetch(`${baseUrl}/bookmarks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': cookieHeader
          },
          body: JSON.stringify({
            questionId: question._id.toString(),
            note: 'Important event loop details'
          })
        });
        const postBookmarkData = await postBookmarkRes.json();
        console.log('POST Bookmark response:', postBookmarkData);
        if (postBookmarkRes.status !== 201) throw new Error('POST /api/bookmarks failed');

        // GET bookmarks
        const getBookmarksRes = await fetch(`${baseUrl}/bookmarks`, {
          method: 'GET',
          headers: { 'Cookie': cookieHeader }
        });
        const getBookmarksData = await getBookmarksRes.json();
        console.log('GET Bookmarks list:', getBookmarksData);
        if (getBookmarksRes.status !== 200) throw new Error('GET /api/bookmarks failed');
        if (getBookmarksData.length === 0) throw new Error('No bookmarks found');

        // DELETE bookmark
        const deleteBookmarkRes = await fetch(`${baseUrl}/bookmarks/${postBookmarkData._id}`, {
          method: 'DELETE',
          headers: { 'Cookie': cookieHeader }
        });
        const deleteBookmarkData = await deleteBookmarkRes.json();
        console.log('DELETE Bookmark response:', deleteBookmarkData);
        if (deleteBookmarkRes.status !== 200) throw new Error('DELETE /api/bookmarks/:id failed');

        // Verify bookmark deleted in DB
        const deletedBookmarkCheck = await Bookmark.findById(postBookmarkData._id);
        if (deletedBookmarkCheck) throw new Error('Bookmark was not deleted from DB');

        // 7. Chatbot POST /api/interview/:sessionId/chat
        console.log('\n--- 7. Testing Report Chatbot ---');
        const chatRes = await fetch(`${baseUrl}/interview/${session._id}/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': cookieHeader
          },
          body: JSON.stringify({
            questionId: question._id.toString(),
            message: 'How can I explain callbacks and microtask queue better?'
          })
        });
        const chatData = await chatRes.json();
        console.log('Chatbot response:', chatData);
        if (chatRes.status !== 200) throw new Error('Chatbot request failed');
        if (!chatData.reply) throw new Error('Chatbot response missing reply field');

        // 8. DELETE account
        console.log('\n--- 8. Testing DELETE /api/auth/account ---');
        const deleteAccRes = await fetch(`${baseUrl}/auth/account`, {
          method: 'DELETE',
          headers: { 'Cookie': cookieHeader }
        });
        const deleteAccData = await deleteAccRes.json();
        console.log('DELETE Account response:', deleteAccData);
        if (deleteAccRes.status !== 200) throw new Error('DELETE /api/auth/account failed');

        // Verify database cascade deletes
        const userCheck = await require('./src/models/user').findById(userId);
        const resumeCheck = await Resume.findOne({ userId });
        const sessionCheck = await InterviewSession.findOne({ userId });
        const questionCheck = await Question.findOne({ sessionId: session._id });
        const answerCheck = await Answer.findOne({ sessionId: session._id });
        const reportCheck = await Report.findOne({ sessionId: session._id });

        console.log('Cascade Delete DB Verification:');
        console.log('  User deleted:', !userCheck);
        console.log('  Resumes deleted:', !resumeCheck);
        console.log('  Sessions deleted:', !sessionCheck);
        console.log('  Questions deleted:', !questionCheck);
        console.log('  Answers deleted:', !answerCheck);
        console.log('  Reports deleted:', !reportCheck);

        if (userCheck || resumeCheck || sessionCheck || questionCheck || answerCheck || reportCheck) {
          throw new Error('Cascade deletion failed to clear one or more related collections');
        }

        console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY! Stage 3g is robust.');

      } catch (err) {
        console.error('Test run failed inside server block:', err);
      } finally {
        // Shutdown server and DB
        server.close(() => {
          console.log('Test server shut down.');
          mongoose.disconnect().then(() => {
            console.log('Disconnected from DB.');
            process.exit(0);
          });
        });
      }
    });

  } catch (err) {
    console.error('Initial DB Connection or start failed:', err);
    process.exit(1);
  }
}

runTests();
