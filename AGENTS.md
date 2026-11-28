# AGENTS.md — CareerPilot AI Agent & Developer Guidelines

> **Purpose**: Instructions, architecture overview, context map, and guidelines for AI coding agents (Codex, Antigravity, or subagents) resuming development, maintaining, or extending the CareerPilot AI codebase.

---

## 🎯 Repository Overview & Architecture

CareerPilot AI is a full-stack, AI-powered career development platform for engineering students. It continuously analyzes student profiles, resumes, skill gaps, DSA performance, and mock interview results to compute a dynamic **Career Readiness Score (0-100)** and auto-adjust a personalized learning roadmap.

```
codex/
├── client/                      # React 18 + Vite + TypeScript + Tailwind CSS Frontend
│   ├── src/
│   │   ├── components/         # UI Components (Sidebar, Navbar, ReadinessGauge, SkillBar, Badge)
│   │   ├── context/            # AuthContext (JWT & User state management)
│   │   ├── pages/              # 13 Application Pages (Landing, Login, Register, Dashboard, Profile, etc.)
│   │   ├── routes/             # ProtectedRoute wrapper
│   │   ├── services/           # Axios client with JWT request interceptor (`api.ts`)
│   │   ├── types/              # Centralized TypeScript interface definitions (`index.ts`)
│   │   ├── App.tsx             # Application routing tree
│   │   └── main.tsx            # DOM root entry
│   ├── package.json
│   └── vite.config.ts
│
├── server/                      # Node.js + Express Backend API
│   ├── src/
│   │   ├── ai/                  # AI Abstraction Layer
│   │   │   ├── agents/          # Isolated agent logic (resumeAgent, dsaAgent, interviewAgent, orchestrator)
│   │   │   ├── rag/             # RAG contracts (embeddingService, retrievalService, vectorStore)
│   │   │   └── llmClient.js     # Dual-mode client (Real API vs Standalone Mock AI)
│   │   ├── controllers/         # Thin HTTP request handlers
│   │   ├── middleware/          # authMiddleware, uploadMiddleware, errorHandler
│   │   ├── models/              # 10 Mongoose schemas (User, StudentProfile, Resume, DSAAssessment, etc.)
│   │   ├── routes/              # Express endpoint routers (/api/auth, /api/dsa, /api/roadmap, etc.)
│   │   ├── services/            # Core scoring logic (readinessScoreService, skillGapService, roadmapService, dsaFeedbackService)
│   │   ├── seed.js              # Database seed script (Alex Sharma demo dataset)
│   │   ├── app.js               # Express application initialization
│   │   └── server.js            # Node HTTP server entry point
│   ├── tests/                   # Backend unit tests (`services.test.js`)
│   └── package.json
│
└── docs/                        # Deep-dive architecture documentation
    ├── architecture.md
    ├── database.md
    ├── api.md
    └── ai-architecture.md
```

---

## 🤖 AI Layer & Agent System Design

The server includes an isolated AI Abstraction Layer (`server/src/ai/`):

1. **`llmClient.js`**:
   - Checks `process.env.MOCK_AI === 'true'` or missing `LLM_API_KEY`.
   - In mock mode, generates realistic, domain-accurate JSON structures for resume ATS analysis, skill recommendations, interview feedback, and mentor chat responses.
   - Allows full offline development and testing without spending external API tokens.

2. **Specialized AI Agents (`server/src/ai/agents/`)**:
   - `resumeAgent.js`: Formats prompts for resume parsing, keyword extraction, and ATS scoring.
   - `dsaAgent.js`: Analyzes topic performance gaps and generates targeted practice suggestions.
   - `interviewAgent.js`: Generates role-tailored technical/behavioral interview questions and evaluates responses.
   - `orchestrator.js`: Routes incoming student prompt payloads to the right agent or service pipeline.

3. **RAG Contracts (`server/src/ai/rag/`)**:
   - Clean interface wrappers for `embeddingService`, `retrievalService`, and `vectorStore`.
   - Designed for easy drop-in connection to Qdrant, Pinecone, or PostgreSQL (pgvector).

---

## ⚡ Agent Instructions for Modifying Code

When carrying out tasks in this repository, follow these rules:

### 1. Code Conventions
- **Server**: CommonJS module format (`require` / `module.exports`). Node.js ES2022 syntax.
- **Client**: Modern TypeScript ES Modules (`import` / `export`). React functional components with hooks.
- **Styling**: Tailwind CSS classes combined with custom glassmorphism utilities (`bg-slate-900/80 backdrop-blur-md`).
- **State Management**: Use React Context (`AuthContext`) for auth token and profile state; component local state for transient form data.

### 2. Safeguarding the Readiness Formula
Never alter the weighted readiness score weights in `readinessScoreService.js` without updating docs and tests:
- **Resume Score**: 20%
- **Skill Match**: 30%
- **DSA Performance**: 20%
- **Interview Score**: 20%
- **Roadmap Completion**: 10%

### 3. Preserving Mock AI Capabilities
Any new AI-driven endpoint or feature added to the backend MUST include a corresponding mock provider generator in `server/src/ai/llmClient.js` so that `MOCK_AI=true` remains 100% functional out-of-the-box.

---

## 🧪 Testing & Health Check Commands

Always verify changes by executing these commands:

```bash
# 1. Run Backend Unit Tests (Native Node test runner)
cd server
node --test tests/services.test.js

# 2. Seed Demo Student Profile (Alex Sharma)
cd server
node src/seed.js

# 3. Verify Frontend Compilation & TypeScript Check
cd client
npx tsc --noEmit
```

---

## 📌 Resuming a Session (Quickstart for New Codex Sessions)

1. Read `CURRENT_STATUS.md` to identify the active task and state.
2. Read `TASKS.md` for prioritized backlog items.
3. Run `node --test tests/services.test.js` in `server/` to verify backend integrity.
4. Run `npx tsc --noEmit` in `client/` to verify frontend typing.
5. Proceed with task execution.
