# CareerPilot AI — 20-Day Module-Wise Execution Roadmap

> **Baseline:** Deep Obsidian (`#09090B`) + Emerald (`#10B981`) UI/UX polish, Landing interactive spotlight, 3D Glass Executive Dashboard, Bento Profile Studio, and connected post-login navigation flow completed.

---

## Module 1: Resume Analyzer & Skill Gap Engine Audit & Upgrade (Days 1 – 4)

- [x] **Day 1 — Resume Analyzer Audit:** Inspect PDF/text extraction, ATS score computation, keyword extraction, and real vs. mock gaps.
- [x] **Day 2 — Resume Analyzer Depth Upgrade:** Improve ATS scoring breakdown, extracted skills accuracy, and role alignment.
- [x] **Day 3 — Skill Gap Engine Audit & Fix:** Audit role/JD comparison (`Strong`, `Medium`, `High Priority Missing`) and fix false-positive match scores for fresh users without resumes.
- [x] **Day 4 — Resume ↔ Skill Gap ↔ Profile Sync:** Keep analyzed scores, skills, and target roles consistent across Profile, Resume Analyzer, and Skill Gap.

---

## Module 2: Dynamic Roadmap & Courses Engine (Days 5 – 8)

- [ ] **Day 5 — Roadmap Generation Logic:** Verify role-specific and gap-driven 3-week roadmap generation.
- [ ] **Day 6 — Roadmap Progress Persistence:** Ensure new users start at `0%` / `Week 1` and task completion persists accurately in MongoDB.
- [ ] **Day 7 — YouTube Courses Import:** Audit and fix playlist/course import and lecture structure generation.
- [ ] **Day 8 — Lecture Progress & Completion Sync:** Verify lecture-by-lecture completion tracking and percentage persistence in MongoDB.

---

## Module 3: DSA Practice, Assessments & Mock Interview (Days 9 – 12)

- [ ] **Day 9 — DSA Practice & Solved Persistence:** Audit problem listing, topic/difficulty filters, and persistent solved status in MongoDB.
- [ ] **Day 10 — DSA Diagnostic Assessment:** Verify assessment submission, topic mastery scoring, and AI feedback generation.
- [ ] **Day 11 — AI Mock Interview Flow:** Audit role-based question generation, answer evaluation, and score/feedback persistence.
- [ ] **Day 12 — Module 3 End-to-End QA:** Resolve edge cases and error states across DSA Practice, Assessments, and Mock Interview.

---

## Module 4: AI Mentor, Knowledge Base & Document RAG (Days 13 – 16)

- [ ] **Day 13 — AI Mentor Context & History:** Verify chat history persistence and student profile/skill-gap context injection.
- [ ] **Day 14 — Knowledge Base & Study Flow:** Audit topic resources, navigation, and study flow reliability.
- [ ] **Day 15 — Document Assistant (RAG Setup & Ingestion):** Verify document upload, chunking, embeddings, and vector DB ingestion.
- [ ] **Day 16 — Live RAG Q&A & Citations:** Test document-grounded Q&A accuracy and source citations.

---

## Module 5: Dashboard Real-Time Sync, Stability & Deployment (Days 17 – 20)

- [ ] **Day 17 — Dashboard Real-Time Data & Bug Cleanup:** Sync Career Readiness Score, active week, skill match, and charts with real module data.
- [ ] **Day 18 — Loading Skeletons, Empty States & Error Handling:** Add loading skeletons, empty-state CTAs, and API rate-limit/error toasts.
- [ ] **Day 19 — Build, Security & Environment Audit:** Verify production build (`npm run build`), auth middleware, rate-limiters, and env configs.
- [ ] **Day 20 — Full End-to-End Flow & Launch Prep:** Run complete new-user-to-placement-ready test, update `docs/` trackers, and finalize README.
