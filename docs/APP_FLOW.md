# App Flow Diagram — ResuMock

## Top-Level Flow

```mermaid
flowchart TD
    A[Landing Page<br/>App intro + embedded login/signup] --> B[Dashboard<br/>Home, History, Settings, AI chat, Progress]
    B --> C[Test Setup<br/>Select/upload resume, select role, select company/difficulty]
    C --> D[Test Screen<br/>~10 questions, timed, Next/Previous nav]
    D -->|Submit| E[Processing Screen<br/>3 parallel AI grading calls]
    E --> F[Report Screen<br/>Score, SWOT, feedback, chatbot]
    F -->|Return to dashboard| B
    B --> G[History<br/>Past sessions list]
    G -->|Click a session| F
    B --> H[Settings<br/>Update details, logout, delete account]
    B --> I[Resume Library<br/>View, upload, manage multiple resumes]
    I --> C
```

## Screen-by-Screen Detail

### 1. Landing Page
- App name, tagline, supporting visuals
- Login/signup form embedded directly on the page (no separate route)
- On successful auth → redirect to Dashboard

### 2. Dashboard (hub, lands here every login)
- **Start new interview** — entry point into Test Setup
- **History** — list of past sessions
- **Settings** — account management
- **Progress trends** — score-over-time chart
- **Bookmarked questions** — flagged items from past reports
- **Resume management** — view/replace uploaded resume
- **AI assistant widget** — available for pre-test questions

### 3. Test Setup
```mermaid
flowchart LR
    U1[Select existing resume<br/>or upload new] --> U2[Success message]
    U2 --> R[Select role<br/>11 fixed options]
    R --> C[Select target company<br/>sets difficulty tier]
    C --> S[Start button]
```
- Role options: Frontend Developer, Backend Developer, Full-Stack Developer, Software Engineer, Data Analyst, Data Scientist, ML/AI Engineer, DevOps Engineer, Mobile Developer, QA/SDET, Cybersecurity
- Company selection maps to easy/medium/hard question difficulty

### 3a. Resume Library (accessible from Dashboard, feeds into Test Setup)
- Grid of uploaded resumes: filename, upload date, "View Resume" action
- "Upload New" action — parses and adds a new resume to the library
- Delete/manage individual resumes
- Selecting a resume here (or during Test Setup directly) sets which resume is used for question generation

### 4. Test Screen
- ~10 questions across 3 categories (DSA 2-3, Project 3-4, Culture-fit 2-3), all loaded up front
- One answer box per question (Monaco editor for code, text box otherwise)
- Free Next/Previous navigation across the full question set
- One master timer, running continuously (including time on revisited questions)
- Judge0 checks code instantly on submission (compile/run/test-case pass, shown right away)
- Paste-event and duplicate-wording integrity flags logged silently in the background
- Submit → Processing Screen

### 5. Processing Screen
- Shown immediately after Submit
- Backend fires 3 AI grading calls in parallel (DSA, Project, Culture-fit)
- Redirects to Report Screen once all three resolve

### 6. Report Screen
- Overall score + per-question score, grouped by phase
- SWOT-style analysis
- Time spent per question
- Test-case pass/fail per coding question
- Per-question feedback: what went wrong, what a stronger answer looks like
- Integrity flags surfaced where relevant
- Follow-up AI chatbot scoped to this report's questions/answers/feedback
- Return to dashboard (report remains permanently accessible from History)

### 7. History
- List of past sessions: date/time, role, company, overall score
- Click a session → reopens its full Report Screen

### 8. Settings
- Update account details
- Log out
- Delete account
