# TASKS.md — CareerPilot AI Task Tracking & Roadmap

> **Legend**: `[x]` Completed | `[ ]` Pending / Backlog | `[P1]` High Priority | `[P2]` Medium Priority | `[P3]` Low Priority

---

## 🚀 Phase 1: MVP Core Implementation (100% Completed)

### 1.1 Backend Architecture & Database Models
- [x] `[P1]` Initialize Express API server with CORS, JSON parsing, error handlers ([app.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/app.js))
- [x] `[P1]` Define Mongoose database models: User, StudentProfile, Resume, JobDescription, SkillGap, Roadmap, DSAProblem, DSAAssessment, InterviewSession, ChatMessage
- [x] `[P1]` Implement JWT Authentication & Bcrypt Password Hashing ([authController.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/controllers/authController.js))
- [x] `[P1]` Create database seed script with Alex Sharma demo student data ([seed.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/seed.js))

### 1.2 Core Business Logic & Scoring Services
- [x] `[P1]` Implement deterministic weighted Career Readiness Score formula (20% Resume, 30% Skill Gap, 20% DSA, 20% Interview, 10% Roadmap) ([readinessScoreService.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/services/readinessScoreService.js))
- [x] `[P1]` Build Skill-Gap Identification engine comparing target role vs current proficiency ([skillGapService.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/services/skillGapService.js))
- [x] `[P1]` Build dynamic week-by-week learning roadmap engine ([roadmapService.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/services/roadmapService.js))
- [x] `[P1]` Build DSA Assessment Feedback Loop (< 50% accuracy injects roadmap tasks) ([dsaFeedbackService.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/services/dsaFeedbackService.js))

