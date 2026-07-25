# Product Requirements Document (PRD)

## App Name
**ResuMock**

## Tagline
Your resume. Your role. Your mock interview.

## Problem Statement
Generic interview prep platforms ask the same static question bank to every user, regardless of their actual background or the role they're targeting. Students preparing for placements need practice that reflects **their own resume and projects**, tailored to a **specific role and target company difficulty**, with structured feedback on where they're actually weak — not just a pass/fail score. ResuMock solves this by combining resume parsing, role-aware AI question generation, and end-to-end phase-based grading into a single solo practice tool.

## Target Users
- BTech/engineering students preparing for campus placements or off-campus interviews
- Self-taught developers preparing role-specific technical interviews
- Anyone who wants low-stakes, repeatable interview practice without needing a human partner

## Goals
- Let a user practice a realistic, personalized mock interview end-to-end, alone, for free
- Generate interview questions grounded in the user's actual resume content, chosen role, and target company difficulty
- Give structured, per-question feedback organized by category, so practice is actionable

## Non-Goals (Explicitly Out of Scope)
- **No pair mode.** Live two-person collaborative interviews are permanently excluded. This is a solo, AI-only tool.
- No live human interviewer or video/voice interview simulation in v1
- No payment, subscription, or premium tier — entire stack must run on free tiers only
- No true plagiarism detection (would require a paid API or web-crawling) — only paste-event and duplicate-wording integrity flags
- No claim of being a hiring/certification decision — ResuMock produces a *practice readiness report*, not a pass/fail verdict

## Core Features

### 1. Authentication (Landing Page Integrated)
Login/signup form is embedded directly on the landing page — no separate login route. Passwords hashed with bcrypt; sessions managed via JWT in an httpOnly cookie. Every resume, session, and report is tied to a specific authenticated user, with authorization checks preventing cross-user data access.

### 2. Dashboard (Post-Login Hub)
Landing screen after every login. Provides:
- Start new interview entry point
- History of past sessions
- Settings
- Progress trend view (score-over-time across sessions)
- Bookmarked/flagged questions from past reports
- Resume Library access (view, upload, manage multiple resumes)
- Always-available AI assistant chat widget for pre-test questions

### 3. Test Setup
- **Resume selection** — pick from an existing resume in the Resume Library, or upload a new one inline; extracted data parsed and reviewable

### Resume Library (New Core Feature)
Dedicated screen for managing multiple resumes — a grid of uploaded resumes (filename, upload date, "View Resume"), an "Upload New" action, and delete/manage options. Users can maintain different resumes for different roles (e.g., a frontend-focused resume vs. a data-science-focused one) and pick the relevant one per interview session.
- **Role selection** — fixed list: Frontend Developer, Backend Developer, Full-Stack Developer, Software Engineer, Data Analyst, Data Scientist, ML/AI Engineer, DevOps Engineer, Mobile Developer, QA/SDET, Cybersecurity
- **Target company selection** — determines question difficulty tier (easy/medium/hard)
- **Start button** — launches the test screen once all three are set

### 4. Test Screen
- ~10 questions across 3 categories: DSA/coding (2-3), project-specific (3-4), culture-fit/behavioral (2-3)
- One answer box per question (text or code, Monaco editor for coding questions)
- Free **Next / Previous** navigation across all questions
- **One master timer** for the entire test, running continuously — including time spent navigating back to previous questions. Per-question time is derived from navigation timestamps, not separate countdowns.
- **Integrity flags** (not blocking, not accusatory): paste-event detection (large blocks of text pasted in at once vs. typed gradually) and duplicate-wording detection across the user's own answers
- Submit triggers a processing screen, then the report

### 5. Grading (Parallel, Post-Submission)
On submit, three AI grading calls fire **in parallel** — one per phase (DSA, Project, Culture-fit) — rather than gating progress during the test. Each call returns structured per-question scores and feedback. Judge0 results for coding questions are included as input to the DSA grading call.

### 6. Report Screen
- Overall score + per-question score, organized by phase
- SWOT-style analysis (strengths, weaknesses, opportunities to improve, threats/risk areas for the target role)
- Time spent per question
- Pass/fail on test cases for each coding question
- Specific feedback per question: what went wrong, what a stronger answer would have included
- Integrity flags surfaced where relevant
- Follow-up **AI chatbot** to ask questions about any specific question/answer/feedback
- **Return to dashboard** button — the report itself is permanently saved and always reachable again from History

### 7. History
List of all past test sessions with date/time, scores, and the questions asked. Clicking a session reopens its full report.

### 8. Settings
Update account details, log out, delete account.

## Nice-to-Have Features (Future Considerations)
- Voice-based interview mode
- Anonymized peer benchmarking

## User Stories
- As a student, I want to log in right from the landing page without extra navigation, so getting started is frictionless.
- As a student, I want to upload my resume and pick my target role and company, so my mock interview matches what I'll actually face.
- As a student, I want to navigate freely between questions during the test, so I can revisit and revise answers like a real exam.
- As a student, I want my report to explain specifically where I went wrong on each question, so I know what to fix.
- As a student, I want to ask an AI chatbot follow-up questions about my report, so I fully understand my mistakes before moving on.
- As a student, I want to see my past sessions and progress over time, so I know if I'm actually improving.

## Success Metrics
(Portfolio-project framing — reliability/UX metrics, not business metrics)
- % of started interview sessions completed without a technical failure (crash, unrecoverable AI error)
- % of sessions where all 3 phase-grading calls return successfully on the first attempt (parallel call reliability)
- Session resumability works correctly after simulated tab-close/reload
- Full session (setup → test → report) completes within Gemini free-tier rate limits without user-visible errors under normal single-user load
- Report generation (processing screen) completes within an acceptable wait time (target: under ~15 seconds for all 3 parallel grading calls)
