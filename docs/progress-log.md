# CareerPilot AI — Daily Engineering Progress Log

## Pre-Day 1 Baseline Summary

- **Design System & Visual Architecture:** Standardized the entire frontend on Deep Obsidian (`#09090B` / `#111113`) + Emerald Green (`#10B981`) 3D glassmorphism, eliminating legacy blue, purple, and neon-pink accents across post-login pages.
- **Landing & Auth:** Upgraded `LandingPage.tsx` (6-step 3D motion placement flow + interactive 2-column feature spotlight) and redesigned `LoginPage.tsx` / `RegisterPage.tsx` into a Single Unified Glass Box with an emerald backlight and 3D perspective grid floor.
- **App Shell & Navigation:** Implemented sticky Top Navbar (`sticky top-0 z-30 shrink-0`), persistent Sidebar scroll retention across route transitions, and added `/progress` (`ProgressPage.tsx`) and `/settings` (`SettingsPage.tsx`).
- **Executive Dashboard & Profile Studio:** Built `ReadinessGrowthChart.tsx` with dynamic active-week highlighting (`Week 1` default when `roadmapProgress === 0`), upgraded `DashboardPage.tsx` with 3D hover lift and stagger animations, and redesigned `ProfilePage.tsx` into a 2-Column Bento Profile Studio.
- **Connected Student Flow:** Unified stage navigation cues across Resume Analyzer → Skill Gap → 3-Week Roadmap → Practice & Mock Interview.

---

## Day 1 & Day 2 — Resume Analyzer Audit & AI Bullet Studio Upgrade

- **Date:** `2026-11-30`
- **Module & Day:** Module 1 — Days 1 & 2 (`Resume Analyzer Audit & Depth Upgrade`)
- **Tasks Completed:**
  - [x] Audited `resumeController.js`, `resumeRoutes.js`, `llmClient.js`, `ResumePage.tsx`, and `ResumeGeneratorPage.tsx`
  - [x] Added `POST /api/resume/generate-bullets` (`generateResumeBullets`) with `llmClient.js` mock + live Gemini JSON support and deterministic role-aware fallback
  - [x] Upgraded `ResumePage.tsx` into a calm 4-section scrollable studio with `useAuth` profile `targetRole` auto-sync, case-insensitive deduplicated Title Case role list, custom 3D glass role dropdown, animated SVG radial ATS gauge with emerald ambient glow, interactive section checks, copyable missing-skill chips, actionable checklist, and `Before -> After` bullet upgrades
  - [x] Upgraded `ResumeGeneratorPage.tsx` into a live AI Resume Bullet Studio with focus style selector, latest-resume auto-fill, and 1-click single/all copy
- **Files Inspected / Modified:**
  - `server/src/controllers/resumeController.js`
  - `server/src/routes/resumeRoutes.js`
  - `server/src/ai/llmClient.js`
  - `client/src/pages/ResumePage.tsx`
  - `client/src/pages/ResumeGeneratorPage.tsx`
- **Findings / Bugs:**
  - `ResumeGeneratorPage.tsx` previously displayed static `sampleBulletPoints`; now backed by `POST /api/resume/generate-bullets`.
  - `ResumePage.tsx` previously had legacy `sky-*` / `slate-*` classes and a long single-scroll layout; now unified into Obsidian + Emerald 3D glass with a 3-tab workspace.
- **Next Step:** Proceed to Day 3 — Skill Gap Engine Audit & Fix.

---

## Day 3 & Day 4 — Skill Gap Engine Audit, Resume/Profile Sync & Visual UX

