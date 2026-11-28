# PROJECT_SPEC.md — CareerPilot AI Complete Technical Specification

> **Version**: 1.0.0 (MVP Release)  
> **Platform**: CareerPilot AI — AI-Powered Career Development & Learning System  
> **Tagline**: *"From Career Confusion to Career Readiness"*

---

## 1. Product Summary & Goals

CareerPilot AI is an end-to-end, AI-powered career development platform built specifically for Computer Science and Software Engineering students. The platform solves career confusion by translating student aspirations into a measurable, dynamic **Career Readiness Score (0-100)** backed by an adaptive week-by-week learning roadmap.

### Key Objectives
1. **Profile & Skill Transparency**: Benchmark current student proficiency against real-world target job requirements.
2. **ATS Resume Analysis**: Provide instant feedback on ATS compatibility, missing keywords, and structural improvements.
3. **Targeted Skill-Gap Resolution**: Isolate High and Medium priority skill gaps and inject remedial tasks directly into the student's learning roadmap.
4. **Algorithmic DSA Assessment Loop**: Measure DSA topic accuracy (Arrays, Strings, Trees, Graphs, DP). Automatically trigger roadmap adjustments when topic accuracy drops below 50%.
5. **AI Mock Interview Simulator**: Conduct multi-question technical and behavioral interviews with real-time feedback on technical depth and communication clarity.
6. **Context-Aware AI Mentor**: Offer an interactive chat assistant with immediate access to live student stats, DSA weaknesses, ATS scores, and active roadmap tasks.
7. **Offline-First / Zero Token Dependency**: Support `MOCK_AI=true` fallback mode for full offline demonstration and development without requiring active API keys.

---

## 2. System Architecture & Technology Stack

```
                          ┌──────────────────────────────────────┐
                          │    Client (React 18 + Vite + TS)      │
                          │   Tailwind CSS / React Router / Axios│
                          └──────────────────┬───────────────────┘
                                             │ HTTP REST / JWT
                                             ▼
                          ┌──────────────────────────────────────┐
                          │    Server (Node.js + Express API)    │
                          │    Controllers / Services / Models   │
                          └──────┬──────────────────────┬────────┘
                                 │                      │
                   ┌─────────────▼───────────┐   ┌──────▼──────────────┐
                   │ MongoDB & Mongoose ODM  │   │ AI Layer            │
                   │ (Users, Profiles, DSAs, │   │ (Agents, RAG, Mock) │
                   │  Roadmaps, Interviews)  │   └─────────────────────┘
                   └─────────────────────────┘
```

### Technology Stack
- **Frontend**: React 18, Vite 5, TypeScript 5, Tailwind CSS 3, Lucide Icons, Framer Motion, Axios, React Router v6.
- **Backend**: Node.js, Express.js 4, Mongoose 8, JWT, bcryptjs, Multer (file uploads).
- **AI Abstraction**: Custom Agent Layer (`resumeAgent`, `dsaAgent`, `interviewAgent`, `orchestrator`), RAG interfaces (`embeddingService`, `retrievalService`, `vectorStore`), Standalone Mock AI Provider (`llmClient.js`).
- **Testing & Tooling**: Node.js Native Test Runner (`node --test`), TypeScript Compiler (`tsc`).

---

## 3. Career Readiness Score Formula

The **Career Readiness Score** is calculated on a deterministic 0-100 scale:

$$\text{Readiness Score} = (0.20 \times \text{Resume Score}) + (0.30 \times \text{Skill Match Score}) + (0.20 \times \text{DSA Score}) + (0.20 \times \text{Interview Score}) + (0.10 \times \text{Roadmap Score})$$

### Breakdown:
- **Resume Score (20%)**: Direct ATS scan score from latest uploaded resume.
- **Skill Match Score (30%)**: Percentage of required skills matched at target proficiency.
- **DSA Score (20%)**: Cumulative accuracy percentage across completed DSA assessments.
- **Interview Score (20%)**: Average score across completed mock interview evaluations.
- **Roadmap Score (10%)**: Percentage of completed tasks in the current active roadmap.