### 1.3 AI Abstraction & Mock Provider
- [x] `[P1]` Build Standalone Mock AI layer with fallback when `MOCK_AI=true` ([llmClient.js](file:///c:/Users/DELL%203400/Desktop/codex/server/src/ai/llmClient.js))
- [x] `[P1]` Create specialized agents: `resumeAgent`, `dsaAgent`, `interviewAgent`, `orchestrator`
- [x] `[P1]` Create clean contract stubs for RAG embeddings, retrieval, and vector storage (`server/src/ai/rag/`)

### 1.4 Frontend React Client UI
- [x] `[P1]` Configure Vite, TypeScript, Tailwind CSS, and global glassmorphism design system
- [x] `[P1]` Build AuthContext and API service with JWT interceptor ([AuthContext.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/context/AuthContext.tsx))
- [x] `[P1]` Build high-converting SaaS Landing Page ([LandingPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/LandingPage.tsx))
- [x] `[P1]` Build Student Dashboard with radial readiness gauge & skill breakdown ([DashboardPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/DashboardPage.tsx))
- [x] `[P1]` Build Student Profile & Skill Management page ([ProfilePage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/ProfilePage.tsx))
- [x] `[P1]` Build Resume ATS Analyzer & Generator module ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Build Skill Gap Visualization page ([SkillGapPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/SkillGapPage.tsx))
- [x] `[P1]` Build Interactive Week-by-Week Roadmap checklist page ([RoadmapPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/RoadmapPage.tsx))
- [x] `[P1]` Build DSA Problem Hub & Interactive Quiz Assessment ([DsaPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/DsaPage.tsx))
- [x] `[P1]` Build AI Mock Interview Simulator ([InterviewPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/InterviewPage.tsx))
- [x] `[P1]` Build Context-Aware AI Career Mentor Chat ([MentorPage.tsx](file:///c:/Users/DELL%203400/Desktop/codex/client/src/pages/MentorPage.tsx))

### 1.5 Testing & Documentation
- [x] `[P1]` Write and verify backend unit tests with native Node test runner ([services.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/services.test.js))
- [x] `[P1]` Write deep-dive docs: `architecture.md`, `database.md`, `api.md`, `ai-architecture.md`
- [x] `[P1]` Create repository checkpoint docs: `AGENTS.md`, `PROJECT_SPEC.md`, `CURRENT_STATUS.md`, `TASKS.md`, `CHANGELOG.md`, `DECISIONS.md`

---

## 🎓 Phase 2: Courses & Distraction-Free YouTube Learning Module (100% Completed)

### 2.1 Backend Architecture & YouTube Integration
- [x] `[P1]` Implement `Course` Mongoose schema with embedded lessons and compound unique index `{ userId: 1, youtubePlaylistId: 1 }` ([Course.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/Course.js))
- [x] `[P1]` Implement `youtubeService.js` with SSRF-safe URL validation, ISO 8601 duration parser, playlist pagination, batch video duration resolution, and mock fallback ([youtubeService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/youtubeService.js))
- [x] `[P1]` Implement `courseProgressService.js` for overall student learning analytics, zero-division safeguards, and metadata refreshes preserving user learning progress ([courseProgressService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/courseProgressService.js))
- [x] `[P1]` Implement `courseController.js` and `courseRoutes.js` under `/api/courses` with JWT authentication and strict ownership verification ([courseController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/courseController.js))
- [x] `[P1]` Seed demo YouTube courses for student Alex Sharma in `seed.js` ([seed.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/seed.js))
- [x] `[P1]` Create comprehensive backend unit tests covering URL parsing, duration parsing, progress calculation, and metadata merging ([courses.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/courses.test.js))

### 2.2 Frontend React UI & Learning Experience
- [x] `[P1]` Add `Courses` navigation item to Sidebar with Lucide `GraduationCap` icon ([Sidebar.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/components/Sidebar.tsx))
- [x] `[P1]` Define centralized TypeScript interfaces: `CourseLesson`, `Course`, `CourseAnalytics` ([index.ts](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/types/index.ts))
- [x] `[P1]` Build "My Learning Hub" Dashboard with real analytics metrics, search, category filters, status tabs, and course cards ([CoursesPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/CoursesPage.tsx))
- [x] `[P1]` Build YouTube Playlist Import modal with URL validation, category selection, and sample playlist presets ([ImportPlaylistModal.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/components/courses/ImportPlaylistModal.tsx))
- [x] `[P1]` Build Course Details page with banner overview, progress bar, and searchable lesson checklist with completion toggles ([CourseDetailsPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/CourseDetailsPage.tsx))
- [x] `[P1]` Build Distraction-Free YouTube Player page with YouTube IFrame Player API integration, automatic resume seeking, periodic playback position saving, and lesson drawer ([CourseLearnPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/CourseLearnPage.tsx))
- [x] `[P1]` Configure client route hierarchy in `App.tsx` (`/courses`, `/courses/:courseId`, `/courses/:courseId/learn/:videoId`) ([App.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/App.tsx))

---

## 📄 Phase 3: Production PDF Resume Analyzer & Diagnostic Engine (100% Completed)

### 3.1 Backend Processing & ATS Scoring
- [x] `[P1]` Integrate `pdf-parse` v2 and build `resumeParserService.js` with `%PDF-` verification, scanned PDF detection, and structured entity extraction ([resumeParserService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/resumeParserService.js))
- [x] `[P1]` Implement deterministic 7-category ATS scoring rubric summing to 100 points with evidence and recommendations ([atsScoringService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/atsScoringService.js))
- [x] `[P1]` Implement optional job description matching engine evaluating required vs detected skills ([atsScoringService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/atsScoringService.js))
- [x] `[P1]` Integrate Gemini AI Resume Agent (`resumeAgent.js`) with structured 9-section JSON schema and strict fact-preservation rules ([llmClient.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/ai/llmClient.js))
- [x] `[P1]` Build blended scoring model combining deterministic rubric (50%) and Gemini contextual analysis (50%) ([resumeAnalysisService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/resumeAnalysisService.js))
- [x] `[P1]` Enhance `Resume` schema to persist full category scores, parsed metadata, scoring breakdown, sub-analyses, bullet improvements, and job match ([Resume.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/Resume.js))
- [x] `[P1]` Implement downloadable executive audit report generator with official ATS disclaimers ([resumeReportService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/resumeReportService.js))
- [x] `[P1]` Implement endpoints: upload & analyze, history, get by ID, re-analyze, delete, and download report with strict ownership verification ([resumeController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/resumeController.js))
- [x] `[P1]` Replaced static 76 score in `llmClient.js` with dynamic evaluation based on provided resume text ([llmClient.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/ai/llmClient.js))
- [x] `[P1]` Write comprehensive test suite covering PDF extraction, scanned rejection, schema completeness, fact-preservation, blended scoring, and user isolation ([phase3ResumeAnalyzer.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/phase3ResumeAnalyzer.test.js))

### 3.2 Frontend React UI & Diagnostic Suite
- [x] `[P1]` Implement drag-and-drop file upload zone with file size preview and format validation ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Implement multi-stage progress indicators (Uploading → Parsing → Gemini AI Analysis → Scoring) ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render dual-engine scoring breakdown (Deterministic Rubric + Gemini Quality Score + Blended Final) ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Implement role selector and collapsible job description matching input ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render overall ATS compatibility ring, rating badge, and dedicated job alignment score banner ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render 7-category score accordion with evidence and recommendation drawers ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render experience quality and project scope evaluation cards ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render writing quality, action verb assessment, and vague phrase detection ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render prioritized next steps (high/medium/low) and categorized ATS keyword badges ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Render fact-preserving bullet-point rewrite cards comparing original, weakness, rewrite, and rationale ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Add analysis history modal to view past analyses and delete records ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))
- [x] `[P1]` Add one-click downloadable audit report feature ([ResumePage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/ResumePage.tsx))

---

## 🔮 Phase 4: Advanced AI & RAG Extensions

### 4.1 Step 1: Complete Architecture Inspection (Completed)
- [x] `[P1]` Full technical inspection of directory structure, routes, schemas, AI abstraction, file upload pipeline, and documentation.

### 4.2 Step 2: Document Ingestion & Text Extraction (Completed)
- [x] `[P1]` Multi-format file ingestion supporting PDF, DOCX, and TXT files up to 10MB ([documentExtractorService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/documentExtractorService.js))
- [x] `[P1]` Header magic byte validation: `%PDF-` for PDF, `PK\x03\x04` for DOCX, null-byte scanning for UTF-8 TXT ([documentExtractorService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/documentExtractorService.js))
- [x] `[P1]` Integration of `mammoth` (v1.11.0) for structured DOCX extraction and `pdf-parse` v2 for multi-page PDF extraction
- [x] `[P1]` `Document` Mongoose model with full metadata, page/word/paragraph counts, and SHA-256 hashes ([Document.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/Document.js))
- [x] `[P1]` Express routes and controller (`/api/documents`) with JWT authentication and strict multi-user tenant isolation ([documentController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/documentController.js))
- [x] `[P1]` Frontend Knowledge Base (`/documents`) with drag-and-drop dropzone, upload stages, document list, text drawer modal, and deletion dialog ([DocumentsPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentsPage.tsx))
- [x] `[P1]` Comprehensive backend unit and integration test suite (10/10 tests passing in [phase4DocumentIngestion.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/phase4DocumentIngestion.test.js))

### 4.3 Step 3: Text Chunking and Metadata Attachment (Completed)
- [x] `[P1]` Dedicated paragraph-aware and sentence-aware chunking service with configurable `chunkSize` (1000) and `chunkOverlap` (150) ([textChunkingService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/textChunkingService.js))
- [x] `[P1]` Dedicated Mongoose model for document chunks with compound indexes and metadata tracking ([DocumentChunk.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/DocumentChunk.js))
- [x] `[P1]` Updated Document model processing status lifecycle: `uploaded` → `extracted` → `chunked` → `indexed` → `failed` ([Document.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/Document.js))
- [x] `[P1]` Integrated chunk generation, persistence, and cascade deletion into document controller ([documentController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/documentController.js))
- [x] `[P1]` Added authenticated chunk retrieval (`GET /api/documents/:id/chunks`) and re-chunking (`POST /api/documents/:id/chunk`) endpoints with strict user isolation ([documentRoutes.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/routes/documentRoutes.js))
- [x] `[P1]` Frontend UI chunk visualization tabs, chunk cards, and status badges in Knowledge Base ([DocumentsPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentsPage.tsx))
- [x] `[P1]` Comprehensive test suite covering 17 chunking, ordering, metadata, isolation, and lifecycle scenarios ([phase4TextChunking.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/phase4TextChunking.test.js))

### 4.4 Step 4: Embedding Generation (Completed)
- [x] `[P1]` Centralized Gemini embedding integration via `gemini-embedding-2` in `llmClient.js` with Matryoshka dimensionality support (768d) ([llmClient.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/ai/llmClient.js))
- [x] `[P1]` Deterministic offline mock embedding generator using Mulberry32 PRNG and L2 normalization for `MOCK_AI=true` ([llmClient.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/ai/llmClient.js))
- [x] `[P1]` Dedicated embedding orchestration service with exponential backoff retries, text length validation, and status tracking ([embeddingService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/embeddingService.js))
- [x] `[P1]` Mongoose schema extensions: `DocumentChunk` embedding vector persistence and `Document` lifecycle status `embedded` ([DocumentChunk.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/DocumentChunk.js), [Document.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/Document.js))
- [x] `[P1]` Express routes and controller endpoints: `POST /api/documents/:id/embed`, `GET /api/documents/:id/embedding-status`, `POST /api/documents/:id/embed/retry` ([documentController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/documentController.js), [documentRoutes.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/routes/documentRoutes.js))
- [x] `[P1]` Frontend Knowledge Base embedding status badge, Embed button, chunk vector dimension indicators, and real-time status ([DocumentsPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentsPage.tsx))
- [x] `[P1]` Comprehensive test suite covering 21 embedding, validation, orchestration, schema, retry, and API handler scenarios ([phase4Embedding.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/phase4Embedding.test.js))

### 4.5 Step 5: Vector Store Integration (Qdrant) (Completed)
- [x] `[P1]` Centralized Qdrant client singleton and service with exponential backoff and connection pooling ([qdrantService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js))
- [x] `[P1]` Collection initialization with 768 dimensions, Cosine distance metric, and keyword payload indexes on `userId`, `documentId`, and `chunkId` ([qdrantService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js))
- [x] `[P1]` Deterministic RFC-4122 v4 UUID point generation from MongoDB chunk IDs via MD5 hashing for idempotent vector upserts ([qdrantService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js))
- [x] `[P1]` Strict tenant isolation with mandatory authenticated `userId` payload filtering on all vector queries and writes ([qdrantService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js))
- [x] `[P1]` Rejection of mock embeddings (`isMockEmbedding: true`) from vector store persistence ([qdrantService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js))
- [x] `[P1]` Cascade vector cleanup on document deletion in Express controller ([documentController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/documentController.js))
- [x] `[P1]` Document and DocumentChunk schema updates for indexing tracking (`indexedChunkCount`, `indexingStatus`, `qdrantPointId`) ([Document.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/Document.js), [DocumentChunk.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/DocumentChunk.js))
- [x] `[P1]` Four authenticated API endpoints: `POST /api/documents/:id/index`, `GET /api/documents/:id/index-status`, `POST /api/documents/:id/index/retry`, `GET /api/documents/vector-health` ([documentRoutes.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/routes/documentRoutes.js))
- [x] `[P1]` Frontend Knowledge Base Index button, status badge, indexed chunk count pill, and chunk modal indicators ([DocumentsPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentsPage.tsx))
- [x] `[P1]` 16/16 backend tests covering Qdrant integration, validation, idempotency, tenant isolation, cascade cleanup, and health checks ([phase4Qdrant.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/phase4Qdrant.test.js))

### 4.6 Step 6: Semantic Retrieval & Complete RAG Pipeline + Technical Audit (Completed)
- [x] `[P1]` Centralized retrieval service generating 768-dim query embeddings with input limits and format adherence (`formatQueryForEmbedding`) ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js))
- [x] `[P1]` Qdrant Cosine similarity search with mandatory tenant isolation filters (`userId`, `isMockEmbedding: false`, model, version), comprehensive payload indexes (`userId`, `documentId`, `chunkId`, `embeddingModel`, `embeddingVersion`, `isMockEmbedding`), and document scoping ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js))
- [x] `[P1]` MongoDB chunk resolution preserving Qdrant ranking order with strict tenant, model, and document integrity checks ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js))
- [x] `[P1]` Context building engine with `[SOURCE_X]` tagging, chunk deduplication, and 12,000-character budget limits ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js))
- [x] `[P1]` Gemini grounded answer generation with anti-hallucination rules and prompt injection defense ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js), [llmClient.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/ai/llmClient.js))
- [x] `[P1]` Deterministic citation validation and **answer text scrubbing** removing hallucinated source tags like `[SOURCE_99]` ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js))
- [x] `[P1]` Strict document eligibility checks (unindexed documents rejected with 400; malformed IDs rejected with 400; foreign docs rejected with 403) ([retrievalService.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/retrievalService.js))
- [x] `[P1]` Dedicated conversation and message persistence models with multi-tenant isolation, atomic persistence, and cascade deletion ([RAGConversation.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/RAGConversation.js), [RAGMessage.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/models/RAGMessage.js))
- [x] `[P1]` Authenticated RAG API endpoints: `POST /api/rag/query`, `GET /api/rag/conversations`, `GET /api/rag/conversations/:id`, `DELETE /api/rag/conversations/:id` ([ragRoutes.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/routes/ragRoutes.js), [ragController.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/controllers/ragController.js))
- [x] `[P1]` Frontend Document Assistant page with conversation history, document scoping, citation cards, and Citation Inspector modal ([DocumentAssistantPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentAssistantPage.tsx))
- [x] `[P1]` 25/25 comprehensive tests covering query embedding, Qdrant filtering, context building, injection defense, citations, scrubbed answer text, and conversation lifecycle ([phase4RAG.test.js](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/tests/phase4RAG.test.js))

