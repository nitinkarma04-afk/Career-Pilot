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