---

## 4. Data Models & Database Schemas (`server/src/models/`)

1. **User**: Name, email (unique), password hash, role (`student` | `admin`), createdAt.
2. **StudentProfile**: Ref User, targetRole, degree, graduationYear, overallReadinessScore, skills (`[{ name, proficiency }]`), projects, certifications.
3. **Resume**: Ref Student, originalFileName, filePath, parsedText, atsScore, strengths (`[String]`), missingSkills (`[String]`), formattingIssues (`[String]`), keywordSuggestions (`[String]`).
4. **JobDescription**: title, company, requiredSkills (`[String]`), preferredSkills (`[String]`), experienceLevel.
5. **SkillGap**: Ref Student, ref JobDescription, missingSkills (`[{ skill, gapLevel, priority }]`), strongSkills (`[String]`), totalMatchPercentage.
6. **Roadmap**: Ref Student, targetRole, totalWeeks, completionPercentage, weeks (`[{ weekNumber, focusArea, tasks: [{ id, title, description, category, completed, priority }] }]`).
7. **DSAProblem**: title, category (`Arrays`, `Trees`, `DP`, etc.), difficulty (`Easy`, `Medium`, `Hard`), description, sampleTestCases, solutionSnippet.
8. **DSAAssessment**: Ref Student, topic, scorePercentage, totalQuestions, correctCount, weakAreas (`[String]`), timestamp.
9. **InterviewSession**: Ref Student, targetRole, type (`Technical` | `Behavioral`), questions (`[{ questionId, question, studentAnswer, score, feedback }]`), overallScore, technicalRating, communicationRating.
10. **ChatMessage**: Ref Student, sender (`user` | `assistant`), message, contextSnapshot, timestamp.
11. **Course**: Ref User, youtubePlaylistId, playlistUrl, title, description, thumbnailUrl, channelTitle, category, status, lastSelectedVideoId, lastStudiedAt, lessons (`[{ videoId, title, durationSeconds, durationFormatted, isCompleted, completedAt, lastPlaybackPosition, lastWatchedAt }]`).

---

## 5. Key System Workflows

### A. Resume Upload & ATS Scan Workflow
1. User uploads resume PDF via `/api/resume/upload` endpoint.
2. Multer saves file to `server/uploads/` and extracts raw text.
3. `resumeAgent` invokes `llmClient.analyzeResume()`.
4. ATS report (score, missing keywords, formatting fixes) is saved to MongoDB and updates student profile readiness score.

### B. Skill-Gap & Roadmap Generation Workflow
1. Student selects target role (e.g. SDE - Full Stack).
2. `skillGapService` compares student skills against job specifications.
3. `roadmapService` generates a 6-week structured action plan.
4. Toggling tasks to completed recalculates Roadmap Score and updates Readiness Score.

### C. DSA Feedback & Dynamic Roadmap Loop
1. Student takes a DSA assessment on a topic (e.g. Dynamic Programming).
2. `dsaController` calculates test score percentage.
3. If score < 50%, `dsaFeedbackService.injectRemedialTasks()` automatically injects high-priority review and practice tasks into Week 1 and 2 of the student's active roadmap.

### D. AI Mock Interview Workflow
1. Student starts session choosing Technical or Behavioral mode.
2. `interviewAgent` generates role-tailored questions.
3. Student submits answers; `llmClient.evaluateInterviewResponse()` evaluates technical depth and communication clarity, returning a detailed score breakdown.

### E. YouTube Playlist Import & Distraction-Free Learning Workflow
1. Student submits a YouTube playlist URL via `/api/courses/import`.
2. `youtubeService` validates the YouTube host, guards against SSRF, and queries the YouTube Data API v3 (with pagination and batch video duration lookups, or offline mock fallback).
3. Saved in MongoDB with compound user-playlist uniqueness.
4. Student studies videos in a distraction-minimized player (`/courses/:courseId/learn/:videoId`) using the official YouTube IFrame Player API.
5. Playback position is periodically saved and resumed; manual lesson completion persists across refreshes and logins.
6. Playlist metadata refresh preserves all student progress matching strictly on YouTube videoId.