### 4.7 Step 7: Frontend Integration, UX Refinement & End-to-End Verification (COMPLETE)
- [x] `[P1]` Knowledge Base status badges: added `uploaded` and `processing` states with honest processing feedback ([DocumentsPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentsPage.tsx))
- [x] `[P1]` Document Assistant document scoping filter: unindexed documents visible but disabled with tooltips ([DocumentAssistantPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentAssistantPage.tsx))
- [x] `[P1]` Click-outside dropdown handling for document selector ([DocumentAssistantPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentAssistantPage.tsx))
- [x] `[P1]` Message-loading state and animated skeleton while loading conversations ([DocumentAssistantPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentAssistantPage.tsx))
- [x] `[P1]` Mobile slide-over drawer for past conversations and chat management ([DocumentAssistantPage.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/pages/DocumentAssistantPage.tsx))
- [x] `[P1]` Global UX refinement: removed hardcoded notification badge ([Navbar.tsx](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/client/src/components/Navbar.tsx))
- [x] `[P1]` Full regression verification (Mock Mode): 358/358 backend tests passing, 0 TypeScript errors, 100% Vite production build success
- [ ] `[P1]` Live External Service Verification: Live Gemini API, live Qdrant connection, and real MongoDB daemon verification (Pending deployment environment)

