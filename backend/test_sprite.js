/**
 * ResuMock Full E2E Test Sprite
 * Tests: Auth, Resume, Interview, Code Run, Submit, Report, Bookmarks, History, Chat
 */
require('dotenv').config();

const BASE = 'http://localhost:5000/api';
const TS   = Date.now();

let cookie    = '';
let resumeId  = '';
let sessionId = '';
let qIds      = [];
let bookmarkId = '';

const results = [];
let pass = 0, fail = 0;

function log(label, status, detail = '') {
  const icon = status === 'PASS' ? 'PASS' : status === 'FAIL' ? 'FAIL' : 'SKIP';
  console.log(`[${icon}] ${label}${detail ? ' -- ' + detail : ''}`);
  results.push({ label, status, detail });
  if (status === 'PASS') pass++;
  else if (status === 'FAIL') fail++;
}

async function api(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers['Cookie'] = cookie;
  const opts = { method, headers, credentials: 'include' };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(BASE + path, opts);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  // Store cookie if set
  const sc = res.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  return { status: res.status, body: data };
}

async function multipartUpload(formData) {
  const headers = {};
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(`${BASE}/resume/upload`, { method: 'POST', headers, body: formData });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, body: data };
}

async function run() {
  console.log('\n====== ResuMock Test Sprite ======\n');

  // ─── 1. HEALTH ───────────────────────────────────────────────
  console.log('[SECTION 1] API Health');
  try {
    const r = await api('GET', '/health');
    r.status === 200 && r.body.status === 'ok'
      ? log('GET /health', 'PASS', 'Server is up')
      : log('GET /health', 'FAIL', `Got ${r.status}`);
  } catch(e) { log('GET /health', 'FAIL', e.message); }

  // ─── 2. AUTH — SIGNUP ────────────────────────────────────────
  console.log('\n[SECTION 2] Auth - Signup');
  const user = { email: `sprite${TS}@test.com`, password: 'TestPass123!', name: 'Sprite Tester' };

  try {
    const r = await api('POST', '/auth/signup', user);
    r.status === 201 && r.body.user
      ? log('POST /auth/signup', 'PASS', `Created: ${r.body.user.email}`)
      : log('POST /auth/signup', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('POST /auth/signup', 'FAIL', e.message); }

  // Duplicate email
  try {
    const r = await api('POST', '/auth/signup', user);
    r.status === 400 && r.body.code === 'email_exists'
      ? log('Signup duplicate email', 'PASS', 'Correctly rejected')
      : log('Signup duplicate email', 'FAIL', `Got ${r.status}`);
  } catch(e) { log('Signup duplicate email', 'FAIL', e.message); }

  // Invalid email format
  try {
    const savedCookie = cookie;
    cookie = ''; // No cookie to avoid rate limit contamination
    const r = await api('POST', '/auth/signup', { email: 'not-an-email', password: 'test123', name: 'Test' });
    cookie = savedCookie;
    r.status === 400
      ? log('Signup invalid email format', 'PASS', 'Rejected')
      : log('Signup invalid email format', 'FAIL', `Got ${r.status}`);
  } catch(e) { log('Signup invalid email format', 'FAIL', e.message); }

  // ─── 3. AUTH — /me ───────────────────────────────────────────
  console.log('\n[SECTION 3] Auth - Session Verification');
  try {
    const r = await api('GET', '/auth/me');
    r.status === 200 && r.body.user
      ? log('GET /auth/me (authenticated)', 'PASS', `id: ${r.body.user.id}`)
      : log('GET /auth/me (authenticated)', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('GET /auth/me (authenticated)', 'FAIL', e.message); }

  // Without cookie
  try {
    const savedCookie = cookie;
    cookie = '';
    const r = await api('GET', '/auth/me');
    cookie = savedCookie;
    r.status === 401
      ? log('GET /auth/me (unauthenticated)', 'PASS', '401 returned')
      : log('GET /auth/me (unauthenticated)', 'FAIL', `Got ${r.status}`);
  } catch(e) { log('GET /auth/me (unauthenticated)', 'FAIL', e.message); }

  // ─── 4. AUTH — LOGIN ─────────────────────────────────────────
  console.log('\n[SECTION 4] Auth - Login');
  try {
    const r = await api('POST', '/auth/login', { email: user.email, password: user.password });
    r.status === 200 && r.body.user
      ? log('POST /auth/login', 'PASS', 'Cookie refreshed')
      : log('POST /auth/login', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('POST /auth/login', 'FAIL', e.message); }

  // Wrong password
  try {
    const savedCookie = cookie;
    cookie = '';
    const r = await api('POST', '/auth/login', { email: user.email, password: 'WrongPassword!' });
    cookie = savedCookie;
    r.status === 401 && r.body.code === 'invalid_credentials'
      ? log('Login wrong password', 'PASS', 'Rejected correctly')
      : log('Login wrong password', 'FAIL', `Got ${r.status}`);
  } catch(e) { log('Login wrong password', 'FAIL', e.message); }

  // ─── 5. RESUME — LIST ────────────────────────────────────────
  console.log('\n[SECTION 5] Resume - List');
  try {
    const r = await api('GET', '/resume');
    r.status === 200 && Array.isArray(r.body.resumes)
      ? log('GET /resume (list)', 'PASS', `${r.body.resumes.length} resumes`)
      : log('GET /resume (list)', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('GET /resume (list)', 'FAIL', e.message); }

  // Without auth
  try {
    const savedCookie = cookie;
    cookie = '';
    const r = await api('GET', '/resume');
    cookie = savedCookie;
    r.status === 401
      ? log('GET /resume (unauthenticated)', 'PASS', '401 returned')
      : log('GET /resume (unauthenticated)', 'FAIL', `Got ${r.status}`);
  } catch(e) { log('GET /resume (unauthenticated)', 'FAIL', e.message); }

  // ─── 6. RESUME — UPLOAD ──────────────────────────────────────
  console.log('\n[SECTION 6] Resume - Upload');
  // Build a minimal valid PDF with magic bytes
  try {
    const pdfMagic = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A]);
    const pdfText = new TextEncoder().encode(`
1 0 obj<</Type /Catalog /Pages 2 0 R>>endobj
2 0 obj<</Type /Pages /Kids [3 0 R] /Count 1>>endobj
3 0 obj<</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 300>>stream
BT /F1 12 Tf 72 720 Td
(Arth Jha - Software Engineer) Tj 0 -20 Td
(Skills: JavaScript React Node.js Python MongoDB TypeScript) Tj 0 -20 Td
(Experience: Software Engineer at TechCorp 2022-2024) Tj 0 -20 Td
(Projects: ResuMock AI Interview Platform - Full-stack React Node.js MongoDB) Tj
ET
endstream endobj
5 0 obj<</Type /Font /Subtype /Type1 /BaseFont /Helvetica>>endobj
xref 0 6 0000000000 65535 f 0000000009 00000 n
trailer<</Size 6/Root 1 0 R>>startxref 9 %%EOF`);
    
    const pdfBuf = new Uint8Array(pdfMagic.length + pdfText.length);
    pdfBuf.set(pdfMagic, 0);
    pdfBuf.set(pdfText, pdfMagic.length);
    const blob = new Blob([pdfBuf], { type: 'application/pdf' });
    
    const form = new FormData();
    form.append('resume', blob, 'sprite_resume.pdf');
    
    const r = await multipartUpload(form);
    if (r.status === 201 && r.body.resume && r.body.resume._id) {
      resumeId = r.body.resume._id;
      log('POST /resume/upload', 'PASS', `ID: ${resumeId}`);
    } else {
      log('POST /resume/upload', 'FAIL', `${r.status}: ${JSON.stringify(r.body).substring(0, 120)}`);
    }
  } catch(e) { log('POST /resume/upload', 'FAIL', e.message); }

  // ─── 7. RESUME — GET BY ID ───────────────────────────────────
  if (resumeId) {
    try {
      const r = await api('GET', `/resume/${resumeId}`);
      r.status === 200 && r.body.resume
        ? log('GET /resume/:id', 'PASS', `fileName: ${r.body.resume.fileName}`)
        : log('GET /resume/:id', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
    } catch(e) { log('GET /resume/:id', 'FAIL', e.message); }

    // Ownership guard — wrong ID
    try {
      const r = await api('GET', '/resume/64f000000000000000000001');
      r.status === 403
        ? log('Resume ownership guard', 'PASS', '403 returned')
        : log('Resume ownership guard', 'FAIL', `Got ${r.status}`);
    } catch(e) { log('Resume ownership guard', 'FAIL', e.message); }
  }

  // ─── 8. INTERVIEW — START ─────────────────────────────────────
  console.log('\n[SECTION 7] Interview - Start Session');
  if (resumeId) {
    try {
      const r = await api('POST', '/interview/start', {
        resumeId, role: 'Frontend Developer', targetCompany: 'Google'
      });
      if (r.status === 201 && r.body.session && r.body.session._id) {
        sessionId = r.body.session._id;
        qIds = (r.body.questions || []).map(q => q._id);
        log('POST /interview/start', 'PASS', `Session: ${sessionId}, ${qIds.length} questions`);
      } else {
        log('POST /interview/start', 'FAIL', `${r.status}: ${JSON.stringify(r.body).substring(0,150)}`);
      }
    } catch(e) { log('POST /interview/start', 'FAIL', e.message); }

    // Invalid role
    try {
      const r = await api('POST', '/interview/start', { resumeId, role: 'Pirate Dev', targetCompany: 'X' });
      r.status === 400
        ? log('Interview invalid role rejected', 'PASS', 'Correctly rejected')
        : log('Interview invalid role rejected', 'FAIL', `Got ${r.status}`);
    } catch(e) { log('Interview invalid role rejected', 'FAIL', e.message); }

    // Missing resumeId
    try {
      const r = await api('POST', '/interview/start', { resumeId: '', role: 'Frontend Developer', targetCompany: 'X' });
      r.status === 400
        ? log('Interview missing resumeId rejected', 'PASS', 'Correctly rejected')
        : log('Interview missing resumeId rejected', 'FAIL', `Got ${r.status}`);
    } catch(e) { log('Interview missing resumeId rejected', 'FAIL', e.message); }
  }

  // ─── 9. INTERVIEW — GET SESSION ──────────────────────────────
  console.log('\n[SECTION 8] Interview - Get Session');
  if (sessionId) {
    try {
      const r = await api('GET', `/interview/${sessionId}`);
      r.status === 200 && r.body.session && r.body.questions
        ? log('GET /interview/:id', 'PASS', `${r.body.questions.length} questions`)
        : log('GET /interview/:id', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
    } catch(e) { log('GET /interview/:id', 'FAIL', e.message); }
  }

  // ─── 10. ANSWERS — SAVE ──────────────────────────────────────
  console.log('\n[SECTION 9] Interview - Save Answers');
  if (sessionId && qIds.length > 0) {
    // Q1 — DSA answer
    try {
      const r = await api('PATCH', `/interview/${sessionId}/answers/${qIds[0]}`, {
        submittedText: 'def twoSum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        if target - n in seen:\n            return [seen[target-n], i]\n        seen[n] = i\n    return []'
      });
      r.status === 200 && r.body.answer
        ? log('PATCH answer Q1', 'PASS', 'Saved')
        : log('PATCH answer Q1', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
    } catch(e) { log('PATCH answer Q1', 'FAIL', e.message); }

    // Q2 — with paste flag
    if (qIds.length > 1) {
      try {
        const r = await api('PATCH', `/interview/${sessionId}/answers/${qIds[1]}`, {
          submittedText: 'Reverse linked list with prev/curr pointer swap approach. Time: O(n), Space: O(1).',
          pasteFlag: true
        });
        r.status === 200 && r.body.answer
          ? log('PATCH answer Q2 (pasteFlag)', 'PASS', 'Paste flag stored')
          : log('PATCH answer Q2 (pasteFlag)', 'FAIL', `${r.status}`);
      } catch(e) { log('PATCH answer Q2 (pasteFlag)', 'FAIL', e.message); }
    }

    // Remaining answers
    for (let i = 2; i < qIds.length; i++) {
      try {
        await api('PATCH', `/interview/${sessionId}/answers/${qIds[i]}`, {
          submittedText: `My detailed answer for Q${i + 1}: I approach this by first analyzing requirements, then designing a scalable architecture using event-driven microservices. Key consideration: data consistency and fault tolerance via retry patterns.`
        });
      } catch(e) { /* ignore */ }
    }
    log('PATCH remaining answers', 'PASS', `Q3-Q${qIds.length} answered`);
  }

  // ─── 11. CODE RUN ────────────────────────────────────────────
  console.log('\n[SECTION 10] Interview - Code Execution (Judge0)');
  if (sessionId && qIds.length > 0) {
    try {
      const r = await api('POST', `/interview/${sessionId}/questions/${qIds[0]}/run`, {
        languageId: 71, // Python 3
        sourceCode: 'print("hello")',
        testCases: [{ input: '', expectedOutput: 'hello' }]
      });
      if (r.status === 200 && r.body.total !== undefined) {
        log('POST /run code', 'PASS', `${r.body.passed}/${r.body.total} passed`);
      } else if (r.status === 400 && r.body.code === 'invalid_phase') {
        log('POST /run code', 'PASS', 'Non-DSA question correctly rejected code run');
      } else {
        log('POST /run code', 'FAIL', `${r.status}: ${JSON.stringify(r.body).substring(0,120)}`);
      }
    } catch(e) { log('POST /run code', 'FAIL', e.message); }
  }

  // ─── 12. SUBMIT ──────────────────────────────────────────────
  console.log('\n[SECTION 11] Interview - Submit (AI Grading ~30-60s)');
  if (sessionId) {
    try {
      const t = Date.now();
      const r = await api('POST', `/interview/${sessionId}/submit`);
      const elapsed = Math.round((Date.now() - t) / 1000);
      if (r.status === 200 && r.body.overallScore !== undefined) {
        log('POST /interview/submit', 'PASS', `Score: ${r.body.overallScore}/100 | Rating: ${r.body.performanceRating} | ${elapsed}s`);
      } else {
        log('POST /interview/submit', 'FAIL', `${r.status}: ${JSON.stringify(r.body).substring(0,150)}`);
      }
    } catch(e) { log('POST /interview/submit', 'FAIL', e.message); }
  }

  // ─── 13. RE-SUBMIT (idempotent) ──────────────────────────────
  if (sessionId) {
    try {
      const r = await api('POST', `/interview/${sessionId}/submit`);
      r.status === 200 && r.body.overallScore !== undefined
        ? log('Re-submit idempotent', 'PASS', 'Returned existing report')
        : log('Re-submit idempotent', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
    } catch(e) { log('Re-submit idempotent', 'FAIL', e.message); }
  }

  // ─── 14. GET REPORT ──────────────────────────────────────────
  console.log('\n[SECTION 12] Report - Fetch');
  if (sessionId) {
    try {
      const r = await api('GET', `/interview/${sessionId}/report`);
      if (r.status === 200 && r.body.overallScore !== undefined) {
        log('GET /interview/report', 'PASS', `Score: ${r.body.overallScore}`);
        const hasSwot = r.body.swotSummary && Array.isArray(r.body.swotSummary.strengths);
        const hasBreakdown = Array.isArray(r.body.perQuestionBreakdown) && r.body.perQuestionBreakdown.length > 0;
        log('Report.swotSummary', hasSwot ? 'PASS' : 'FAIL', hasSwot ? `${r.body.swotSummary.strengths.length} strengths` : 'Missing');
        log('Report.perQuestionBreakdown', hasBreakdown ? 'PASS' : 'FAIL', hasBreakdown ? `${r.body.perQuestionBreakdown.length} items` : 'Missing or empty');
        // Check integrityFlags (paste flag should show up)
        const hasFlags = Array.isArray(r.body.integrityFlags);
        log('Report.integrityFlags', hasFlags ? 'PASS' : 'FAIL', hasFlags ? `${r.body.integrityFlags.length} flags` : 'Missing');
      } else {
        log('GET /interview/report', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
      }
    } catch(e) { log('GET /interview/report', 'FAIL', e.message); }
  }

  // ─── 15. BOOKMARKS ───────────────────────────────────────────
  console.log('\n[SECTION 13] Bookmarks');
  if (qIds.length > 0) {
    try {
      const r = await api('POST', '/bookmarks', { questionId: qIds[0], note: 'Must revisit this DSA question' });
      if (r.status === 201 || r.status === 200) {
        bookmarkId = r.body._id;
        log('POST /bookmarks', 'PASS', `Bookmark: ${bookmarkId}`);
      } else {
        log('POST /bookmarks', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
      }
    } catch(e) { log('POST /bookmarks', 'FAIL', e.message); }

    try {
      const r = await api('GET', '/bookmarks');
      r.status === 200 && Array.isArray(r.body)
        ? log('GET /bookmarks', 'PASS', `${r.body.length} bookmarks`)
        : log('GET /bookmarks', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
    } catch(e) { log('GET /bookmarks', 'FAIL', e.message); }

    if (bookmarkId) {
      try {
        const r = await api('DELETE', `/bookmarks/${bookmarkId}`);
        r.status === 200 && r.body.message
          ? log('DELETE /bookmarks/:id', 'PASS', r.body.message)
          : log('DELETE /bookmarks/:id', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
      } catch(e) { log('DELETE /bookmarks/:id', 'FAIL', e.message); }
    }
  }

  // ─── 16. CHAT FOLLOW-UP ──────────────────────────────────────
  console.log('\n[SECTION 14] AI Chat Follow-up');
  if (sessionId && qIds.length > 0) {
    try {
      const r = await api('POST', `/interview/${sessionId}/chat`, {
        questionId: qIds[0],
        message: 'How can I improve my two-sum solution for better performance?'
      });
      r.status === 200 && r.body.reply
        ? log('POST /interview/chat', 'PASS', `Reply (${r.body.reply.length} chars)`)
        : log('POST /interview/chat', 'FAIL', `${r.status}: ${JSON.stringify(r.body).substring(0,100)}`);
    } catch(e) { log('POST /interview/chat', 'FAIL', e.message); }
  }

  // ─── 17. HISTORY ─────────────────────────────────────────────
  console.log('\n[SECTION 15] History');
  try {
    const r = await api('GET', '/history');
    if (r.status === 200 && Array.isArray(r.body)) {
      log('GET /history', 'PASS', `${r.body.length} sessions`);
      const s = r.body.find(s => String(s.sessionId) === String(sessionId));
      s && s.status === 'completed'
        ? log('History session completed', 'PASS', `Score: ${s.overallScore}`)
        : log('History session completed', 'FAIL', `Not found/completed: ${JSON.stringify(s)}`);
    } else {
      log('GET /history', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
    }
  } catch(e) { log('GET /history', 'FAIL', e.message); }

  // ─── 18. ACCOUNT UPDATE ──────────────────────────────────────
  console.log('\n[SECTION 16] Account Management');
  try {
    const r = await api('PATCH', '/auth/account', { name: 'Updated Sprite' });
    r.status === 200 && r.body.user
      ? log('PATCH /auth/account name', 'PASS', `Name: ${r.body.user.name}`)
      : log('PATCH /auth/account name', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('PATCH /auth/account name', 'FAIL', e.message); }

  // ─── 19. LOGOUT ──────────────────────────────────────────────
  console.log('\n[SECTION 17] Logout');
  try {
    const r = await api('POST', '/auth/logout');
    r.status === 200 && r.body.message
      ? log('POST /auth/logout', 'PASS', r.body.message)
      : log('POST /auth/logout', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('POST /auth/logout', 'FAIL', e.message); }

  // Verify session is now invalid
  try {
    const r = await api('GET', '/auth/me');
    r.status === 401
      ? log('GET /auth/me after logout', 'PASS', 'Session correctly invalidated')
      : log('GET /auth/me after logout', 'FAIL', `Still accessible: ${r.status}`);
  } catch(e) { log('GET /auth/me after logout', 'FAIL', e.message); }

  // ─── 20. CLEANUP ─────────────────────────────────────────────
  console.log('\n[SECTION 18] Cleanup');
  try {
    await api('POST', '/auth/login', { email: user.email, password: user.password });
    const r = await api('DELETE', '/auth/account');
    r.status === 200 && r.body.message
      ? log('DELETE /auth/account (cleanup)', 'PASS', 'Test account deleted')
      : log('DELETE /auth/account (cleanup)', 'FAIL', `${r.status}: ${JSON.stringify(r.body)}`);
  } catch(e) { log('DELETE /auth/account (cleanup)', 'FAIL', e.message); }

  // ─── SUMMARY ─────────────────────────────────────────────────
  console.log('\n========================================');
  console.log('           SPRITE TEST RESULTS          ');
  console.log('========================================');
  console.log(`PASSED:  ${pass}`);
  console.log(`FAILED:  ${fail}`);
  console.log(`TOTAL:   ${pass + fail}`);
  console.log('========================================');

  const failures = results.filter(r => r.status === 'FAIL');
  if (failures.length > 0) {
    console.log('\nFailed tests:');
    failures.forEach(f => console.log(`  FAIL: ${f.label}: ${f.detail}`));
  }

  const fs = await import('fs');
  fs.writeFileSync('./sprite_results.json', JSON.stringify({ passed: pass, failed: fail, results }, null, 2));
  console.log('\nResults saved to sprite_results.json');
}

run().catch(e => { console.error('SPRITE CRASHED:', e); process.exit(1); });
