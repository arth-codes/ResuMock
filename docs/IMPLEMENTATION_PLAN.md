# Implementation Plan — ResuMock (Full Build: Creation → Testing)

## Approach Summary
Four sequential stages, each its own set of Antigravity sessions — never mixed within one session, to keep context (and tokens) small:
1. **Static HTML/CSS** — every screen, no React/TS/Vite yet, built from the locked Stitch designs
2. **React + TypeScript + Vite conversion** — componentize the static pages, wire routing, integrate 21st.dev for interactive elements
3. **Backend** — Express/MongoDB/auth/AI/Judge0, built independently of the frontend
4. **Integration + Testing + Deployment** — wire frontend to backend, security pass, deploy

Screens in scope (9 total): Landing/Login, Dashboard, Resume Library, Test Setup, Test Screen, Processing, Report, History, Settings — plus the reusable Error/Empty State component.

## Token-Saving Rules (Apply Throughout)
- One screen/module per Antigravity session — start fresh sessions per phase, don't extend one long session
- Feed only the relevant excerpt (one screen's Stitch `code.html` + the matching section of UI_UX_PLAN.md/APP_FLOW.md), not entire documents
- Lock and approve each output before moving on — cap revisions at 2-3 per session; if not right by then, end the session and start a more specific one
- Maintain and reference the component inventory rather than letting Antigravity regenerate existing components

---

## Stage 1 — Static HTML/CSS (Today)
Goal: every screen exists as a real, styled, clickable HTML page — plain `<a href>` links between pages, no framework yet.

- Use each screen's exported Stitch `code.html` as the starting point (already close to final)
- Antigravity's job here: clean up the exported code, ensure consistent shared CSS (one stylesheet, not per-page duplicated styles), wire basic navigation links between pages matching APP_FLOW.md, and build out the Resume Library page from its Stitch export
- Confirm the Error/Empty State component (4 variants) exists as reusable HTML/CSS blocks, not just a Stitch mockup
- **Deliverable:** a folder of linked static HTML pages, one shared CSS file, viewable by opening in a browser — no build step needed yet

## Stage 2 — React + TypeScript + Vite Conversion
Goal: convert the approved static pages into a real, componentized frontend.

- Scaffold Vite + React + TypeScript + Tailwind project
- Move the shared CSS values into `tailwind.config` as design tokens (colors, spacing, typography from DESIGN.md) — one-time setup that makes every later screen faster to convert
- Convert each HTML page into a React component + set up React Router matching APP_FLOW.md's navigation
- **21st.dev integration** (see prompt guidance below) for buttons, cards, modals, form inputs, and the chat widget — restyled to the locked tokens
- Still using placeholder/static data — no backend calls yet
- **Deliverable:** fully click-through React app, all 9 screens, real components, no live data

## Stage 3 — Backend (Can Run in Parallel With Stage 2 If You Have Bandwidth)
Goal: a working Express API matching BACKEND_SCHEMA.md, independent of the frontend being done.

- Express server, MongoDB Atlas connection, Mongoose schemas (users, resumes, interview_sessions, questions, answers, phase_grades, reports, bookmarks)
- JWT auth (signup/login/logout) + `requireAuth`/`requireOwnership` middleware
- Security middleware from day one: `helmet`, CORS config, `express-rate-limit`, Zod validation
- Cloudinary integration for resume upload (Resume Library backend: list/upload/view/delete)
- Gemini integration: resume parsing, question generation, phase grading (3 parallel calls), report chatbot
- Judge0 integration for code execution
- **Deliverable:** a tested-in-isolation API (via Postman/Thunder Client or similar) that fulfills every endpoint in BACKEND_SCHEMA.md

## Stage 4 — Integration, Security Pass, Testing, Deployment
Goal: connect frontend to backend, verify it holds together, ship it.

**Integration:**
- Replace placeholder data in every React screen with real API calls
- Wire the full session flow end-to-end: login → resume select/upload → test setup → test → submit → processing → report → history

**Security pass** (run the TRD's deployment checklist explicitly):
- Env vars set correctly on Render/Vercel, nothing committed to git
- CORS locked to production frontend URL
- Rate limits verified on AI/code-execution routes
- File upload validation tested with a real oversized/wrong-type file
- Error responses checked to not leak stack traces
- `npm audit` run, high/critical issues resolved

**Functional testing checklist:**
- [ ] Signup/login/logout work; wrong password rejected correctly
- [ ] One user cannot access another user's resumes/sessions/reports (ownership check)
- [ ] Resume upload + parsing produces reasonable structured data across 2-3 different real resumes
- [ ] Resume Library correctly lists, views, and deletes multiple resumes
- [ ] Question generation produces the right count/mix (2-3 DSA, 3-4 project, 2-3 culture-fit) for at least 3 different role/company combinations
- [ ] Master timer runs correctly across Next/Previous navigation, doesn't reset
- [ ] Judge0 run-check returns correct pass/fail on a known-correct and a known-incorrect solution
- [ ] Submit triggers all 3 grading calls in parallel and the report aggregates correctly
- [ ] Integrity flags trigger on a deliberately pasted answer and don't false-positive on normal typing
- [ ] Report chatbot answers follow-up questions scoped to the right question/answer
- [ ] History correctly lists past sessions and reopens their reports
- [ ] Error/empty states render correctly (test by simulating a network failure and an empty history)
- [ ] Mobile/tablet responsiveness check on Test Screen and Report Screen specifically

**Deployment:**
- Deploy backend to Render, frontend to Vercel
- Full end-to-end run on the *deployed* version, not just localhost
- Reserve buffer time — deployment issues (env var mismatches, CORS surprises) are extremely common on first deploy

---

## Priority Tiers (If Time Runs Short)
**Must-have:** auth, resume upload + library, question generation, test-taking flow, Judge0, grading, report display, deployment.

**Should-have:** History, resume parse review/edit step, integrity flags, Settings account management.

**Nice-to-have (cut first):** report chatbot, progress trends, bookmarks, delete-account polish.
