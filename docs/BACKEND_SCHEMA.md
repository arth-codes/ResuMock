# Backend Schema — ResuMock

Stack: MongoDB (Mongoose) + Express + JWT auth. No RLS (Postgres-only feature) — ownership is enforced via Express middleware on every route instead.

## Actual Folder Structure (as built)
```
backend/src/
├── config/
│   └── db.js
├── controllers/
│   ├── auth.js
│   ├── bookmarks.js
│   ├── history.js
│   ├── interview.js
│   ├── resume.js
│   └── sessionController.js   -- auth session check (GET /api/auth/me), separate
│                                  from InterviewSession model, naming kept distinct
├── middleware/
│   ├── errorHandler.js
│   ├── requireAuth.js
│   └── requireOwnership.js
├── models/
│   ├── answer.js
│   ├── bookmark.js
│   ├── interview_session.js
│   ├── phase_grade.js
│   ├── question.js
│   ├── report.js
│   ├── resume.js
│   └── user.js
├── routes/
│   ├── auth.js
│   ├── bookmarks.js
│   ├── history.js
│   ├── interview.js
│   ├── resume.js
│   └── session.js
├── services/
│   ├── cloudinary.service.js
│   ├── email.service.js       -- added post-launch, for password reset
│   ├── gemini.service.js
│   └── judge0.service.js      -- name kept for continuity; see README "Known
│                                  Limitations" for what it actually calls
├── app.js
└── index.js
```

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
fileName       String, required
cloudinaryUrl  String, required
parsedData     Object  -- { projects: [], skills: [], experience: [] }
uploadedAt     Date, default now
```
Multiple resumes per user, supported from v1 (Resume Library screen).

### interview_sessions
```
_id              ObjectId pk
userId           ObjectId, ref: users, required
resumeId         ObjectId, ref: resumes, required
role             String, enum: [Frontend Developer, Backend Developer, Full-Stack Developer,
                                 Software Engineer, Data Analyst, Data Scientist, ML/AI Engineer,
                                 DevOps Engineer, Mobile Developer, QA/SDET, Cybersecurity]
targetCompany    String
difficulty       String, enum: [easy, medium, hard]  -- inferred by Gemini from targetCompany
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
order          Number
questionText   String, required
rubric         String
```

### answers
```
_id              ObjectId pk
questionId       ObjectId, ref: questions, required, unique
sessionId        ObjectId, ref: interview_sessions, required
submittedText    String
executionResult  Object  -- { status, testCasesPassed, runtime, memory } (dsa phase only;
                             see README known limitations for execution backend used)
timeSpentSeconds Number
pasteFlag        Boolean, default: false
navigationLog    [Date]
```

### phase_grades
```
_id             ObjectId pk
sessionId       ObjectId, ref: interview_sessions, required
phase           String, enum: [dsa, project, culture-fit]
questionScores  [{ questionId, score, feedback, testCasesPassed }]
gradedAt        Date
```
Compound unique index on `(sessionId, phase)`.

### reports
```
_id                   ObjectId pk
sessionId             ObjectId, ref: interview_sessions, required, unique
overallScore          Number
swotSummary           Object
perQuestionBreakdown  [Object]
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

### password_reset_tokens (added post-launch)
```
_id          ObjectId pk
userId       ObjectId, ref: users, required
tokenHash    String, required  -- token itself never stored raw, only its hash
expiresAt    Date, required    -- 30 minutes from creation
used         Boolean, default: false
createdAt    Date, default now
```

## Indexes
- `users.email` — unique
- `resumes: { userId: 1, uploadedAt: -1 }`
- `interview_sessions: { userId: 1, startedAt: -1 }`
- `questions: { sessionId: 1, order: 1 }`
- `answers: { sessionId: 1 }`, `answers.questionId` — unique
- `phase_grades: { sessionId: 1, phase: 1 }` — unique compound
- `reports.sessionId` — unique
- `bookmarks: { userId: 1, createdAt: -1 }`
- `password_reset_tokens: { userId: 1 }`, `tokenHash` — unique

## Authorization (Express middleware, replaces RLS)
- `requireAuth` — verifies the JWT httpOnly cookie, attaches `req.user`
- `requireOwnership(model)` — loads the requested resource, checks `resource.userId.equals(req.user.id)`, else `403`

## API Endpoints

### Auth
```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me                    -- session check, returns current user or 401
PATCH  /api/auth/account                -- update name/email
PATCH  /api/auth/password               -- change password (requires current password)
POST   /api/auth/forgot-password        -- generates reset token, sends email
POST   /api/auth/reset-password         -- { token, newPassword } → verifies + updates
DELETE /api/auth/account                -- delete account + cascade delete all user data
```

### Resume
```
POST   /api/resume/upload
GET    /api/resume
GET    /api/resume/:id
PATCH  /api/resume/:id
DELETE /api/resume/:id
```

### Interview
```
POST   /api/interview/start
GET    /api/interview/:sessionId
PATCH  /api/interview/:sessionId/answers/:questionId
POST   /api/interview/:sessionId/questions/:questionId/run   -- code execution check
                                                                  (see README known limitations)
POST   /api/interview/:sessionId/submit
GET    /api/interview/:sessionId/report
```
Note: `/report/download` (PDF export) was removed from scope early in the project — reports are permanently viewable via History instead.

### History
```
GET    /api/history
GET    /api/history/:sessionId
```

### Report Chatbot
```
POST   /api/report/:sessionId/chat
```

### Bookmarks
```
POST   /api/bookmarks
GET    /api/bookmarks
DELETE /api/bookmarks/:id
```

## Storage (Cloudinary)
```
Folder path: resumes/{userId}/{resumeId}.{ext}
Limit:       5MB per file
Renaming:    resumeId is a generated UUID; original filename kept in resumes.fileName
```

## Cross-Origin Deployment Note
Frontend (Vercel) and backend (Render) are on different domains. Two things were required to make auth cookies work correctly in production:
1. Cookies set with `httpOnly; secure; sameSite: 'none'` in production
2. A Vercel rewrite proxy (`frontend/resumock-app/vercel.json`) forwarding `/api/*` requests to the Render backend, so the browser treats API calls as same-origin (avoids third-party cookie blocking, especially in browsers/incognito modes with strict privacy defaults)
