# Backend Schema — ResuMock

Stack: MongoDB (Mongoose) + Express + JWT auth. No RLS (Postgres-only feature) — ownership is enforced via Express middleware on every route instead.

## Entities

### users
```
_id            ObjectId pk
email          String, unique, required
passwordHash   String, required (bcrypt)
name           String
createdAt      Date, default now
```

### resumes
```
_id            ObjectId pk
userId         ObjectId, ref: users, required
fileName       String, required  -- original display name, e.g. "Senior_Eng_v2.pdf"
cloudinaryUrl  String, required
parsedData     Object  -- { projects: [], skills: [], experience: [] }
uploadedAt     Date, default now
```
**Multiple resumes per user, supported from v1** (Resume Library screen) — a user can upload, view, and select from several resumes, choosing which one to use per interview session. `interview_sessions.resumeId` points to whichever resume was active for that session.

### interview_sessions
```
_id              ObjectId pk
userId           ObjectId, ref: users, required
resumeId         ObjectId, ref: resumes, required
role             String, enum: [Frontend Developer, Backend Developer, Full-Stack Developer,
                                 Software Engineer, Data Analyst, Data Scientist, ML/AI Engineer,
                                 DevOps Engineer, Mobile Developer, QA/SDET, Cybersecurity]
targetCompany    String
difficulty       String, enum: [easy, medium, hard]
status           String, enum: [in-progress, completed], default: in-progress
startedAt        Date
submittedAt      Date
totalTimeSeconds Number
```

### questions
```
_id            ObjectId pk
sessionId      ObjectId, ref: interview_sessions, required
phase          String, enum: [dsa, project, culture-fit]
order          Number  -- position for Next/Previous navigation
questionText   String, required
rubric         String
```

### answers
```
_id              ObjectId pk
questionId       ObjectId, ref: questions, required, unique  -- one answer per question
sessionId        ObjectId, ref: interview_sessions, required  -- denormalized for fast lookups
submittedText    String  -- code or free text
judge0Result     Object  -- { status, testCasesPassed, runtime, memory } (dsa phase only)
timeSpentSeconds Number
pasteFlag        Boolean, default: false
navigationLog    [Date]  -- timestamps of focus events, used to compute time-per-question
```

### phase_grades
```
_id             ObjectId pk
sessionId       ObjectId, ref: interview_sessions, required
phase           String, enum: [dsa, project, culture-fit]
questionScores  [{ questionId, score, feedback, testCasesPassed }]
gradedAt        Date
```
Compound unique index on `(sessionId, phase)` — one grading result per phase per session.

### reports
```
_id                   ObjectId pk
sessionId             ObjectId, ref: interview_sessions, required, unique
overallScore          Number
swotSummary           Object  -- { strengths, weaknesses, opportunities, threats }
perQuestionBreakdown  [Object]  -- aggregated from the 3 phase_grades documents
integrityFlags        [Object]  -- { questionId, type: 'paste'|'duplicate', detail }
generatedAt           Date
```

### bookmarks
```
_id          ObjectId pk
userId       ObjectId, ref: users, required
questionId   ObjectId, ref: questions, required
note         String
createdAt    Date, default now
```

## Indexes
- `users.email` — unique
- `resumes: { userId: 1, uploadedAt: -1 }`
- `interview_sessions: { userId: 1, startedAt: -1 }` — powers the History list
- `questions: { sessionId: 1, order: 1 }`
- `answers: { sessionId: 1 }`, `answers.questionId` — unique
- `phase_grades: { sessionId: 1, phase: 1 }` — unique compound
- `reports.sessionId` — unique
- `bookmarks: { userId: 1, createdAt: -1 }`

## Authorization (Express middleware, replaces RLS)
Two middleware functions applied to every protected route:
- `requireAuth` — verifies the JWT httpOnly cookie, attaches `req.user`
- `requireOwnership(model)` — loads the requested resource, checks `resource.userId.equals(req.user.id)`, else `403`

```js
router.get('/api/interview/:sessionId', requireAuth, requireOwnership(InterviewSession), getSession);
```
This is the functional equivalent of a Postgres RLS policy like `read if owner_id = auth.uid()` — just enforced in application code rather than the database layer, since MongoDB has no native row-level security.

## API Endpoints

### Auth
```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/logout
PATCH  /api/auth/account       -- update name/email
DELETE /api/auth/account       -- delete account + cascade delete resumes/sessions
```

### Resume
```
POST   /api/resume/upload      -- upload + parse via Gemini, adds a new resume to the library
GET    /api/resume             -- list all resumes for the logged-in user (Resume Library screen)
GET    /api/resume/:id         -- view one resume's details/parsed data
PATCH  /api/resume/:id         -- correct parsed data
DELETE /api/resume/:id         -- remove a resume from the library
```

### Interview
```
POST   /api/interview/start                          -- { resumeId, role, targetCompany } → generates questions, creates session
GET    /api/interview/:sessionId                      -- fetch session + questions (for resume-on-reload)
PATCH  /api/interview/:sessionId/answers/:questionId   -- autosave an answer on navigation
POST   /api/interview/:sessionId/questions/:questionId/run  -- instant Judge0 check for a coding answer
POST   /api/interview/:sessionId/submit                -- fires 3 parallel grading calls, generates report
GET    /api/interview/:sessionId/report
GET    /api/interview/:sessionId/report/download       -- generates and streams the PDF
```

### History
```
GET    /api/history            -- list all sessions for the logged-in user
GET    /api/history/:sessionId -- full session + report (same shape as report endpoint)
```

### Report Chatbot
```
POST   /api/report/:sessionId/chat   -- { questionId, message } → scoped follow-up answer
```

### Bookmarks
```
POST   /api/bookmarks           -- { questionId, note }
GET    /api/bookmarks
DELETE /api/bookmarks/:id
```

### Dashboard
```
GET    /api/dashboard/progress  -- score-over-time data for the trend chart
```

## Storage (Cloudinary, not Supabase buckets)
```
Folder path: resumes/{userId}/{resumeId}.{ext}
Limit:       5MB per file (matches file-upload-safety requirement in the TRD)
Renaming:    resumeId is a generated UUID, never the user's original filename
             (original filename kept separately in resumes.fileName for display)
```
No hard cap on number of resumes per user for v1 — no tiered free/pro limits, since ResuMock has no paid plan. Worth adding a soft cap (e.g., 10 resumes) later if storage becomes a concern, but not required to launch.
