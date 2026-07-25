# Technical Requirements Document (TRD)

## 1. Tech Stack (100% Free Tier — No Credit Card Required Anywhere)

| Layer | Technology | Free-tier note |
|---|---|---|
| Frontend | React + TypeScript + Vite + Tailwind | Vercel free tier |
| Code Editor | Monaco Editor | Open source, embedded |
| Backend | Node.js + Express | Render free tier |
| Database | MongoDB Atlas (M0) + Mongoose | 512MB free tier |
| Auth | JWT (httpOnly cookie) + bcrypt | No cost, stateless |
| Validation | Zod (server-side) | N/A |
| File Storage | Cloudinary | Free tier, ~25GB |
| Code Execution | Judge0 via RapidAPI Basic plan | Free, ~50 executions/day |
| AI Layer | Google Gemini API (`gemini-2.5-flash`) | Free, no credit card required |
| Deployment | Vercel (frontend) + Render (backend) | Free tiers |

## 2. Auth Design
- **Password hashing:** bcrypt
- **Session mechanism:** JWT, httpOnly cookie
- **Authorization:** every route touching a resume, session, or report verifies `req.user.id` ownership
- **Landing page integration:** login/signup form renders inline on the landing page (modal or embedded section) — there is no separate `/login` route the user must navigate to first

## 3. Interview Flow & Grading Architecture

### Question structure
~10 questions across 3 categories, generated together at test start based on parsed resume + selected role + selected company (difficulty tier):

| Phase | Question count | Focus |
|---|---|---|
| DSA/Coding | 2-3 | Solved in Monaco editor |
| Project-Specific | 3-4 | Grounded in parsed resume/project data |
| Culture-Fit/Behavioral | 2-3 | Text answers |

### Test-taking behavior
- All questions are loaded up front; the user can freely move **Next/Previous** across the entire question set (not gated by phase)
- **One master timer** starts on test launch and runs continuously until submission, including time spent revisiting earlier questions
- Per-question time is computed from timestamps logged on each question-focus/navigation event, not from separate timers
- Each code submission is checked by Judge0 immediately for compile/run/test-case correctness — this is independent of and faster than AI grading, and its result is surfaced to the user instantly (not withheld until the report)

### Grading (post-submission, parallel)
On Submit:
1. Show a processing screen
2. Fire **three AI grading calls in parallel** (one per phase: DSA, Project, Culture-Fit), each including that phase's answers + Judge0 results (for DSA) + rubric
3. Each call returns structured JSON with a **per-question score and feedback**:

```json
{
  "phase": "DSA",
  "questions": [
    { "questionId": "q1", "score": 8, "feedback": "...", "testCasesPassed": "4/5" },
    { "questionId": "q2", "score": 5, "feedback": "..." }
  ]
}
```

4. Once all three calls resolve, aggregate into the final report (overall score, SWOT summary, per-question breakdown, time-per-question, integrity flags)
5. Report is persisted to the database and shown to the user

**Why parallel:** for a single-user portfolio-scale app, running the 3 grading calls in parallel is comfortably within Gemini's free-tier RPM, and gives a faster processing screen than sequential calls. If usage patterns ever change (e.g., many concurrent users), this can be switched to sequential/queued without any other architectural change.

### Integrity flags (not true plagiarism detection)
- **Paste-event detection:** an `onpaste` listener flags when a large block of text is inserted at once rather than typed gradually
- **Duplicate-wording detection:** flags near-identical answers reused across multiple questions by the same user
- Flags are surfaced in the report as soft indicators (e.g., "This answer appears to have been pasted"), never as a block or accusation — this is the honest, free-tier-achievable scope; true plagiarism detection against external sources is out of scope (would require a paid API)

## 4. Data Model (High-Level)

- **User** — id, email, hashed password, createdAt
- **Resume** — id, userId, Cloudinary URL, parsed structured data (projects, skills, experience), uploadedAt
- **InterviewSession** — id, userId, resumeId, role, targetCompany, difficulty, status (in-progress/completed), startedAt, submittedAt, totalTimeSeconds
- **Question** — id, sessionId, phase, category, questionText, rubric
- **Answer** — id, questionId, submittedText/code, Judge0 result (if applicable), timeSpentSeconds, pasteFlag (bool), navigationLog
- **PhaseGrade** — id, sessionId, phase, structured per-question scores/feedback (from grading call)
- **Report** — id, sessionId, overallScore, swotSummary, aggregated per-question data, generatedAt
- **Bookmark** — id, userId, questionId, note (for the "flagged questions" dashboard feature)