### 4.8 Step 8: Complete Testing, RAG Evaluation & Final Verification (IN PROGRESS)
- [x] `[P1]` Milestone 8.1: Read-only architecture inspection, test suite audit (358 tests, 0 TS errors, Vite build clean), and live service readiness audit ([MILESTONE_8_1_INSPECTION.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_1_INSPECTION.md))
- [x] `[P1]` Milestone 8.2: Grounded 4-document corpus (37 chunks), 30 benchmark questions (10 factual, 8 multi-chunk, 6 multi-doc, 6 unanswerable), 6 segregated security cases, dataset validator ([MILESTONE_8_2_DATASET.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_2_DATASET.md))
- [x] `[P1]` Milestone 8.2.1: Dataset integrity audit, ObjectId hex clarification, corpus provenance verification, and reproducibility validation ([MILESTONE_8_2_1_INTEGRITY_AUDIT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_2_1_INTEGRITY_AUDIT.md))
- [x] `[P1]` Milestone 8.3: Supplementary ambiguous queries (AMB-01–AMB-05), pure retrieval metrics library, offline/live evaluation engine, 16 automated tests (374 total backend tests passing), reports & methodology ([retrieval-evaluation-report.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/evaluation/phase4/reports/retrieval-evaluation-report.md))
- [x] `[P1]` Milestone 8.4: Generation faithfulness, groundedness & citation accuracy evaluation (18 unit tests, 392 total backend tests passing, 4 reports & templates) ([generation-evaluation-report.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/evaluation/phase4/reports/generation-evaluation-report.md))
- [x] `[P1]` Milestone 8.4.1: Generation evaluation integrity & scoring validity audit (metric provenance, lexical overlap limitations, citation denominator, synthetic sentinel verification) ([MILESTONE_8_4_1_INTEGRITY_AUDIT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_4_1_INTEGRITY_AUDIT.md))
- [x] `[P1]` Milestone 8.5.1: Performance benchmark architecture inspection (inventory of 17 operations, timing boundaries, offline vs live feasibility, statistical methodology, concurrency risk matrix) ([MILESTONE_8_5_1_PERFORMANCE_AUDIT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_5_1_PERFORMANCE_AUDIT.md))
- [x] `[P1]` Milestone 8.5.2: Document extraction & text chunking micro-benchmark (9 extraction scenarios across TXT/DOCX/PDF, 8 chunking scenarios, 13 validation unit tests, 405 total passing backend tests) ([MILESTONE_8_5_2_MICROBENCHMARK_REPORT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_5_2_MICROBENCHMARK_REPORT.md))
- [x] `[P1]` Milestone 8.5.3: Embedding batch throughput & vector indexing benchmark (Mode A mock throughput: 1,322–37,589 vecs/sec; 6 vector validation scenarios with 100% pass; Mode B & C live separation verified as NOT_RUN; 13 unit tests; 418 total passing backend tests) ([MILESTONE_8_5_3_EMBEDDING_VECTOR_BENCHMARK_REPORT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_5_3_EMBEDDING_VECTOR_BENCHMARK_REPORT.md))
- [x] `[P1]` Milestone 8.5.4: Semantic retrieval, ranking & context assembly benchmark (Mode A retrieval processing across 6 candidate scales: 0.013–0.114 ms, 17k–440k chunks/sec; 100% Qdrant ranking preservation; 100% tenant/model isolation pass; 8 context construction scenarios with 12,000 char budget strictly enforced; 100% citation scrubbing precision; Mode B & C live separation verified as NOT_RUN; 14 unit tests; 432 total passing backend tests) ([MILESTONE_8_5_4_RETRIEVAL_CONTEXT_BENCHMARK_REPORT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_5_4_RETRIEVAL_CONTEXT_BENCHMARK_REPORT.md))
- [x] `[P1]` Milestone 8.5.5: End-to-end RAG query & concurrency benchmark (Mode A simulated pipeline across C=1, 2, 5, 10 with 400 total requests; throughput 1,405–2,834 req/s; 100% reliability; stage timing breakdown; multi-user isolation with 0 cross-user leaks; multi-turn message thread integrity; document scoping; atomic rollback on failure; 50-request burst at 2,870 req/s; Modes B, C, D, E verified as NOT_RUN; 14 unit tests; 446 total passing backend tests) ([MILESTONE_8_5_5_RAG_CONCURRENCY_BENCHMARK_REPORT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_5_5_RAG_CONCURRENCY_BENCHMARK_REPORT.md))
- [x] `[P1]` Milestone 8.5.6: Performance synthesis, experimental analysis & final verification (Consolidated evaluation synthesizing 13 benchmark suites across M8.5.1–8.5.5; PDF parsing bottleneck identified at ~1.0 MB/s, ~50x slower than TXT; vector validation at 175k checks/s; retrieval at 17k–440k chunks/s; concurrency scaling audited with unaccounted latency calculations; compensating rollback accurately documented; memory profiling with soak test limitations; live service status matrix for MongoDB, Qdrant, Gemini, and RAG as NOT_RUN; 446/446 backend tests passing; 0 TS errors; clean build) ([MILESTONE_8_5_6_PERFORMANCE_SYNTHESIS_REPORT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_5_6_PERFORMANCE_SYNTHESIS_REPORT.md))
- [x] `[P1]` Milestone 8.6.1: Security architecture & threat surface audit (Comprehensive strictly read-only audit; 23-threat security matrix; verification of multi-tenant isolation in MongoDB and Qdrant; bcrypt & JWT secret strength validation; magic-byte upload validation; RAG prompt injection meta-prompt and citation scrubbing audit; 4 remediation findings cataloged; 446 tests passing, 0 TS errors, clean build) ([MILESTONE_8_6_1_SECURITY_ARCHITECTURE_AUDIT.md](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/docs/phase4-step8/MILESTONE_8_6_1_SECURITY_ARCHITECTURE_AUDIT.md))
- [ ] `[P1]` Milestone 8.6.2: Security & adversarial attack verification (Penetration test harness, prompt injection suites, cross-tenant isolation testing, upload exploit attacks)
- [ ] `[P1]` Milestone 8.7: Full automated regression suite
- [ ] `[P1]` Milestone 8.8: Final technical documentation & acceptance report

