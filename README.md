# CareerPilot AI — AI-Powered Career Development & Learning Platform

> **"From Career Confusion to Career Readiness"**

CareerPilot AI is an AI-powered career development platform for computer science and engineering students. It continuously evaluates a student's profile, resume, skill gaps, DSA assessment performance, and mock interview answers to calculate a transparent **Career Readiness Score (0-100)** and generate a personalized, adaptive learning roadmap.

---

## 🌟 Key Features

1. **SaaS-Style Landing Page**: Professional landing page presenting the core platform workflow: *Analyze → Identify → Recommend → Practice → Evaluate → Adapt*.
2. **Student Profile**: Complete background management (target role, skills with proficiency %, education, projects, certifications).
3. **Career Readiness Score (0-100)**: Transparent weighted formula:
   - **Resume ATS Score** = 20%
   - **Skill Match** = 30%
   - **DSA Performance** = 20%
   - **Mock Interview Score** = 20%
   - **Roadmap Completion** = 10%
4. **Resume Upload & AI ATS Analysis**: PDF upload support via Multer. Generates ATS score, strengths, missing skills, formatting suggestions, and keyword suggestions.
5. **Skill-Gap Engine**: Compares target job description requirements against current student proficiency to isolate High and Medium priority gaps.
6. **Personalized Learning Roadmap**: Week-by-week actionable checklist with progress tracking and task status toggling (`pending` -> `completed`).
7. **DSA Hub & Feedback Loop**: Bank of algorithmic problems (Arrays, Strings, Trees, Graphs, DP) and assessment quiz. **Scoring < 50% on any topic automatically injects remedial practice tasks into the student's roadmap!**
8. **AI Mock Interview Simulator**: Role-tailored Technical & Behavioral mock interviews with real-time scoring on technical depth and communication.
9. **Personalized AI Career Mentor**: Real-time chat assistant with full access to the student's live context (skills, ATS resume score, DSA weak topics, roadmap state).
10. **Standalone Mock AI Fallback (`MOCK_AI=true`)**: Runs out of the box even without an external LLM API key.
11. **Courses & Distraction-Free YouTube Learning**: Import any YouTube playlist by URL, view structured courses with lesson checklists, track video completions and resume positions, learn inside a distraction-minimized player using the YouTube IFrame Player API, and review student-wide learning analytics.

---

## 🛠️ Technology Stack

### Frontend (`client/`)
- **Framework**: React 18 + Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS + Custom Glassmorphism UI
- **Icons**: Lucide React
- **Routing**: React Router DOM v6
- **HTTP Client**: Axios with JWT interceptor
- **State Management**: React Context API (`AuthContext`)

### Backend (`server/`)
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB & Mongoose ODM
- **Authentication**: JWT & bcryptjs
- **File Uploads**: Multer (PDF resume processing)
- **AI Abstraction**: Isolated agent layer (`server/src/ai/`) with fallback Mock AI provider

---

## 📁 Repository Structure

```
codex/
├── client/                      # React + Vite + TypeScript Frontend
│   ├── src/
│   │   ├── components/          # Reusable UI (Sidebar, Navbar, ReadinessGauge, SkillBar, Badge)
│   │   ├── context/             # AuthContext
│   │   ├── pages/               # LandingPage, LoginPage, RegisterPage, DashboardPage, ProfilePage, ResumePage, ResumeGeneratorPage, SkillGapPage, RoadmapPage, DsaPage, DsaAssessmentPage, InterviewPage, MentorPage
│   │   ├── routes/              # ProtectedRoute
│   │   ├── services/            # Axios API service
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── server/                      # Node.js + Express Backend API
│   ├── src/
│   │   ├── ai/                  # Isolated AI Layer
│   │   │   ├── agents/          # resumeAgent, dsaAgent, interviewAgent, orchestrator
│   │   │   ├── rag/             # embeddingService, retrievalService, vectorStore
│   │   │   └── llmClient.js     # Configurable LLM client with Mock Provider
│   │   ├── controllers/         # Request handlers
│   │   ├── middleware/          # authMiddleware, uploadMiddleware, errorHandler
│   │   ├── models/              # Mongoose collection schemas
│   │   ├── routes/              # Express API routers
│   │   ├── services/            # Core business & scoring logic
│   │   ├── seed.js              # Database seed script (Alex Sharma demo)
│   │   ├── app.js               # Express application
│   │   └── server.js            # Entry point
│   ├── tests/                   # Backend service unit tests
│   └── package.json
│
└── docs/                        # Architecture & API documentation
    ├── architecture.md
    ├── database.md
    ├── api.md
    └── ai-architecture.md
```

---

## 🚀 Quick Setup & Execution

### 1. Environment Configuration
Create `.env` inside `server/`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/careerpilot
JWT_SECRET=careerpilot_super_secret_jwt_key_2026
CLIENT_URL=http://localhost:5173
MOCK_AI=true
LLM_API_KEY=mock_key
LLM_PROVIDER=openai
YOUTUBE_API_KEY=your_youtube_data_api_key
```

### 2. Install Dependencies
```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Seed Database with Demo Student (Alex Sharma)
```bash
cd server
npm run seed
```

*Demo Login Credentials:*
- **Email**: `alex@example.com`
- **Password**: `password123`

### 4. Run Backend Tests
```bash
cd server
npm test
```

### 5. Start Servers
```bash
# Terminal 1: Run Backend API (Port 5000)
cd server
npm run dev

# Terminal 2: Run Frontend (Port 5173)
cd client
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## 🔮 Future Architecture Scope

The codebase is structured to seamlessly upgrade into advanced AI architecture:
- **Vector Database**: Connect Qdrant or pgvector inside `server/src/ai/rag/vectorStore.js`.
- **Embeddings**: Replace `embeddingService.js` with real OpenAI/Cohere embedding API calls.
- **LangChain & LangGraph Agents**: Replace lightweight agent wrappers in `server/src/ai/agents/` with stateful LangGraph graphs.