## 5. AI Prompting Notes

- **Question generation prompt** inputs: parsed resume JSON, selected role, selected company (used to set difficulty tier — easy/medium/hard), fixed phase/question-count structure
- **Grading prompt** inputs (per phase call): that phase's questions + rubrics, the user's answers, Judge0 results where applicable; output constrained to structured JSON only (explicit instruction: no prose outside the JSON object)
- **Chatbot (report follow-up)** inputs: the specific question, the user's answer, the AI's feedback, and the user's follow-up message — scoped conversation, not a general-purpose chat

## 6. Security Requirements (Plain-Language Reference)

| # | Area | What it means | Implementation |
|---|---|---|---|
| 1 | Exposed Secrets | Never let API keys/passwords leak into code or GitHub | `.env` + `.gitignore`; no keys in frontend code |
| 2 | Rate Limiting | Stop abuse and control AI cost | `express-rate-limit`, tighter caps on `/generate-questions` and `/grade-phase`; 429 on breach |
| 3 | Input Validation | Never trust data straight from the client | Zod schemas server-side for all inputs |
| 4 | Auth & Authorization | Verify identity + verify ownership | bcrypt, JWT httpOnly cookies, resource-ownership checks on every protected route |
| 5 | NoSQL Injection | MongoDB's equivalent of SQL injection | Mongoose schema typing; never build queries from raw concatenated input |
| 6 | CORS | Only your frontend should call your backend | Environment-based CORS config, no wildcard `*` in production |
| 7 | HTTP Security Headers | Extra browser-side safety instructions | `helmet`: CSP, HSTS, clickjacking prevention |
| 8 | File Upload Safety | Resumes are a common attack vector | MIME + magic-byte validation, 5MB cap, UUID renaming before Cloudinary upload |
| 9 | Error Handling | Don't leak internals when something breaks | Generic client-facing errors; structured server-side logging (`pino`) |
| 10 | Dependency Security | Installed packages can have known vulnerabilities | `npm audit` before each deploy; pinned versions on auth-critical packages |
| 11 | XSS Prevention | Don't let injected scripts run in other users' browsers | No `dangerouslySetInnerHTML`, no `eval()`; AI feedback rendered as plain text/React children |
| 12 | Deploy Checklist | Catch misconfigurations before shipping | Env vars set, CORS locked, rate limits active, `helmet` active |

### AI/LLM-Specific Security
- **Prompt injection:** resume text and free-text answers are untrusted content fed into AI prompts. Delimit clearly from system instructions before sending to Gemini.
- **Token budgets:** cap resume text length and answer length before sending to the API.
- **Server-side API keys only:** Gemini/Judge0 keys live exclusively on the Express backend.

## 7. AI Rate-Limit Handling (Free Tier)
- **Request queueing:** avoid firing unrelated AI calls in tight succession outside the intentional 3-parallel grading batch
- **Retry with exponential backoff:** on a `429`, retry automatically (2s → 4s → 8s) before surfacing an error
- **Graceful fallback UI:** if retries are exhausted, show "AI grading is temporarily busy, try again shortly" rather than a broken screen
- **Batched calls:** grading is 3 calls/session (not 10), which is the primary lever for staying inside free-tier limits even with parallel execution

## 8. Deployment Checklist (Pre-Ship Gate)
- [ ] All secrets in Render/Vercel environment variables, not committed to git
- [ ] CORS origin locked to production frontend URL
- [ ] Rate limiting active on AI and code-execution routes
- [ ] `helmet` middleware active
- [ ] `npm audit` run with no unresolved high/critical vulnerabilities
- [ ] File upload validation tested (type, size, renaming)
- [ ] Error responses verified to not leak stack traces in production
- [ ] JWT cookie flags verified (`httpOnly`, `secure`, `sameSite`)
- [ ] Parallel grading calls tested under normal load without hitting Gemini RPM limits