### 4.9 Additional Enhancements
- [ ] `[P2]` Integrate Web Speech API for voice-to-text input during AI Mock Interviews
- [ ] `[P2]` Add PDF export functionality for generated ATS-optimized resumes
- [ ] `[P2]` Implement interactive code runner sandbox for live DSA coding submission
- [ ] `[P3]` Add multi-role selection dropdown with unique skill templates

---

## 💡 Backlog & Long-Term Ideas

- [ ] `[P3]` Analytics dashboard for university career counselors to track cohort readiness
- [ ] `[P3]` GitHub repository scanner for automatic project skill verification
- [ ] `[P3]` LinkedIn profile URL importer


<!-- add task  -->
# CareerPilot AI — 20-Day Production Roadmap

**Start Date:** November 28, 2026  
**Target Completion:** December 17, 2026  
**Goal:** Transition CareerPilot AI from prototype to a production-ready, industry-grade platform with zero dummy flows and live cloud deployment.

---

## Phase 1: Audit & Architecture (Days 1 – 2)
**Focus:** Full system audit (Real vs. Dummy), API/DB schema freeze, and task tracking setup.

- [x] **Day 1 (Setup):** Migrate to personal MongoDB Atlas, clean Git history, and push to personal GitHub repository.
- [x] **Day 1 (Audit Part 1):** Verify Auth, Onboarding, Live Gemini Resume Analyzer, and audit `llmClient.js`, `skillGapService.js`, and `roadmapService.js`.
- [x] **Day 1 (Audit Part 2):** Audit remaining modules (`dsaController.js`, `youtubeService.js`, `mentorController.js`, `interviewController.js`, `ragController.js`) to finalize the Real vs. Dummy matrix.
- [x] **Day 2:** Freeze MongoDB schemas and API contracts for all upgrades; clean up unused mock fallbacks where necessary.

