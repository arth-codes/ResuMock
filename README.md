# ResuMock

**Your resume. Your role. Your mock interview.**

<img width="1743" height="788" alt="image" src="https://github.com/user-attachments/assets/7da6026a-e77e-4697-85bd-7410e508ee3e" />

**An AI-powered mock interview practice platform that generates personalized interview questions from a user's actual resume and target role, runs a realistic timed test (DSA, project-specific, and culture-fit questions), and produces a detailed scored report with a SWOT-style breakdown of strengths and weak points.**


<img width="1672" height="836" alt="image" src="https://github.com/user-attachments/assets/72bae3ed-e15c-4b3e-8a29-37eb6d4825a0" />


## Live Demo
- **App:** https://resumock-app.vercel.app
- **Backend API health check:** https://resumock-app.onrender.com/api/health

> The backend is on Render's free tier, which spins down after inactivity. The first request after idle time may take 30-50 seconds to respond.

## Problem It Solves
Generic interview prep platforms ask the same static question bank to every user. ResuMock generates questions grounded in **your own resume and projects**, tuned to a **specific role and target company difficulty**, and gives structured, per-question feedback — not just a pass/fail score.

## Status
Fully built and deployed — auth, resume management, AI-generated interviews, parallel AI grading, history, and password reset are all live and working. One known limitation remains (code execution — see below).

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, MongoDB (Mongoose) |
| Auth | JWT (httpOnly cookie) + bcrypt |
| AI | Google Gemini API |
| File Storage | Cloudinary |
| Email | Nodemailer (Gmail SMTP) — password reset |
| Deployment | Vercel (frontend) + Render (backend) |

## Core Features
- **Auth** — signup, login, logout, password reset via email, account deletion
- **Resume Library** — upload, parse (AI-extracted skills/projects/experience), manage multiple resumes
- **Role & Company-based Test Setup** — 11 role options; question difficulty inferred from target company
- **Timed Mock Interview** — ~10 questions across DSA, project-specific, and culture-fit categories, free navigation between questions, one continuous master timer
- **AI-Generated Scored Report** — parallel AI grading (3 simultaneous calls), per-question feedback, SWOT analysis, time-per-question breakdown
- **Report Follow-up Chatbot** — ask questions about your own feedback, scoped to the specific question
- **Interview History** — revisit past sessions and full reports
- **Bookmarks** — flag specific questions from past reports to revisit
- **Integrity flags** — paste-event and duplicate-answer detection (soft indicators, not accusations — see PRD for the honest scope of this feature)

## Known Limitations
- **Code execution (DSA questions):** This integration changed providers mid-project. It was originally built on Judge0, then switched to Piston after Judge0's free tier turned out to require payment. Piston's public API subsequently restricted access to authorized users only (Feb 2026), after this project had already integrated it. Self-hosting either service is free and fully supported by both projects, but isn't currently deployed. Contributions and suggestions welcome — see [Judge0's self-hosting guide](https://github.com/judge0/judge0#self-hosted-and-managed-options) or [Piston's repo](https://github.com/engineer-man/piston).
- **Render free tier cold starts:** see Live Demo note above.

## Project Structure
```
resumock/
├── frontend/resumock-app/     # React + TypeScript + Vite + Tailwind
│   └── src/
│       ├── components/        # Button, Card, ChatWidget, ErrorState, Modal,
│       │                        PasswordInput, SidebarNav, Timer, Markdown
│       ├── pages/              # One component per screen
│       ├── lib/                 # api.ts, date.ts
│       └── types/
├── backend/
│   └── src/
│       ├── config/             # db.js
│       ├── controllers/        # One per resource
│       ├── middleware/         # requireAuth, requireOwnership, errorHandler
│       ├── models/              # Mongoose schemas
│       ├── routes/
│       ├── services/            # cloudinary, email, gemini, judge0 (see
│       │                          Known Limitations for what it actually calls)
│       └── tests/                # TestSprite E2E results + manual debug scripts
├── docs/                        # PRD, TRD, App Flow, Backend Schema,
│                                   UI/UX Plan, Implementation Plan
├── .gitignore
└── README.md
```

## Getting Started Locally

**Frontend:**
```bash
cd frontend/resumock-app
npm install
npm run dev
```

**Backend:**
```bash
cd backend
npm install
cp .env.example .env   # fill in your own values
npm start
```

## Environment Variables
See `backend/.env.example` for the full list (MongoDB URI, JWT secret, Gemini API key, Cloudinary credentials, email SMTP credentials). Never commit a real `.env` file.

## Documentation
Full project documentation lives in `/docs`:
- `PRD.md` — Product requirements
- `TRD.md` — Technical requirements, tech stack, security plan, and production learnings
- `APP_FLOW.md` — Screen-by-screen navigation flow
- `BACKEND_SCHEMA.md` — Database schema, API endpoints, and actual folder structure
- `UI_UX_PLAN.md` — Design system and screen inventory
- `IMPLEMENTATION_PLAN.md` — Phased build plan

## Contributing
Built and documented openly as a learning project — this was my first full-stack build, start to finish. Feel free to clone, explore the code, open issues, or submit PRs, especially around the code execution service noted above.

## License
MIT

## Contact
Arth Jha — [arth2006jha@gmail.com](mailto:arth2006jha@gmail.com) — [github.com/arth-codes](https://github.com/arth-codes)
