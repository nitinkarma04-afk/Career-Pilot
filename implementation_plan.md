# Implementation Plan - CareerPilot AI MVP

CareerPilot AI is an AI-powered career development and personalized learning platform for students. It takes students from career confusion to career readiness via a continuously evolving career profile, skill-gap engine, personalized roadmaps, DSA assessment feedback loops, AI mock interviews, and AI mentorship.

---

## Proposed Architecture & Structure

```
codex/
├── client/                      # React + Vite + TypeScript + Tailwind CSS Frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/         # Reusable UI components (Sidebar, Navbar, Cards, Charts, Modals, Badges, etc.)
│   │   ├── context/            # AuthContext, ProfileContext
│   │   ├── hooks/              # Custom hooks (useAuth, useFetch, etc.)
│   │   ├── pages/              # Landing, Login, Register, Dashboard, Profile, Resume, SkillGap, Roadmap, DSA, Interview, Mentor
│   │   ├── routes/             # AppRoutes, ProtectedRoute
│   │   ├── services/           # Axios API client & endpoint helpers
│   │   ├── styles/             # Tailwind & Global CSS
│   │   ├── types/              # TypeScript Interfaces & Types
│   │   ├── utils/              # Calculation & Formatting helpers
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── postcss.config.js
│
├── server/                      # Node.js + Express + Mongoose Backend
│   ├── src/
│   │   ├── ai/                  # AI Abstraction Layer
│   │   │   ├── agents/          # resumeAgent, dsaAgent, interviewAgent, orchestrator
│   │   │   ├── prompts/         # Structured prompt templates
│   │   │   ├── rag/             # RAG interfaces (embeddingService, retrievalService, vectorStore)
│   │   │   └── llmClient.js     # Configurable LLM client with Mock Provider fallback
│   │   ├── controllers/         # Thin request handlers
│   │   ├── middleware/          # authMiddleware, uploadMiddleware, errorHandler
│   │   ├── models/              # Mongoose schemas (User, StudentProfile, Resume, JobDescription, SkillGap, Roadmap, DSAProblem, DSAAssessment, InterviewSession, ChatMessage)
│   │   ├── routes/              # Express API routers (/api/auth, /api/profile, /api/resume, /api/jobs, /api/skills, /api/roadmap, /api/dsa, /api/interview, /api/mentor)
│   │   ├── services/            # Core business logic (readinessScoreService, skillGapService, roadmapService, dsaFeedbackService)
│   │   ├── utils/               # Helpers, Logger, Validator
│   │   ├── seed.js              # Database seed script (Alex Sharma demo data)
│   │   ├── app.js               # Express application initialization
│   │   └── server.js            # Entry point
│   ├── tests/                   # Backend unit and service tests
│   ├── uploads/                 # Storage for resume file uploads
│   ├── package.json
│   └── .env.example
│
└── docs/                        # Project documentation
    ├── architecture.md
    ├── database.md
    ├── api.md
    └── ai-architecture.md
```

---

## Detailed Module Breakdown

### 1. AI Abstraction & Mock Provider Layer (`server/src/ai/`)
- **`llmClient.js`**: Supports `MOCK_AI=true` mode when `LLM_API_KEY` is not supplied. Generates rich, realistic JSON responses for ATS resume analysis, skill-gap recommendations, mock interview evaluations, and mentor responses.
- **Specialized Agents**: Isolated agent logic for Resume, DSA, Interview, and Orchestrator routing.
- **RAG Placeholders**: Clean contracts for vector embeddings (`embeddingService.js`), retrieval (`retrievalService.js`), and vector storage (`vectorStore.js`) for seamless Qdrant/pgvector integration in the future.

### 2. Core Business Logic & Weighted Scoring (`server/src/services/`)
- **`readinessScoreService.js`**: Transparent weighted formula:
  $$\text{Readiness Score} = (0.20 \times \text{Resume}) + (0.30 \times \text{Skills}) + (0.20 \times \text{DSA}) + (0.20 \times \text{Interview}) + (0.10 \times \text{Roadmap})$$
- **`skillGapService.js`**: Evaluates target job required & preferred skills vs. student profile skills to classify into High/Medium priority gaps and Strong areas.
- **`dsaFeedbackService.js`**: Analyzes topic accuracy (< 50% accuracy triggers high-priority roadmap dynamic injections, e.g., Trees/DP).

### 3. Database Schemas (`server/src/models/`)
- **User**: Name, email, password hash, role.
- **StudentProfile**: References User, education, degree, targetRole, skills array, projects, certifications.
- **Resume**: Student reference, raw text, file path, AI ATS analysis (score, strengths, missing skills, keyword suggestions).
- **JobDescription**: Target role description, company, required/preferred skills.
- **SkillGap**: Stored gap analysis results.
- **Roadmap**: Stored weekly action plan with task statuses (pending, in_progress, completed).
- **DSAProblem & DSAAssessment**: Practice questions and assessment attempt histories.
- **InterviewSession**: Target role, type, generated questions, student responses, AI evaluation (technical, communication, overall).
- **ChatMessage**: Conversational history with context preservation for AI Career Mentor.