- **Date:** `2026-11-30`
- **Module & Day:** Module 1 — Days 3 & 4 (`Skill Gap Engine Audit & Resume/Profile Sync`)
- **Tasks Completed:**
  - [x] Added `SKILL_ALIASES`, SQL-equivalent matching (`MySQL`/`PostgreSQL` → `SQL`), and `extractSkillsFromJobDescription` to `server/src/services/skillGapService.js`
  - [x] Updated `server/src/controllers/skillsController.js` (`analyzeSkills` & `getSkillGap`) to accept `{ targetRole, jobDescription, company }`, merge `StudentProfile` skills with latest completed `Resume` parsed skills (`proficiencyLevel: 70`), and return `skillScore` + `syncedFromResume`
  - [x] Redesigned `client/src/pages/SkillGapPage.tsx` with `useAuth` profile `targetRole` auto-sync, animated SVG Role Readiness Gauge, 3 summary stat tiles, copyable missing-skill pills with interactive **Mark as Learned** profile sync, and filterable proficiency breakdown
- **Files Inspected / Modified:**
  - `server/src/services/skillGapService.js`
  - `server/src/controllers/skillsController.js`
  - `client/src/pages/SkillGapPage.tsx`
- **Findings / Bugs:**
  - `SkillGapPage.tsx` previously sent hardcoded `InnovateTech` + static `requiredSkills`/`preferredSkills` arrays to `/jobs` and ignored `profile?.targetRole` and uploaded resume skills.
  - `skillsController.js` previously ignored `latestResume.parsedData.skills`, causing resume-verified skills not yet in `StudentProfile` to be marked `0%` missing.
- **Next Step:** Proceed to Module 2 — Day 5 (Roadmap Generation Logic).

---

## Day 5 & Day 6 — Personalized 3-Week Roadmap Generation & Progress Persistence

- **Date:** `2026-11-30`
- **Module & Day:** Module 2 — Days 5 & 6 (`Dynamic Roadmap Generation & Persistence`)
- **Tasks Completed:**
  - [x] Enriched `getStudentRoadmapContext` in `server/src/controllers/roadmapController.js` to merge `StudentProfile` skills with latest completed `Resume` skills and combine `highPriorityGaps` + `mediumPriorityGaps` (high priority first)
  - [x] Verified new and regenerated roadmaps initialize at `overallProgress: 0`, `Week 1` as `in_progress`, and `Weeks 2 & 3` as `locked` (`roadmapService.js` + `roadmapController.js`)
  - [x] Upgraded `client/src/pages/RoadmapPage.tsx` with skeleton loader, animated SVG Circular Progress Ring, connected 3-Week Visual Stepper, category filter chips, optimistic 1-click task toggling (`PUT /api/roadmap/task`), and zero legacy `sky-*`/`slate-*` classes
- **Files Inspected / Modified:**
  - `server/src/controllers/roadmapController.js`
  - `server/src/services/roadmapService.js` (verified)
  - `client/src/pages/RoadmapPage.tsx`
- **Findings / Bugs:**
  - `RoadmapPage.tsx` previously had `via-sky-400` and `hover:bg-slate-700`, no skeleton state, and `getStudentRoadmapContext` did not include resume-parsed skills or medium-priority gaps.
- **Next Step:** Proceed to Module 2 — Day 7 & Day 8 (YouTube Courses Import & Lecture Progress Sync).

---

## Day 7 & Day 8 — YouTube Video/Playlist Import, Roadmap Sync & Free Study Hub

- **Date:** `2026-11-30`
- **Module & Day:** Module 2 — Days 7 & 8 (`YouTube Courses Import & Lecture Progress Sync`)
- **Tasks Completed:**
  - [x] Added `extractVideoId` and `fetchSingleVideoData` (YouTube Data API v3 + public oEmbed fallback) to `server/src/services/youtubeService.js`
  - [x] Updated `importCourse`, `refreshCourse`, and `updateLessonProgress` in `server/src/controllers/courseController.js` to support both playlists and single videos (`video_{videoId}`) and auto-complete matching active `Roadmap` tasks when a course reaches `100%`
  - [x] Upgraded `ImportPlaylistModal.tsx` (playlist + single-video URL support, role-based default category, Obsidian + Emerald theme)
  - [x] Upgraded `CoursesPage.tsx` with 3D glass KPI cards, highlighted **Free Study & AI Library** tab (4 Trusted Docs + 3 AI Study Companions: Google Gemini, ChatGPT, Claude AI), **Your Skill-Gap Study Launcher** (`Ask Gemini ↗`, `Read on GFG ↗`, `W3Schools ↗`, `YouTube Tutorials ↗`), and `?topic=` deep-linking
  - [x] Built `RoadmapQuizModal.tsx` (7-domain 10-question verification quiz with `>= 7/10` pass rule) and upgraded `RoadmapPage.tsx` into a Day-by-Day schedule (`Days 1–2`, `Days 3–4`, `Days 5–7`) with `Learn in Courses →` (`/courses?topic=...`) and `✓ Verified (Score: X/10)` completion badges
