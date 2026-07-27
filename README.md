# ResuMock

**Your resume. Your role. Your mock interview.**

An AI-powered mock interview practice platform that generates personalized interview questions from a user's actual resume and target role, runs a realistic timed test (DSA, project-specific, and culture-fit questions), and produces a detailed scored report with a SWOT-style breakdown of strengths and weak points.

## Problem It Solves

Generic interview prep platforms ask the same static question bank to every user. ResuMock generates questions grounded in **your own resume and projects**, tuned to a **specific role and target company difficulty**, and gives structured, per-question feedback — not just a pass/fail score.

## Current Status

🚧 **In active development.** Currently on the frontend build:
- ✅ Stage 1 — Static HTML/CSS pages (all 9 screens designed and approved)
- ✅ Stage 2 — React + TypeScript + Vite + Tailwind conversion (in progress)
- ⬜ Stage 3 — Backend (Express, MongoDB, AI integration, Judge0)
- ⬜ Stage 4 — Integration, security pass, deployment

No backend exists yet — the current app runs entirely on mock/placeholder data.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| UI Components | Custom components + [21st.dev](https://21st.dev) (shadcn-based) |
| Code Editor | Monaco Editor |
| Backend (planned) | Node.js, Express, MongoDB (Mongoose) |
| Auth (planned) | JWT (httpOnly cookie) + bcrypt |
| AI (planned) | Google Gemini API |
| Code Execution (planned) | Judge0 |
| File Storage (planned) | Cloudinary |
| Deployment (planned) | Vercel (frontend) + Render (backend) |

## Core Features

- **Resume Library** — upload, parse, and manage multiple resumes
- **Role & Company-based Test Setup** — question difficulty scales to target company
- **Timed Mock Interview** — ~10 questions across DSA, project-specific, and culture-fit categories, with free question navigation
- **In-browser Code Execution** — instant correctness checks via Judge0
- **AI-Generated Scored Report** — per-question feedback, SWOT analysis, time-per-question breakdown
- **Report Follow-up Chatbot** — ask questions about your own feedback
- **Interview History** — revisit past sessions and reports

## Project Structure

```
resumock/
├── frontend/       # React + TypeScript + Vite + Tailwind app
├── backend/        # Express API (Stage 3 — not yet built)
├── docs/           # PRD, TRD, App Flow, Backend Schema, UI/UX Plan, Implementation Plan
├── .gitignore
└── README.md
```

## Getting Started (Frontend)

```bash
cd frontend
npm install
npm run dev
```

The dev server runs on `http://localhost:5173` by default.

## Environment Variables

None required yet for the frontend-only build. Once the backend is built, secrets (MongoDB URI, JWT secret, Gemini/Judge0/Cloudinary API keys) will live in a `.env` file in `backend/`, which is excluded from version control via `.gitignore` and must never be committed.

## Documentation

Full project documentation lives in `/docs`:
- `PRD.md` — Product requirements
- `TRD.md` — Technical requirements, tech stack, and security plan
- `APP_FLOW.md` — Screen-by-screen navigation flow
- `BACKEND_SCHEMA.md` — Database schema and API endpoints
- `UI_UX_PLAN.md` — Design system and screen inventory
- `IMPLEMENTATION_PLAN.md` — Phased build plan

## License

MIT

## Contact

Arth Jha — [arth2006jha@gmail.com](mailto:arth2006jha@gmail.com) — [github.com/arth-codes](https://github.com/arth-codes)