---

## 6. Frontend Architecture & Pages

- **`LandingPage.tsx`**: Hero banner, SaaS feature showcase, Readiness loop diagram, platform stats, footer.
- **`LoginPage.tsx` & `RegisterPage.tsx`**: JWT authentication forms with automatic redirect.
- **`DashboardPage.tsx`**: Readiness Score radial gauge, Target Role summary, Top Skill Gaps, Active Roadmap Progress, Quick Action shortcuts.
- **`ProfilePage.tsx`**: Edit personal details, target role, skill levels, education, and projects.
- **`ResumePage.tsx`**: View current resume status, ATS breakdown, keyword recommendations, and upload new resume.
- **`SkillGapPage.tsx`**: Visual proficiency breakdown (Current vs Required) and priority gap list.
- **`RoadmapPage.tsx`**: Week-by-week interactive checklist with instant progress updating.
- **`CoursesPage.tsx`**: My Learning Hub dashboard with analytics, course cards, status & category filters, and playlist import modal.
- **`CourseDetailsPage.tsx`**: Comprehensive course details banner, searchable lesson checklist, and completion toggles.
- **`CourseLearnPage.tsx`**: Distraction-free YouTube player stage with playback position saving, lesson drawer, and next/previous navigation.
- **`DsaPage.tsx` & `DsaAssessmentPage.tsx`**: Algorithmic problem hub and interactive quiz with automatic feedback loop.
- **`InterviewPage.tsx`**: Step-by-step interview runner with technical and behavioral AI evaluation.
- **`MentorPage.tsx`**: Real-time AI chat interface integrated with student context.

---

## 7. API Specification Endpoint Overview

| Method | Endpoint | Description | Protected |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register new student account | No |
| `POST` | `/api/auth/login` | Login student and return JWT token | No |
| `GET` | `/api/auth/me` | Fetch authenticated user details | Yes |
| `GET` | `/api/profile` | Fetch student profile & readiness score | Yes |
| `PUT` | `/api/profile` | Update profile background & skills | Yes |
| `POST` | `/api/resume/upload` | Upload PDF resume and trigger ATS analysis | Yes |
| `GET` | `/api/resume/latest` | Fetch latest resume ATS report | Yes |
| `GET` | `/api/skills/gap` | Fetch skill-gap analysis report | Yes |
| `GET` | `/api/roadmap` | Fetch student's learning roadmap | Yes |
| `PATCH`| `/api/roadmap/task` | Toggle task completion status | Yes |
| `POST` | `/api/courses/import` | Import YouTube playlist by URL or ID | Yes |
| `GET` | `/api/courses` | List student's courses with filters and search | Yes |
| `GET` | `/api/courses/analytics/summary` | Get aggregated student learning analytics | Yes |
| `GET` | `/api/courses/:courseId` | Fetch course details and lesson checklist | Yes |
| `PATCH`| `/api/courses/:courseId` | Update course category or metadata | Yes |
| `DELETE`| `/api/courses/:courseId` | Remove course from learning library | Yes |
| `POST` | `/api/courses/:courseId/refresh` | Refresh playlist metadata while preserving progress | Yes |
| `PATCH`| `/api/courses/:courseId/lessons/:videoId/progress` | Update lesson completion & resume position | Yes |
| `GET` | `/api/dsa/problems` | List algorithm practice problems | Yes |
| `POST` | `/api/dsa/assessment` | Submit DSA assessment & trigger feedback loop | Yes |
| `POST` | `/api/interview/start` | Start new AI mock interview session | Yes |
| `POST` | `/api/interview/submit` | Submit response and get evaluation | Yes |
| `POST` | `/api/mentor/chat` | Send message to AI Career Mentor | Yes |