- **Files Inspected / Modified:**
  - `server/src/services/youtubeService.js`
  - `server/src/controllers/courseController.js`
  - `client/src/components/courses/ImportPlaylistModal.tsx`
  - `client/src/pages/CoursesPage.tsx`
  - `client/src/pages/CourseDetailsPage.tsx`
  - `client/src/pages/CourseLearnPage.tsx`
- **Findings / Bugs:**
  - Single YouTube video links (`youtu.be/...`, `watch?v=...` without `&list=`) were previously rejected by `importCourse`.
  - `ImportPlaylistModal.tsx`, `CourseDetailsPage.tsx`, and `CourseLearnPage.tsx` contained legacy `#0e1424`, `#070b14`, `sky-*`, `slate-*`, and `brand-*` classes.
- **Next Step:** Proceed to Module 3 — Day 9 & Day 10 (DSA Practice & Diagnostic Assessments).

---

## Day 9 & Day 10 — DSA Practice Hub, 4-Language Execution Engine & Timed Assessments

- **Date:** `2026-12-02`
- **Module & Day:** Module 3 — Days 9 & 10 (`DSA Practice & Timed Assessments`)
- **Tasks Completed:**
  - [x] Created 16-problem curated bank (`server/src/data/dsaProblemBank.js`) across 8 DSA topics with 4-language starter code, 3 structured test cases each, company tags, GFG/Striver links, and assessment questions
  - [x] Built 4-language hybrid code execution engine (`server/src/services/codeExecutionService.js`) with Node.js `vm` sandbox for JavaScript, Piston API + AI fallback for Python, and AI/static test-case evaluator for Java & C++
  - [x] Updated `DSAProblem.js`, `DSAAssessment.js`, created `DSAUserProgress.js`, and upgraded `dsaController.js` & `dsaRoutes.js` (`/problems`, `/run`, `/submit`, `/bookmark/:problemId`, `/assessment`, `/assess`, `/assessment/history`, `/history`) with auto-seeding and Roadmap sync
  - [x] Built `client/src/components/dsa/CodeWorkbenchModal.tsx` (split-pane 4-language IDE with Tab indentation and test console)
  - [x] Upgraded `client/src/pages/DsaPage.tsx` (live stats, progress ring, 8 topic cards, search/filter/bookmark/sort/pagination, random practice) and `client/src/pages/DsaAssessmentPage.tsx` (Mixed & Topic-Focused timed assessments, live `MM:SS` countdown with auto-submit, solution review, history, and weak-topic Roadmap sync)
- **Files Inspected / Modified:**
  - `server/src/data/dsaProblemBank.js`
  - `server/src/services/codeExecutionService.js`
  - `server/src/models/DSAProblem.js`
  - `server/src/models/DSAAssessment.js`
  - `server/src/models/DSAUserProgress.js`
  - `server/src/controllers/dsaController.js`
  - `server/src/routes/dsaRoutes.js`
  - `client/src/components/dsa/CodeWorkbenchModal.tsx`
  - `client/src/pages/DsaPage.tsx`
  - `client/src/pages/DsaAssessmentPage.tsx`
- **Next Step:** Proceed to Day 11 — AI Mock Interview Flow.