### 4. Client Dashboard & Pages (`client/src/pages/`)
- **Landing Page (`/`)**: High-converting SaaS UI with Hero, Features, How it Works, Readiness Loop, CTA, Footer.
- **Auth (`/login`, `/register`)**: Token-based authentication with React context state.
- **Dashboard (`/dashboard`)**: Central hub with Readiness gauge (72/100), Target Role, Top Skill Gaps, Roadmap Progress, Next Recommended Action, Quick Action links.
- **Student Profile (`/profile`)**: Manage background, target role, education, skills list.
- **Resume Module (`/resume`, `/resume/generator`)**: Upload PDF, view ATS breakdown, strengths, and missing keywords.
- **Skill Gap (`/skills`)**: Visual breakdown of current vs target proficiency, high/medium priority missing skills.
- **Roadmap (`/roadmap`)**: Interactive week-by-week checklist with percentage progress.
- **DSA Hub & Assessment (`/dsa`, `/dsa/assessment`)**: Problem list by topic/difficulty, interactive assessment quiz, topic performance charts.
- **Mock Interview (`/interview`)**: Technical/Behavioral interview simulator, multi-question step flow, detailed AI feedback score card.
- **AI Career Mentor (`/mentor`)**: Chat interface consuming student profile context (skills, resume, DSA gaps, roadmap state).

---

## User Review Required

> [!IMPORTANT]
> **Mock AI Fallback Mode**: The project will default to `MOCK_AI=true` when no `LLM_API_KEY` is specified, allowing full standalone execution without external API dependencies while maintaining exact API contracts.

> [!NOTE]
> **MongoDB Database**: The app supports a local or cloud MongoDB connection (`MONGODB_URI`). In case MongoDB server is offline during initial startup, seed scripts and fallback handlers ensure mock responses remain testable.

---

## Proposed Changes & File Creation Plan

### Server Implementation
- [NEW] `server/package.json`
- [NEW] `server/.env.example`
- [NEW] `server/src/server.js`
- [NEW] `server/src/app.js`
- [NEW] `server/src/models/*` (User, StudentProfile, Resume, JobDescription, SkillGap, Roadmap, DSAProblem, DSAAssessment, InterviewSession, ChatMessage)
- [NEW] `server/src/ai/llmClient.js`
- [NEW] `server/src/ai/agents/*` (resumeAgent, dsaAgent, interviewAgent, orchestrator)
- [NEW] `server/src/ai/rag/*` (embeddingService, retrievalService, vectorStore)
- [NEW] `server/src/services/*` (readinessScoreService, skillGapService, roadmapService, dsaFeedbackService)
- [NEW] `server/src/controllers/*`
- [NEW] `server/src/routes/*`
- [NEW] `server/src/middleware/*`
- [NEW] `server/src/seed.js`
- [NEW] `server/tests/services.test.js`

### Client Implementation
- [NEW] `client/package.json`
- [NEW] `client/vite.config.ts`
- [NEW] `client/tailwind.config.js`
- [NEW] `client/src/index.css`
- [NEW] `client/src/types/index.ts`
- [NEW] `client/src/context/AuthContext.tsx`
- [NEW] `client/src/services/api.ts`
- [NEW] `client/src/components/*` (Navbar, Sidebar, ReadinessCard, SkillBar, StatCard, ProtectedRoute, Modal, etc.)
- [NEW] `client/src/pages/*` (LandingPage, LoginPage, RegisterPage, DashboardPage, ProfilePage, ResumePage, ResumeGeneratorPage, SkillGapPage, RoadmapPage, DsaPage, DsaAssessmentPage, InterviewPage, MentorPage)

### Documentation & Roots
- [NEW] `README.md`
- [NEW] `docs/architecture.md`
- [NEW] `docs/database.md`
- [NEW] `docs/api.md`
- [NEW] `docs/ai-architecture.md`

---

## Verification Plan

### Automated Tests
1. **Backend Unit Tests**: Run `npm test` inside `server/` to verify auth password hashing, skill-gap priority sorting, readiness score calculation formula, and DSA feedback recommendations.
2. **Build Verification**:
   - `npm run build` in `client/` to verify zero TypeScript or Vite bundle errors.
   - `node src/server.js` health checks.

### Manual Verification
1. **Database Seeding**: Execute `npm run seed` to load Alex Sharma demo student data.
2. **User Journey Verification**:
   - Login as `alex@example.com` / `password123`.
   - Verify Dashboard reflects readiness score (72/100), target role (SDE), top skill gaps (DP, SQL, Docker).
   - Test PDF resume uploading and ATS scoring report.
   - Run DSA assessment on Trees/DP and verify dynamic updates to skill gaps and roadmap.
   - Conduct a Mock Interview session and review score evaluation.
   - Interact with AI Mentor chat to confirm personalized contextual responses.
