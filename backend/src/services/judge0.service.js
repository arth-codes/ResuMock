// Sandboxed Code Execution Service using Piston (https://github.com/engineer-man/piston).
// Piston executes untrusted code inside an isolated Docker container, so arbitrary
// code never runs on the backend process itself and no API key is required for a
// self-hosted instance.
//
// Paths to a working sandbox, in order of preference:
//   1. PISTON_URL  -> your own self-hosted Piston instance (recommended for production)
//   2. PISTON_URL  -> the public gateway (emkc.org) with a PISTON_API_KEY that has
//                     been whitelisted authorizes it (the public API stopped being
//                     anonymous on 2026-02-15).
// No credentials are hard-coded here.

const PISTON_URL = process.env.PISTON_URL || 'https://emkc.org/api/v2/piston/execute';
const PISTON_API_KEY = process.env.PISTON_API_KEY || '';

// # Parallel execution of every test case helps latency, but too many in-flight
// # requests can abuse a shared sandbox. The public API is metered; keep this modest.
const MAX_CONCURRENT_RUNS = 4;

const mapLanguage = (id) => {
  const mapping = {
    63: { lang: 'javascript', ext: 'js' },
    71: { lang: 'python', ext: 'py' },
    54: { lang: 'cpp', ext: 'cpp' },
    62: { lang: 'java', ext: 'java' },
    74: { lang: 'typescript', ext: 'ts' },
    50: { lang: 'c', ext: 'c' },
    51: { lang: 'csharp', ext: 'cs' },
    72: { lang: 'ruby', ext: 'rb' },
    60: { lang: 'go', ext: 'go' },
    73: { lang: 'rust', ext: 'rs' },
  };
  return mapping[id];
};

/**
 * Run a single test case in the sandbox and classify the outcome.
 * Returns Piston's compile/run metadata plus a normalized status of
 * Accepted | Compilation Error | Runtime Error | Time Limit Exceeded | Internal Error.
 */
async function executeCase(languageId, sourceCode, stdin = '') {
  const langInfo = mapLanguage(languageId);

  if (!langInfo) {
    return {
      stdout: '',
      stderr: 'Unsupported language selected.',
      status: 'Runtime Error',
      time: '0.00',
      memory: 0,
    };
  }

  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), 20000);

  const body = {
    language: langInfo.lang,
    version: '*',
    files: [{ name: `main.${langInfo.ext}`, content: sourceCode }],
    stdin,
    compile_timeout: 2000,
    run_timeout: 3000,
    run_memory_limit: 128 * 1024, // 128 MB in KB as consumed by Piston
  };
  // # The public gateway requires the whitelisted token in the request body.
  // # Self-hosted instances ignore the extra field, so it is safe to always include.
  if (PISTON_API_KEY) body.authorization = PISTON_API_KEY;

  try {
    const res = await fetch(PISTON_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    const compile = data.compile || {};
    const run = data.run || {};

    let status = 'Accepted';
    let stdout = run.stdout || '';
    let stderr = run.stderr || '';

    if (!res.ok || data.message) {
      status = 'Internal Error';
      if (res.status === 401) {
        stderr = 'The code execution sandbox is not authorized. Configure PISTON_URL to a self-hosted Piston instance, or set PISTON_API_KEY for the public gateway.';
      } else {
        stderr = `Sandbox rejected request (${res.status}). ${data.message || ''}`.trim();
      }
    } else if (compile.code !== 0) {
      status = 'Compilation Error';
      stderr = compile.stderr || compile.output || '';
    } else if (run.signal === 'SIGKILL' || run.signal === 'SIGTERM') {
      status = 'Time Limit Exceeded';
      stderr = run.stderr || 'Execution exceeded the time limit.';
    } else if (run.code !== 0) {
      status = 'Runtime Error';
      stderr = run.stderr || '';
    }

    return {
      stdout,
      stderr,
      status,
      time: typeof run.real_time === 'number' ? run.real_time.toFixed(2) : '0.00',
      // # Piston reports memory in bytes; normalize to KB so callers can show MB.
      memory: Math.round((run.memory || 0) / 1024),
    };
  } catch (err) {
    // # Fetch failures and abort timeouts must surface as clean run metadata,
    // # never crash the request.
    return {
      stdout: '',
      stderr: err.name === 'AbortError' ? 'Execution timed out waiting for the sandbox.' : err.message,
      status: err.name === 'AbortError' ? 'Time Limit Exceeded' : 'Internal Error',
      time: '0.00',
      memory: 0,
    };
  } finally {
    clearTimeout(abortTimer);
  }
}

/**
 * Run code against an array of test cases, comparing trimmed stdout to the
 * expected output so whitespace differences do not false-negative a solution.
 */
async function runTestCases(languageId, sourceCode, testCases = []) {
  const runs = [];
  for (let i = 0; i < testCases.length; i += MAX_CONCURRENT_RUNS) {
    const batch = testCases.slice(i, i + MAX_CONCURRENT_RUNS);
    const batchRuns = await Promise.all(
      batch.map((tc) => executeCase(languageId, sourceCode, tc?.input ?? ''))
    );
    runs.push(...batchRuns);
  }

  const results = runs.map((run, index) => {
    const tc = testCases[index] || { input: '', expectedOutput: '' };
    const actualOutput = (run.stdout ?? '').trim();
    const expectedOutput = (tc.expectedOutput ?? '').trim();

    let status = run.status;
    if (status === 'Accepted' && actualOutput !== expectedOutput) {
      status = 'Wrong Answer';
    }

    return {
      passed: status === 'Accepted',
      input: tc.input,
      expectedOutput,
      actualOutput,
      status,
      time: run.time,
      memory: run.memory,
      stderr: run.stderr ?? null,
    };
  });

  const passed = results.filter((r) => r.passed).length;

  return {
    passed,
    total: results.length,
    results,
    time: results.reduce((max, r) => Math.max(max, parseFloat(r.time) || 0), 0) || null,
    memory: results.reduce((max, r) => Math.max(max, r.memory || 0), 0) || null,
    status: passed === results.length ? 'Accepted' : results.some((r) => r.status === 'Wrong Answer')
      ? 'Wrong Answer'
      : results.length > 0 ? results[0].status : 'Compilation Error',
  };
}

/**
 * Single-shot execution (no test cases) — used by the legacy sessions API.
 */
async function executeCode(languageId, sourceCode, stdin = '') {
  const run = await executeCase(languageId, sourceCode, stdin);
  return {
    stdout: run.stdout,
    stderr: run.stderr,
    status: run.status,
    time: run.time,
    memory: run.memory,
  };
}

module.exports = { executeCode, runTestCases };