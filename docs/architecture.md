# CareerPilot AI — System Architecture

CareerPilot AI is built on a modern, decoupled full-stack architecture designed to continuously process student performance metrics and guide them from career confusion to career readiness.

## High-Level System Diagram

```
                              ┌────────────────────────────────────────┐
                              │             React Frontend             │
                              │    (Vite + TypeScript + Tailwind CSS)  │
                              └───────────────────┬────────────────────┘
                                                  │ REST APIs / JSON
                                                  ▼
                              ┌────────────────────────────────────────┐
                              │             Express Backend            │
                              │   (Node.js + Controllers + Services)   │
                              └───────┬────────────────────────┬───────┘
                                      │                        │
                                      ▼                        ▼
                        ┌───────────────────────────┐    ┌───────────┐
                        │     AI Layer & Agents     │    │  MongoDB  │
                        │ (llmClient + Mock Mode +  │    │ (Mongoose │
                        │      Orchestrator)        │    │  Models)  │
                        └───────────────────────────┘    └───────────┘
```

## Data Flow Pipeline

1. **Profile & Resume Ingestion**: The student uploads a PDF resume and sets a target career role (e.g. SDE). The PDF parser extracts text and triggers `ResumeAgent` for ATS keyword scoring.
2. **Skill-Gap Engine**: Target Job Requirements are compared against student profile skills in `skillGapService.js`, classifying gaps into High, Medium, and Strong.
3. **Personalized Roadmap Generation**: `roadmapService.js` creates a week-by-week actionable checklist focusing on high-priority gaps.
4. **Practice & Evaluation Loop**:
   - The student takes a **DSA Assessment**. Scoring below 50% on any topic triggers `dsaFeedbackService.js`, dynamically injecting remedial practice tasks into Week 2/1 of the learning roadmap.
   - The student completes an **AI Mock Interview**, obtaining technical and communication scores.
5. **Weighted Career Readiness Score**:
   $$\text{Readiness Score} = 0.20(\text{Resume}) + 0.30(\text{Skill Match}) + 0.20(\text{DSA}) + 0.20(\text{Interview}) + 0.10(\text{Roadmap})$$
6. **Contextual AI Mentor**: The AI Career Mentor retains full student context (gaps, scores, roadmap progress) to provide tailored career guidance.
7. **Courses & Distraction-Free YouTube Learning**:
   - **Ingestion & Validation**: Students import playlists via URL/ID; `youtubeService.js` validates domains, guards against SSRF, queries YouTube Data API v3 for metadata and durations (or uses offline mock fallback when offline).
   - **Progress Tracking**: Progress metrics are strictly calculated as `completed lessons / total lessons * 100` across saved courses.
   - **Distraction-Minimized Player**: Leverages the official YouTube IFrame Player API to offer clean, distraction-free video playback, periodic playback position persistence, completion toggles, and metadata refreshes preserving user learning progress.
