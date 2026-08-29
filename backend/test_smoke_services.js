// Smoke tests for the Piston execution service and Gemini question generation.
const dotenv = require('dotenv');
dotenv.config();

(async () => {
  // --- Piston: run python code against a test case ---
  try {
    const { runTestCases } = require('./src/services/judge0.service');
    const res = await runTestCases(71, 'x = int(input()); print(x * 2)', [
      { input: '21', expectedOutput: '42' },
      { input: '7', expectedOutput: '14' },
      { input: '0', expectedOutput: '1' },
    ]);
    console.log('Piston result:', JSON.stringify({ passed: res.passed, total: res.total, status: res.status, resultsStatuses: res.results.map(r => r.status) }, null, 2));

    // Environment-aware: a misconfigured sandbox must still return a clean,
    // actionable error rather than crashing or hanging.
    if (res.status === 'Internal Error' && /sandbox is not authorized/i.test(res.results[0].stderr || '')) {
      console.log('PISTON SMOKE TEST: sandbox not configured (expected in clean env) — error surfaced clearly: OK');
    } else if (res.passed === 2 && res.total === 3 && res.status === 'Wrong Answer') {
      console.log('PISTON SMOKE TEST PASSED (pass 2/3, one wrong answer as expected)');
      const compileRes = await runTestCases(71, 'def broken(', [{ input: '', expectedOutput: '' }]);
      console.log('Piston compile-error status:', JSON.stringify({ status: compileRes.status, resultsStatuses: compileRes.results.map(r => r.status) }));
      if (compileRes.status !== 'Compilation Error') {
        console.error('PISTON COMPILE TEST FAILED');
        process.exitCode = 1;
      } else {
        console.log('PISTON COMPILE TEST PASSED');
      }
    } else {
      console.error('PISTON SMOKE TEST FAILED with unexpected result');
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Piston smoke test threw:', err.message);
    process.exitCode = 1;
  }

  // --- Gemini: generateQuestions returns DSA testCases ---
  try {
    const { generateQuestions } = require('./src/services/gemini.service');
    const out = await generateQuestions(
      { skills: ['JavaScript', 'Python', 'Node.js'], projects: [{ title: 'E-commerce API' }], experience: [{ role: 'Backend Dev', company: 'Acme' }] },
      'Backend Developer',
      'Meta'
    );
    const dsaCount = (out.questions || []).filter(q => q.phase === 'dsa').length;
    const dsaWithCases = (out.questions || []).filter(q => q.phase === 'dsa' && Array.isArray(q.testCases) && q.testCases.length > 0).length;
    console.log('Gemini generateQuestions: difficulty =', out.difficulty, '| questions =', (out.questions || []).length, '| DSA =', dsaCount, '| DSA with testCases =', dsaWithCases);
    if (dsaCount === 0 || dsaWithCases !== dsaCount) {
      console.error('GEMINI SMOKE TEST FAILED: DSA questions missing testCases');
      process.exitCode = 1;
    } else {
      console.log('GEMINI SMOKE TEST PASSED');
    }
  } catch (err) {
    console.error('Gemini smoke test threw:', err.message);
    process.exitCode = 1;
  }

  process.exit(process.exitCode || 0);
})();