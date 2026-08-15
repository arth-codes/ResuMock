// Judge0 CE API: https://judge0.com
// Using native fetch (Node 18+) to avoid adding axios as a dependency.

const JUDGE0_BASE = process.env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_KEY  = process.env.JUDGE0_API_KEY;

const headers = {
  'Content-Type': 'application/json',
  'X-RapidAPI-Key': JUDGE0_KEY,
  'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
};

/**
 * Submit code to Judge0 and wait for result.
 * @param {number} languageId  - Judge0 language ID (e.g. 71 = Python 3, 63 = JavaScript)
 * @param {string} sourceCode  - The user's code
 * @param {string} [stdin=''] - Optional stdin
 * @returns {{ stdout, stderr, status, time, memory }}
 */
async function executeCode(languageId, sourceCode, stdin = '') {
  // Submit the job; Judge0 queues it and returns a token immediately.
  const submitRes = await fetch(`${JUDGE0_BASE}/submissions?base64_encoded=false&wait=false`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ language_id: languageId, source_code: sourceCode, stdin }),
  });

  if (!submitRes.ok) {
    const err = await submitRes.text();
    throw Object.assign(new Error(`Judge0 submission failed: ${err}`), { statusCode: 502 });
  }

  const { token } = await submitRes.json();

  // Poll until Judge0 finishes processing (status id > 2 means done).
  // We cap at 10 polls with 1 s delay to avoid hanging indefinitely.
  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 1000));

    const pollRes = await fetch(
      `${JUDGE0_BASE}/submissions/${token}?base64_encoded=false`,
      { headers }
    );
    const data = await pollRes.json();

    // status.id <= 2 means "In Queue" or "Processing" — keep waiting.
    if (data.status?.id > 2) {
      return {
        stdout: data.stdout ?? null,
        stderr: data.stderr ?? null,
        status: data.status?.description ?? null,
        time: data.time ?? null,
        memory: data.memory ?? null,
      };
    }
  }

  throw Object.assign(new Error('Judge0 execution timed out'), { statusCode: 504 });
}

module.exports = { executeCode };