---

## Phase 2: Dynamic Career Engine (Days 3 – 6)
**Focus:** Replace hardcoded logic with live Gemini AI and real user progress tracking.

- [x] **Day 3:** Upgrade `roadmapService.js` to generate dynamic, role-specific roadmaps using live Gemini AI (`llmClient.generateJSON`).
- [x] **Day 4:** Connect `roadmapController.js` and `RoadmapPage.tsx` so new users start at 0% progress with real MongoDB persistence on task completion.
- [x] **Day 5:** Enhance `skillGapService.js` to support dynamic target job roles instead of static default arrays.
- [ ] **Day 6:** End-to-end testing of Onboarding → Resume Analysis → Skill Gap → Dynamic Roadmap flow.

---

## Phase 3: Practice & Learning Modules (Days 7 – 10)
**Focus:** Ensure DSA Practice and YouTube Courses work with real database persistence.

- [ ] **Day 7:** Audit and fix DSA problem listing, filtering, and user submission/solved-status persistence.
- [ ] **Day 8:** Verify and polish the DSA Assessment flow (`DsaAssessmentPage.tsx`) and AI feedback (`dsaFeedbackService.js`).
- [ ] **Day 9:** Test and fix YouTube playlist import (`youtubeService.js`) and course creation flow.
- [ ] **Day 10:** Verify lecture-by-lecture video progress tracking (`courseProgressService.js`) and database persistence.

---

## Phase 4: AI Assistants & Live RAG (Days 11 – 14)
**Focus:** Stabilize AI Mentor, Mock Interviews, and connect live Qdrant Cloud for Document RAG.

- [ ] **Day 11:** Verify AI Mentor (`MentorPage.tsx`) chat history persistence and real student profile context injection.
- [ ] **Day 12:** Test and refine Mock Interview (`InterviewPage.tsx`) question generation and AI answer evaluation.
- [ ] **Day 13:** Set up Qdrant Cloud (free tier), configure environment variables, and verify live document ingestion & chunking.
- [ ] **Day 14:** End-to-end live testing of Document RAG Q&A (`DocumentAssistantPage.tsx`) with accurate source citations.

---

## Phase 5: Production Polish & Stability (Days 15 – 17)
**Focus:** Industry-grade UI/UX, error handling, security, and real-time Dashboard sync.

- [ ] **Day 15:** Sync `DashboardPage.tsx` readiness score and charts with real-time user data from all modules.
- [ ] **Day 16:** Add clean loading skeletons, empty states, and user-friendly error toasts (for API timeouts/rate limits).
- [ ] **Day 17:** Mobile responsiveness check, security/rate-limiter verification, and full TypeScript/build check (`npm run build`).

---

## Phase 6: Deployment & Launch Prep (Days 18 – 20)
**Focus:** Live cloud hosting, production testing, and final documentation.

- [ ] **Day 18:** Deploy backend to Render/Railway and configure production environment variables (Atlas, Gemini, Qdrant, CORS).
- [ ] **Day 19:** Deploy frontend to Vercel and connect live backend API URL.
- [ ] **Day 20:** Complete live end-to-end production testing (new user signup to full prep flow) and finalize project presentation/README.