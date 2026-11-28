# CHANGELOG.md — CareerPilot AI Release History

All notable changes to the CareerPilot AI project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.5.0] - 2026-11-12

### Added
- **Phase 4 Step 8 Milestone 8.6.1: Security Architecture & Threat Surface Audit**:
  - **Comprehensive Strictly Read-Only Security Audit Report**:
    - `docs/phase4-step8/MILESTONE_8_6_1_SECURITY_ARCHITECTURE_AUDIT.md`: In-depth security architectural review inspecting the entire request lifecycle, API entry points, authentication boundaries, tenant isolation rules, document ingestion, RAG retrieval/synthesis, vector operations, and secrets management.
    - Security Threat Matrix cataloging 23 distinct potential threats mapped across 8 key security areas with exact source file line citations, existing test coverage, and verification statuses.
    - Verified multi-tenant isolation across MongoDB queries and Qdrant similarity searches (`userId: req.user.userId`).
    - Verified password hashing with bcrypt (10 rounds) and startup rejection of weak/placeholder JWT secrets.
    - Verified raw binary magic-byte inspection for PDF, DOCX, and TXT uploads with minimum length thresholds.
    - Verified RAG prompt injection meta-prompts and deterministic citation sanitization scrubbing unverified source tags.
    - Cataloged 4 prioritized remediation recommendations: per-user RAG rate limiting, upload rate limiting, client cookie migration, and Multer extension whitelist tightening.
    - Formally confirmed readiness for Milestone 8.6.2 (Adversarial Security Verification & Penetration Testing).

- **Phase 4 Step 8 Milestone 8.5.6: Performance Synthesis, Experimental Analysis & Final Verification**:
  - **Comprehensive Performance Synthesis & Acceptance Report**:
    - `docs/phase4-step8/MILESTONE_8_5_6_PERFORMANCE_SYNTHESIS_REPORT.md`: Comprehensive engineering report consolidating 13 distinct benchmark suites across Milestones 8.5.1 through 8.5.5 with rigorous classification of offline vs. live execution modes.
    - Detailed ingestion profiling: PDF parsing bottleneck identified (~0.93 to 0.97 MB/s, ~186 ms for 100 pages, ~50× slower than TXT) due to Deflate compression and font glyph parsing.
    - Vector engine consolidation: 175,776 checks/sec validation throughput; point serialization throughput of ~150,000 points/sec; clear separation of mock math from live Gemini/Qdrant latency.
    - Retrieval & context consolidation: Candidate resolution at 17k–440k chunks/sec with 100% ranking preservation; 12,000 char budget strictly enforced.
    - Concurrency audit & corrections: Accurate calculation of unaccounted measured latency ($T_{\text{total}} - T_{\text{stages}}$) spanning 0.07 ms at $C=1$ to 1.08 ms at $C=10$; accurate classification of persistence rollback as application-level compensating cleanup; memory profiling and long-term soak testing disclosures.
    - Live service matrix: Documented current offline status for MongoDB, Qdrant, Gemini, and Integrated RAG (`NOT_RUN`).
    - Cross-milestone bottleneck classification: Categorized across measured, inferred, and unmeasured production dimensions.

- **Phase 4 Step 8 Milestone 8.5.5: End-to-End RAG Concurrency & Throughput Benchmark**:
  - **RAG Concurrency & Load Benchmark Harness (`server/evaluation/phase4/performance/` and `server/benchmarks/phase4/`)**:
    - `ragConcurrencyBenchmark.js`: Mode A (Offline Simulated) benchmark evaluating production `executeRAGPipeline()` across 4 concurrency tiers ($C=1, 2, 5, 10$) with 100 requests per tier (400 requests total). Throughput scaled from 1,405.49 req/s ($C=1$) to 2,833.63 req/s ($C=2$), 2,722.11 req/s ($C=5$), and 2,602.31 req/s ($C=10$). Latency $p50$ scaled from 0.51 ms to 3.05 ms. 100% success rate with 0 dropped or timed-out requests. Discrete stage timing breakdown for embedding, Qdrant search, MongoDB hydration, and generation. Modes B, C, D, E safely designated as `NOT_RUN` with diagnostic reasons.
    - `ragLoadBenchmark.js`: Load and isolation suite verifying multi-user concurrent isolation (5 users, 50 requests, 0 leaks), multi-turn conversation thread integrity (strict 4 messages per 2-turn thread), document-scoping isolation (0 cross-doc citations), error injection (400 validation, 403 foreign doc access), atomic rollback on message persistence failure, empty evidence refusal handling, and 50-request parallel burst load (completed in 17.42 ms at 2,870 req/s).
    - `runRAGConcurrencyBenchmarks.js`: Unified orchestrator writing machine-readable JSON reports.
    - Proxy wrappers in `server/benchmarks/phase4/` ensuring identical entry-point behavior.
  - **Benchmark Validation Test Suite (`server/tests/ragConcurrencyBenchmark.test.js`)**:
    - 14 unit tests verifying worker pool scheduling, task error handling, question dataset answerability flags, multi-tenant isolation, multi-turn message counts, document scoping, 400/403 rejections, atomic rollback on failure, empty evidence handling, 50-request burst execution, stage breakdown validation, mathematical throughput formulas, and live mode guardrails.
  - **Machine-Readable Reports & Documentation**:
    - `server/evaluation/phase4/performance/reports/rag-concurrency-benchmark.json`
    - `server/evaluation/phase4/performance/reports/rag-load-benchmark.json`
    - `docs/phase4-step8/MILESTONE_8_5_5_RAG_CONCURRENCY_BENCHMARK_REPORT.md`
  - **Test Suite Reconciliation**:
    - 446 backend tests passing across 20 test files (`node --test tests/*.test.js`), 0 failures.
    - 0 TypeScript compilation errors (`npx tsc --noEmit`).
    - Vite production build clean (`built in 13.91s`).

- **Phase 4 Step 8 Milestone 8.5.4: Semantic Retrieval, Ranking & Context Assembly Benchmark**:
  - **Retrieval & Context Benchmark Harness (`server/evaluation/phase4/performance/`)**:
    - `retrievalBenchmark.js`: Mode A (Offline) benchmark across 6 candidate scales (1, 3, 5, 10, 25, 50 chunks) measuring Qdrant result normalization, in-memory Mongoose stub resolution (17,241 to 440,528 chunks/sec), ranking-order preservation (100%), and tenant isolation security checks (mismatched userIds, mismatched documentIds, mock embeddings, non-embedded statuses). Mode B (Live MongoDB) and Mode C (Live Qdrant) safely designated as `NOT_RUN` with offline reasons documented.
    - `contextBenchmark.js`: Mode A benchmark evaluating production `buildRAGContext()` across 8 architectural scenarios (CTX-01 to CTX-08) covering short, medium, near-budget, over-budget (12,000 char budget strictly enforced), multi-document, duplicate deduplication (5 unique from 10 inputs), empty evidence (0 chars/sources), and long chunks (first chunk guarantee). Mean latency 0.0007 ms to 0.0356 ms.
    - `runRetrievalBenchmarks.js`: Unified orchestrator writing machine-readable JSON reports.
  - **Benchmark Validation Test Suite (`server/tests/retrievalBenchmark.test.js`)**:
    - 14 unit tests verifying ranking preservation, tenant isolation, cross-document tampering rejection, mock embedding exclusion, non-embedded chunk rejection, missing chunk accounting, empty chunk handling, context formatting, 12,000 char budget enforcement, deduplication, citation sanitization, and hallucinated source scrubbing.
  - **Machine-Readable Reports & Documentation**:
    - `server/evaluation/phase4/performance/reports/retrieval-benchmark.json`
    - `server/evaluation/phase4/performance/reports/context-benchmark.json`
    - `docs/phase4-step8/MILESTONE_8_5_4_RETRIEVAL_CONTEXT_BENCHMARK_REPORT.md`
  - **Test Suite Reconciliation**:
    - 432 backend tests passing across 19 test files (`node --test tests/*.test.js`), 0 failures.
    - 0 TypeScript compilation errors (`npx tsc --noEmit`).
    - Vite production build clean (`built in 16.67s`).
- **Phase 4 Step 8 Milestone 8.5.1: Performance Benchmark Architecture Inspection**:
  - Comprehensive architectural audit of 17 operations across ingestion, chunking, embedding, indexing, and end-to-end RAG pipeline.
  - Identification of existing timing instrumentation (`retrievalService.js`) and uninstrumented phases.
  - Concurrency design with 4 safe tiers ($C=1, 2, 5, 10$) and analysis of Qdrant in-flight document locks (`409 Conflict`).
  - Strict classification of execution modes: Mode A (Offline/Simulated), Mode B (Live Integration), and Mode C (Mixed).
  - Statistical framework establishing warm-up rules, cold-start isolation, and $p99$ small-population sample limitations.
  - Comprehensive audit document: `docs/phase4-step8/MILESTONE_8_5_1_PERFORMANCE_AUDIT.md`.

- **Phase 4 Step 8 Milestone 8.5.3: Embedding Throughput & Vector Indexing Benchmark**:
  - **Embedding & Vector Benchmark Harness (`server/evaluation/phase4/performance/`)**:
    - `embeddingBenchmark.js`: Mode A (Offline/Mock) throughput across 6 batch sizes (1, 5, 10, 25, 50, 100 chunks) using production `gemini-embedding-2` 768-dim asymmetric QA format (`title: ... | text: ...`). Mode B (Live Gemini) probe evaluating connectivity and safely designated as `NOT_RUN` with diagnostic reason.
    - `vectorValidationBenchmark.js`: Evaluates vector validation throughput across 6 scenarios: dense 768-dim vectors (175,776 checks/sec), dimension mismatches, non-finite values (`NaN`, $\pm\infty$), non-array types, mock embedding Qdrant rejection, and model/version metadata consistency.
    - `qdrantIndexingBenchmark.js`: Evaluates Qdrant point preparation and RFC-4122 v4 deterministic UUID hashing across 6 batch tiers (130,000–160,000 points/sec). Mode C (Live Qdrant) probed and safely designated as `NOT_RUN` with isolation safeguards and ephemeral collection patterns documented.
    - `runEmbeddingBenchmarks.js`: Unified orchestrator generating machine-readable JSON reports.
  - **Benchmark Validation Test Suite (`server/tests/embeddingBenchmark.test.js`)**:
    - 13 unit tests verifying vector validation rules, non-finite rejection, RFC-4122 v4 UUID determinism, payload assembly, live probe handling, and isolation safeguards.
  - **Machine-Readable Reports & Documentation**:
    - `server/evaluation/phase4/performance/reports/embedding-benchmark.json`
    - `server/evaluation/phase4/performance/reports/vector-validation-benchmark.json`
    - `server/evaluation/phase4/performance/reports/qdrant-indexing-benchmark.json`
    - `docs/phase4-step8/MILESTONE_8_5_3_EMBEDDING_VECTOR_BENCHMARK_REPORT.md`
  - **Test Suite Reconciliation**:
    - 418 backend tests passing across 18 test files (`node --test tests/*.test.js`), 0 failures.
    - 0 TypeScript compilation errors (`npx tsc --noEmit`).
    - Vite production build clean (`built in 9.58s`).

- **Phase 4 Step 8 Milestone 8.5.2: Document Extraction & Text Chunking Micro-Benchmark**:
  - **Performance Benchmark Harness (`server/evaluation/phase4/performance/`)**:
    - `benchmarkUtils.js`: Monotonic high-resolution timing, linear interpolation percentiles ($p50, p95, p99$), descriptive statistics, V8 memory snapshots, and CPU utilization tracking.
    - `fixtureGenerator.js`: Deterministic, synthetic multi-size document generator (TXT, DOCX ZIP, PDF 1.4) and 5 distinct text structures for chunking evaluation.
    - `documentExtractionBenchmark.js`: 9 extraction scenarios across TXT (10KB, 100KB, 500KB), DOCX (10KB, 100KB, 500KB), and PDF (5, 25, 100 pages).
    - `chunkingBenchmark.js`: 8 chunking scenarios evaluating raw `chunkText()` and enriched `generateDocumentChunks()` across structural variants and volume scales.
    - `runMicroBenchmarks.js`: Unified orchestrator writing machine-readable JSON reports.
  - **Benchmark Validation Test Suite (`server/tests/benchmarkUtils.test.js`)**:
    - 13 unit tests verifying percentile interpolation, statistic calculations, empty/invalid sample handling, memory/CPU snapshots, and synthetic fixture validity.
  - **Machine-Readable Reports & Documentation**:
    - `server/evaluation/phase4/performance/reports/document-extraction-benchmark.json`
    - `server/evaluation/phase4/performance/reports/chunking-benchmark.json`
    - `docs/phase4-step8/MILESTONE_8_5_2_MICROBENCHMARK_REPORT.md`
  - **Test Suite Reconciliation**:
    - 405 backend tests passing across 17 test files (`node --test tests/*.test.js`), 0 failures.
    - 0 TypeScript compilation errors (`npx tsc --noEmit`).
    - Vite production build clean (`built in 14.24s`).

## [2.4.0] - 2026-11-08

### Added
- **Phase 4 Step 8 Milestone 8.4: Generation Faithfulness, Groundedness & Citation Accuracy Evaluator**:
  - **Generation Metrics Library (`server/evaluation/generationMetrics.js`)**:
    - Pure functions for Key-Fact Coverage, Claim-Level Groundedness (`SUPPORTED`, `PARTIALLY_SUPPORTED`, `UNSUPPORTED`, `CONTRADICTED`, `NON_FACTUAL`), Answer Relevance (0–4 rubric), Citation Precision, Citation Recall, Unanswerable Refusal Evaluator, Ambiguity Handling, and Adversarial Security Verification.
    - Integrated synthetic sentinel safeguards protecting against secret leakage without touching real environment variables.
  - **Generation Evaluator Engine (`server/evaluation/generationEvaluator.js`)**:
    - Evaluates 24 answerable questions, 6 unanswerable questions, 5 ambiguous queries, and 6 security test cases.
    - Supports `offline` simulation (deterministic fixtures) and `live` mode with prerequisite gate checks.
    - Generates human-review template artifact (`human-review-template.json`) with 30 items marked `PENDING`.
  - **Automated Evaluator Test Suite (`server/tests/generationEvaluator.test.js`)**:
    - 18 unit tests covering all required rubric conditions, edge cases, synthetic secret protection, and category segregation.
  - **Evaluation Reports & Methodology (`server/evaluation/phase4/reports/`)**:
    - `generation-evaluation-report.json`, `generation-evaluation-report.md`, `generation-evaluation-methodology.md`, `human-review-template.json`.
  - **Test Suite Verification**:
    - All 392 backend tests pass cleanly across 16 test files (`node --test tests/*.test.js`).
    - Verified 0 TypeScript compilation errors (`npx tsc --noEmit`).
    - Verified 100% successful production build (`tsc && vite build`).

## [2.3.0] - 2026-11-08

### Added
- **Phase 4 Step 8 Milestone 8.3: Retrieval Performance & Ranking Metrics Evaluator**:
  - **Supplementary Ambiguous Queries (`server/evaluation/ragBenchmarkDataset.json`)**:
    - Added AMB-01 through AMB-05 to a separate `ambiguousQueries[]` array in the benchmark dataset, covering scheduler ambiguity, database vs OS MVCC, concurrency blocking, consistency models, and timeout mechanisms.
    - Preserved all 30 primary benchmark questions and 6 adversarial security test cases unchanged without assigning fabricated chunk IDs or answers.
  - **Mathematical Metrics Library (`server/evaluation/retrievalMetrics.js`)**:
    - Pure functions for HitRate@K, MRR@K, Precision@K, Recall@K, Multi-Chunk Evidence Coverage, and Multi-Document Coverage.
    - Explicit handling for fewer than K available results (standard IR convention dividing by K, plus diagnostic `precisionAtAvailableK`).
    - Robust deduplication safeguards preventing duplicate retrieved chunks from inflating relevant counts.
  - **Retrieval Evaluator Engine (`server/evaluation/retrievalEvaluator.js`)**:
    - Evaluates 24 answerable primary questions, excluding 6 unanswerable questions, 5 ambiguous queries, and 6 security test cases.
    - Supports `offline` (simulated ranking) and `live` (with external service gate checks) modes under isolated `EVAL_USER_ID`.
  - **Automated Evaluator Test Suite (`server/tests/retrievalEvaluator.test.js`)**:
    - 16 unit tests verifying deduplication, metrics math, edge cases, fewer-than-K handling, multi-chunk coverage, multi-document coverage, and exclusion filtering.
  - **Evaluation Reports & Methodology (`server/evaluation/phase4/reports/`)**:
    - `retrieval-evaluation-report.json`, `retrieval-evaluation-report.md`, and `retrieval-evaluation-methodology.md`.
  - **Test Suite Verification**:
    - Verified all 374 backend unit/integration tests pass cleanly across 15 test files (`node --test tests/*.test.js`).
    - Empirically reconciled the 358 test baseline: individual test files sum to exactly 358 tests (181 in `services.test.js` + 177 across 13 other suites).
    - Verified 0 TypeScript compilation errors (`npx tsc --noEmit`).

## [2.2.0] - 2026-11-07

### Added
- **Phase 4 Step 7: Frontend Integration, UX Refinement & End-to-End Verification**:
  - **Knowledge Base Refinement (`client/src/pages/DocumentsPage.tsx`)**:
    - Added dedicated status badges for `uploaded` and `processing` stages in `getStatusBadge()`.
    - Removed simulated `setTimeout` progress stages in favor of honest real-time processing feedback.
    - Verified complete lifecycle from ingestion, extraction, chunking, embedding, to indexing.
  - **Document Assistant UI/UX Enhancements (`client/src/pages/DocumentAssistantPage.tsx`)**:
    - **Document Scoping Selector**: Unindexed documents remain visible but disabled (`opacity-40 cursor-not-allowed`) with informative tooltips ("Indexing required before searching") and "Needs Index" badges, preventing user confusion or 400 rejection errors.
    - **Click-Outside Dropdown Handling**: Added `useRef` and document listener to dismiss the scoping dropdown cleanly on outside clicks.
    - **Message Loading State & Skeleton**: Added dedicated `loadingMessages` state and multi-bubble animated loading skeleton (`animate-pulse`) when switching conversations.
    - **Mobile Conversation Drawer**: Added slide-over conversation drawer (`md:hidden`) with full history, new chat trigger, delete capability, and backdrop overlay for mobile accessibility.
  - **Global UX Polish (`client/src/components/Navbar.tsx`)**:
    - Removed hardcoded "3" notification badge from the notification bell.
  - **Full Automated Verification**:
    - Verified all 358 backend unit/integration tests pass cleanly with zero regressions (`node --test tests/*.test.js`).
    - Verified 0 TypeScript compilation errors (`npx tsc --noEmit`).
    - Verified production build bundle generated successfully (`tsc && vite build`).

## [2.1.0] - 2026-11-07

### Added
- **Phase 4 Step 6: Semantic Retrieval & Complete RAG Pipeline + Technical Audit**:
  - **Centralized Retrieval Service (`server/src/services/retrievalService.js`)**:
    - `generateQueryEmbedding`: Generates 768-dimensional query vectors using `formatQueryForEmbedding()` and Google's `gemini-embedding-2` model via the centralized AI client. Enforces 1,000-character input limits and rejects non-finite vectors or mock vectors in production.
    - `searchRelevantChunks`: Executes Cosine similarity search on Qdrant with strict tenant isolation filters (`userId`, `isMockEmbedding: false`, model, version). Supports optional verified document ID scoping with configurable `topK` (default 5, max 10).
    - `fetchOriginalChunks`: Resolves original chunk text strictly from MongoDB (`DocumentChunk`), preserving exact Qdrant ranking order. Strictly verifies tenant ownership (`userId`), document matching (`documentId`), embedding status (`embedded`), model (`gemini-embedding-2`), version (`asymmetric-qa-v1`), and rejects mock chunks.
    - `buildRAGContext`: Deduplicates overlapping chunks, formats structured context blocks using stable source tags (`[SOURCE_1]`, `[SOURCE_2]`), and enforces a 12,000-character context budget (~3,000–4,000 tokens). Missing page numbers remain null (never invented).
    - `generateGroundedAnswer`: Construct prompts with strict anti-hallucination instructions and prompt injection defenses (treating document chunks purely as untrusted passive evidence). Handles insufficient evidence without fabricating answers.
    - `validateCitations` & `sanitizeAnswerText`: Scans model output for `[SOURCE_X]` tokens and validates them against the active MongoDB source map, discarding hallucinated citation tags and **scrubbing unverified tags (like `[SOURCE_99]`) directly from the displayed answer text**.
    - `executeRAGPipeline`: Orchestrates end-to-end question answering, validates document formats/ownership/indexing eligibility (rejects unindexed docs with 400), guarantees atomic message persistence without dangling records on AI failures, and captures latency metrics.
  - **Qdrant Vector Database Integration Enhancements (`server/src/services/qdrantService.js`)**:
    - Automatic creation and verification of payload indexes for `userId`, `documentId`, `chunkId`, `embeddingModel`, `embeddingVersion`, and `isMockEmbedding` on new and existing collections.
  - **Mongoose Database Models (`server/src/models/`)**:
    - `RAGConversation.js`: Dedicated document QA conversation model storing `userId`, `title`, `selectedDocumentIds`, and timestamps.
    - `RAGMessage.js`: Stores `conversationId`, `userId`, `role` (`user`|`assistant`), `content`, `citations` (structured MongoDB metadata), and `retrievalMetadata` (latency breakdown and chunk counts).
  - **Express Controller & Endpoints (`server/src/controllers/ragController.js`, `server/src/routes/ragRoutes.js`)**:
    - `POST /api/rag/query`: Authenticated question answering with citation validation, query length checks, and persistence.
    - `GET /api/rag/conversations`: Lists user conversations sorted by update time.
    - `GET /api/rag/conversations/:id`: Returns full message history with verified citations. Rejects malformed ObjectId with 404.
    - `DELETE /api/rag/conversations/:id`: Deletes conversation and cascades message cleanup. Rejects malformed ObjectId with 404.
    - Mounted at `/api/rag` in `server/src/app.js` with `authMiddleware`.
  - **AI Layer Enhancements (`server/src/ai/llmClient.js`)**:
    - Added realistic mock generator for `task: 'rag_qa'` to maintain full offline development and testing capability (`MOCK_AI=true`).
  - **Frontend Document Assistant (`client/src/pages/DocumentAssistantPage.tsx`, `client/src/types/index.ts`)**:
    - Modern glassmorphic chat interface with conversation history sidebar, new chat creation, and deletion.
    - Document scoping filter dropdown allowing question targeting across all documents or specific uploaded files.
    - Interactive citation cards displaying source tag, filename, chunk #, and page #.
    - Interactive Citation Inspector drawer allowing users to inspect the exact chunk excerpt verified from MongoDB.
    - Observability metrics badge displaying Qdrant search and generation latency.
    - Navigation link added to `Sidebar.tsx` ("Doc Assistant") and header button on `DocumentsPage.tsx`.
    - Centralized TypeScript interfaces (`RAGConversationItem`, `RAGMessageItem`, `RAGCitation`, `RAGRetrievalMetadata`, `RAGQueryResponse`).
  - **Comprehensive Test Suite (`server/tests/phase4RAG.test.js`)**:
    - 27/27 tests passing covering query embedding, Qdrant filtering, tenant isolation, MongoDB chunk retrieval, context building, injection defense, citation validation & answer scrubbing, unindexed document rejection, malformed ID validation, atomic conversation rollback on message failure, comprehensive citation scenarios, conversation lifecycle, and controller handlers.
    - Full backend regression verification: 358/358 tests passing across all test files (`node --test tests/*.test.js`).
    - Zero TypeScript compilation errors in frontend.

## [2.0.0] - 2026-11-07

### Added
- **Phase 4 Step 5: Qdrant Vector Database Integration**:
  - **Centralized Qdrant Service (`server/src/services/qdrantService.js`)**:
    - Integration of `@qdrant/js-client-rest` with singleton pattern client initialization and `checkCompatibility: false`.
    - Deterministic RFC-4122 v4 UUID point generation (`chunkIdToUUID`) from MongoDB chunk ObjectIds via MD5 hashing for idempotent upserts.
    - Automated collection management (`initializeCollection`) creating 768-dimensional collections with Cosine distance and auto-indexing payload fields (`userId`, `documentId`, `chunkId`).
    - Enforced tenant isolation across all vector operations (`indexDocumentChunks`, `deleteDocumentVectors`, `getDocumentIndexStatus`).
    - Explicit rejection of mock embeddings (`isMockEmbedding: true`) from being persisted to Qdrant.
    - Batch vector upsert with exponential backoff retries for network resilience.
    - Lifecycle management transitioning MongoDB documents to `indexed` only upon 100% chunk vector upsert success.
    - Cascading vector deletion (`deleteDocumentVectors`) ensuring zero orphaned points upon document removal.
    - Real-time indexing metrics aggregation and vector store health check endpoint.
  - **Schema Extensions**:
    - `Document` (`server/src/models/Document.js`): Added `indexedChunkCount`, `indexedAt`, and `indexingError`.
    - `DocumentChunk` (`server/src/models/DocumentChunk.js`): Added `indexingStatus`, `qdrantPointId`, `indexedAt`, and `indexingError`.
  - **Controller & Endpoints (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
    - `GET /api/documents/vector-health`: Qdrant connectivity and collection health status.
    - `POST /api/documents/:id/index`: Authenticated vector indexing pipeline.
    - `GET /api/documents/:id/index-status`: Real-time chunk indexing breakdown.
    - `POST /api/documents/:id/index/retry`: Retry indexing for failed chunks.
    - Updated `DELETE /api/documents/:id` to cascade-delete vectors from Qdrant prior to MongoDB record deletion.
  - **Frontend Knowledge Base (`client/src/pages/DocumentsPage.tsx`, `client/src/types/index.ts`)**:
    - Added "Index" / "Re-index" action button with live spinner for embedded/indexed documents.
    - Added "Indexed" status badge (purple with Layers icon) and indexed chunk count pill.
    - Chunk inspection modal displays `Qdrant` indexing badge or `Index Failed` tags.
  - **Environment Configuration (`server/src/config/env.js`, `server/.env.example`)**:
    - Added `QDRANT_URL`, `QDRANT_API_KEY`, and `QDRANT_COLLECTION_NAME` with sanitization.
  - **Test Suite (`server/tests/phase4Qdrant.test.js`)**:
    - 16/16 unit and integration tests passing covering UUID determinism, vector validation, collection creation, schema verification, indexing orchestration, mock embedding rejection, duplicate retry idempotency, tenant isolation, cascading deletion, index status, and health checks.
    - 150/150 centralized tests passing in `server/tests/services.test.js`.
    - 0 TypeScript compilation errors in frontend.

## [1.9.0] - 2026-11-07

### Added
- **Phase 4 Step 4: Embedding Generation**:
  - **Gemini Embedding Client (`server/src/ai/llmClient.js`)**:
    - Centralized support for Google's `gemini-embedding-2` model via the `@google/genai` SDK.
    - Single embedding (`generateEmbedding`) and batch embedding (`generateEmbeddings`) functions.
    - Configurable output dimensionality via Matryoshka Representation Learning (default: 768).
    - Deterministic mock embedding generator (`generateMockEmbedding`) using Mulberry32 PRNG and L2 normalization for 100% offline development and testing.
  - **Embedding Orchestrator Service (`server/src/services/embeddingService.js`)**:
    - `embedSingleText`: Validates text constraints, maximum character limits (25,000 chars), and performs retries with exponential backoff for quota, timeout, and service errors.
    - `embedDocumentChunks`: Batch processing (50 chunks/batch), chunk status tracking, vector validation (finite numbers, dimension verification), and document status progression to `embedded`.
    - `getEmbeddingStatus`: Aggregated status metrics (pending/processing/embedded/failed) and sample error inspection.
    - `retryFailedEmbeddings`: Resets failed chunks to pending and triggers re-embedding.
  - **Schema Extensions**:
    - `DocumentChunk` (`server/src/models/DocumentChunk.js`): Added `embedding`, `embeddingModel`, `embeddingDimensions`, `embeddingStatus`, `embeddingError`, `embeddedAt`, `isMockEmbedding`.
    - `Document` (`server/src/models/Document.js`): Added `embedded` status, `embeddedChunkCount`, `embeddingModel`.
  - **Controller & Endpoints (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
    - `POST /api/documents/:id/embed`: Authenticated chunk embedding with prerequisite status validation.
    - `GET /api/documents/:id/embedding-status`: Real-time status inspection.
    - `POST /api/documents/:id/embed/retry`: Re-attempts embedding for failed chunks.
  - **Frontend Enhancements (`client/src/pages/DocumentsPage.tsx`, `client/src/types/index.ts`)**:
    - Added "Embedded" status badge (cyan with Brain icon).
    - Added "Embed" / "Re-embed" action button with live spinner.
    - Document card displays embedded chunk count.
    - Chunk inspection modal displays embedding dimensionality tags (`Vector (768d)`) and status.
  - **Test Suite (`server/tests/phase4Embedding.test.js`)**:
    - 21 unit, integration, and HTTP controller tests covering single embedding, batch embedding, custom dimensions, determinism, differentiation, validation, limits, retries, schemas, orchestration, idempotency, tenant isolation, and API handlers.
    - Full suite passing: 133/133 centralized tests, 262/262 total tests, 0 TypeScript errors.

## [1.8.0] - 2026-11-06

### Added
- **Phase 4 Step 3: Text Chunking & Metadata Attachment**:
  - **Dedicated Text Chunking Service (`server/src/services/textChunkingService.js`)**:
    - Paragraph-aware and sentence-aware chunking algorithm splitting text along natural semantic boundaries.
    - Configurable parameters: `chunkSize` (default: 1,000 characters), `chunkOverlap` (default: 150 characters) with word boundary preservation.
    - Handling for unusually long paragraphs: recursively splits sentences and oversized blocks at whitespace cut points without word truncation.
    - Complete protection against empty/whitespace chunks and infinite overlap loops (`chunkOverlap < chunkSize`).
  - **DocumentChunk Mongoose Model (`server/src/models/DocumentChunk.js`)**:
    - Schema storing `documentId`, `userId`, `chunkIndex`, `chunkText`, `characterCount`, `wordCount`, `sourceFileName`, `fileType`, `pageNumber`, `config`, and timestamps.
    - Unique compound index `{ documentId: 1, chunkIndex: 1 }` preventing duplicate chunks.
    - Compound index `{ userId: 1, createdAt: -1 }` for tenant-isolated queries and cascade cleanup.
  - **Document Processing Lifecycle Realignment (`server/src/models/Document.js`)**:
    - Replaced premature `'indexed'` default with accurate state lifecycle: `uploaded` → `extracted` → `chunked` → `indexed` (reserved for Step 4 Qdrant integration) → `failed`.
    - Added `chunkCount` field to track chunk statistics.
  - **Controller & Endpoints (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
    - Integrated automatic chunk generation and persistence into `POST /api/documents/upload`.
    - Cascade deletion: `DELETE /api/documents/:id` atomically deletes all associated `DocumentChunk` records.
    - Added `GET /api/documents/:id/chunks` with strict user isolation (HTTP 404 for cross-user requests).
    - Added `POST /api/documents/:id/chunk` allowing document re-chunking with custom configuration.
  - **Knowledge Base Frontend Enhancements (`client/src/pages/DocumentsPage.tsx`)**:
    - Real-time status badges for `Chunked`, `Extracted`, `Indexed`, and `Failed`.
    - Document card `chunkCount` indicators (`X chunks`).
    - Tabbed Document View Modal: "Extracted Text" and "Chunks (X)" allowing authorized users to inspect individual chunk cards, characters, and words directly in the UI with copy-to-clipboard actions.
  - **Test Suite Expansion (`server/tests/phase4TextChunking.test.js`)**:
    - 17 unit and integration tests covering paragraph chunking, long paragraph splitting, sentence boundaries, configurable parameters, empty inputs, sequential indexing, metadata, database persistence, duplicate prevention, user isolation, status transitions, and failure handling.
    - Backend test suite expanded to 182 passing tests (`node --test tests/*.test.js`) and 112 centralized tests (`npm test`).

## [1.7.0] - 2026-11-06

### Added
- **Phase 4 Step 2: Document Ingestion & Multi-Format Text Extraction**:
  - **Multi-Format Document Extraction Service (`server/src/services/documentExtractorService.js`)**:
    - **PDF Text Extraction**: Uses `pdf-parse` v2 with header magic-byte verification (`%PDF-`), page extraction, word counting, and paragraph splitting. Detects and rejects empty or image-only scanned PDFs with `INSUFFICIENT_TEXT`.
    - **DOCX Text Extraction**: Installed `mammoth` (v1.11.0) and implemented raw text extraction with paragraph boundary preservation and PK ZIP signature validation (`PK\x03\x04` / `PK\x05\x06`).
    - **Plain Text (TXT) Extraction**: UTF-8 text decoder with CRLF-to-LF newline normalization, word/paragraph metrics, and null-byte (`0x00`) detection rejecting binary files disguised as `.txt`.
    - **Size & Memory Safety**: Strictly enforces 10MB limit; processes files safely in memory buffers without disk temp storage or path disclosure.
  - **Document Model & Schema (`server/src/models/Document.js`)**:
    - Mongoose schema tracking `userId`, `originalFileName`, `storedFileName`, `mimeType`, `fileSize`, `fileType` (`pdf`|`docx`|`txt`), `fileHash` (SHA-256), `extractedText`, `pageCount`, `wordCount`, `paragraphCount`, `processingStatus` (`processing`|`indexed`|`failed`), and `processingError`.
    - Compound index `{ userId: 1, createdAt: -1 }` for low-latency queries and strict user data segregation.
  - **Document Controller & Endpoints (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
    - `POST /api/documents/upload`: File upload, validation, extraction, and MongoDB creation.
    - `GET /api/documents`: List user's documents (omits large `extractedText` for high-throughput listing).
    - `GET /api/documents/:id`: Full document detail with `extractedText` and strict owner validation (404 on cross-user access).
    - `DELETE /api/documents/:id`: Deletes document by ID with owner validation.
    - Mounted on `app.use('/api/documents', documentRoutes)` in `server/src/app.js`.
  - **Knowledge Base Frontend (`client/src/pages/DocumentsPage.tsx`)**:
    - Drag-and-drop file dropzone with real-time format validation, size limit checks, and intuitive drop state indicators.
    - Multi-stage upload progress indicator: `1/3 Uploading File` → `2/3 Validating & Extracting Text` → `3/3 Saving to Knowledge Base`.
    - Document card library with format badges, word/page counts, human-readable file sizes, and creation timestamps.
    - Interactive text inspection drawer/modal with copy-to-clipboard functionality.
    - Document deletion modal with confirmation.
    - Integrated into sidebar navigation (`FolderOpen` icon, `/documents`).
  - **Test Suite Expansion (`server/tests/phase4DocumentIngestion.test.js`)**:
    - 10 comprehensive unit and integration tests verifying PDF extraction, DOCX extraction, TXT extraction, scanned PDF rejection, corrupted DOCX rejection, 10MB limit enforcement, user isolation, and deletion.
    - Backend test suite expanded from 155 to 165 passing tests with zero regressions.

## [1.6.0] - 2026-11-06

### Added
- **Phase 3: Complete AI Resume Analyzer & Diagnostic Engine**:
  - **Full 9-Section Gemini AI Schema**: Enforces structured JSON output covering `overallScore`, `atsAnalysis`, `skillsAnalysis`, `experienceAnalysis`, `projectsAnalysis`, `educationAnalysis`, `writingAnalysis`, `recommendations`, and `rewrittenBulletPoints`.
  - **Fact-Preserving Bullet Rewrites**: Strict AI prompt rules ensuring bullet point rewrites preserve truthful candidate claims and experience without hallucinating unearned metrics or achievements.
  - **Blended Dual-Engine Scoring**: Combines deterministic 7-category ATS rubric (50%) and Gemini contextual semantic evaluation (50%) into a transparent 0-100 score persisted with explicit formula details.
  - **Deep Multi-Sub-Schema Persistence**: Extended `Resume` Mongoose schema with `scoringBreakdown`, `atsAnalysis`, `skillsAnalysis`, `experienceAnalysis`, `projectsAnalysis`, `educationAnalysis`, `writingAnalysis`, and `prioritizedRecommendations`.
  - **Job-Specific Alignment Engine**: Supports Mode A (General target role analysis) and Mode B (Arbitrary job description matching) returning matching/missing skill tags and alignment percentage.
  - **Multi-Stage Frontend Progress Indicator**: Provides staged real-time feedback during analysis (`1/4 Uploading` → `2/4 Extracting Text` → `3/4 Gemini AI Analysis` → `4/4 Scoring & Recommendations`).
  - **Comprehensive Audit Report Generation**: Extended `resumeReportService.js` to render the complete 9-section diagnostic breakdown in downloadable text audit reports with recruiter disclaimers.
  - **Comprehensive Test Suite**: Added `server/tests/phase3ResumeAnalyzer.test.js` (11 unit tests) expanding total test suite to 155 passing tests.

## [1.5.0] - 2026-11-06

### Added
- **Phase 2: Official Google Gemini API Integration (`server/src/ai/llmClient.js`)**:
  - Integrated official `@google/genai` SDK for Node.js CommonJS environment.
  - Selected and configured `gemini-3.5-flash-lite` as the verified default high-performance model for both text generation and native JSON schema output.
  - Dual-mode execution engine:
    - `MOCK_AI=true`: Preserves offline mock mode for local testing without external API calls or token consumption.
    - `MOCK_AI=false`: Executes live requests against Google Gemini API with timeout protection and structured JSON parsing.
    - Strict failure guarantees: Replaces silent fallbacks with typed error throws when real Gemini calls fail.
  - Reusable AI client functions:
    - `generateText(prompt, options)`: Domain-tailored text generation.
    - `generateJSON(prompt, options)`: Enforced JSON generation with markdown fence stripping and `requiredFields` schema validation.
  - 8 Typed Gemini Error Classes:
    - `GeminiError` (base class)
    - `GeminiAuthError` (401 - Invalid API key)
    - `GeminiQuotaError` (429 - Quota or rate limit exceeded)
    - `GeminiModelError` (404 - Unsupported/deprecated model ID)
    - `GeminiTimeoutError` (504 - Request timeout)
    - `GeminiNetworkError` (502 - Network connectivity failure)
    - `GeminiParseError` (502 - Malformed JSON or missing required fields)
    - `GeminiServiceError` (503 - Service overload)
  - Secrets sanitization: Automatic masking of `LLM_API_KEY` across all logs, error messages, and stack traces.
  - Transient 503 retry strategy: Automatically falls back to `gemini-3.5-flash-lite` if the primary model encounters a temporary high-demand spike.
- **Agent Refactoring**:
  - `resumeAgent.js`: Updated to utilize `generateJSON()` with schema validation for `atsScore`, `strengths`, and `weaknesses`.
  - `interviewAgent.js`: Migrated question generation and answer grading to structured `generateJSON()`.
  - `orchestrator.js`: Enriched mentor and task payloads with structured context formatting.
  - `errorHandler.js`: Added native handling for `err.isGeminiError` to return accurate HTTP status codes and sanitized messages.
- **Diagnostic & Test Suites**:
  - `server/tests/phase2GeminiIntegration.test.js`: 6 unit tests verifying mock generation, fence stripping, field validation, and error classification.
  - `server/scripts/testGeminiLive.js`: End-to-end diagnostic script verifying live text generation, live JSON generation, invalid credentials rejection, and model error handling against the real Google API.
  - Test suite expanded to 67 passing tests (`node --test tests/services.test.js`).

## [1.4.0] - 2026-11-04

### Added
- **Phase 1: Environment, Security & Backend Foundation**:
  - **Centralized Environment Configuration & Startup Validator (`server/src/config/env.js`)**:
    - Schema validation for `PORT` (1-65535), `NODE_ENV`, `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `LLM_PROVIDER`, and `LLM_API_KEY`.
    - Proactive rejection of known placeholder secrets (`YOUR_STRONG_RANDOM_SECRET`, `careerpilot_super_secret_jwt_key_2026`, etc.) and short keys (< 16 chars in dev, < 32 in prod).
    - Secret masking in startup logs (`getSanitizedConfig()`).
  - **Robust MongoDB Connection Manager (`server/src/config/db.js`)**:
    - Connection state checking preventing multiple connections.
    - Synchronous connection gating prior to accepting HTTP traffic.
    - Replaced broken "offline fallback mode" with explicit termination (exit code 1) and actionable diagnostics when MongoDB is unavailable.
    - Event listeners for `connected`, `disconnected`, and `error`.
  - **Hardened Authentication & Authorization**:
    - Removed hardcoded fallback secrets in `authMiddleware.js` and `authController.js`.
    - Distinct 401 handling for `TokenExpiredError` vs `JsonWebTokenError`.
    - Use of configurable `JWT_EXPIRES_IN`.
  - **API Security Layer (`server/src/app.js`)**:
    - Integrated `helmet` with `crossOriginResourcePolicy: { policy: 'cross-origin' }`.
    - Disabled Express fingerprinting header (`X-Powered-By`).
    - Added rate limiting for `/api/auth/register` and `/api/auth/login` (30 req / 15 min per IP) with test-mode bypass (`server/src/middleware/rateLimiter.js`).
    - Tightened JSON and URL-encoded request limits to 2MB to protect against memory DoS.
    - Restricted CORS strictly to `CLIENT_URL` with credentials support.
  - **Centralized Error & 404 Management (`server/src/middleware/errorHandler.js`)**:
    - Formats Mongoose `ValidationError`, `CastError`, duplicate key 11000, and payload size 413 into uniform `{ success: false, message: ... }` responses.
    - Added `notFoundHandler` returning standardized 404 JSON.
    - Production stack trace suppression.
    - Uncaught exception and unhandled rejection process handlers with graceful shutdown (`server.js`).
  - **Git Security**:
    - Added root `.gitignore` protecting secrets, logs, builds, and uploads.
    - Untracked `server/.env` from git index.
    - Added `server/uploads/.gitkeep`.
    - Updated `server/.env.example` with standard defaults and placeholder values.
  - **Comprehensive Test Suite Expansion (`server/tests/phase1SecurityAndEnv.test.js`)**:
    - 22 new unit and pipeline tests covering env validation, secret masking, token expiration, error handler formatting, database connection failure handling, CORS, and Helmet headers.
    - Backend test suite expanded from 39 to 61 passing tests (`node --test tests/services.test.js`).

## [1.3.0] - 2026-10-28

### Added
- **Real Database Authentication & Security (`server/src/controllers/authController.js`)**:
  - Enforced strict server-side validation (RFC email regex, minimum 6-character password, password confirmation match, mandatory terms agreement).
  - Bcryptjs password hashing (cost factor 10) preventing plaintext credential storage.
  - Case-insensitive email normalization with MongoDB unique index (`email_1`) and safe duplicate key (code 11000) handling.
  - Added `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`.
- **5-Step Career Onboarding Wizard (`client/src/pages/OnboardingPage.tsx`)**:
  - Multi-step flow: Step 1 (Account Creation) -> Step 2 (Education) -> Step 3 (Career Goals & Target Role) -> Step 4 (Skills & Experience) -> Step 5 (Review & Finish).
  - Education collection with conditional student vs professional questions, degree, branch, institution, year/semester, and optional grade scale (CGPA / Percentage).
  - Career goals with primary and secondary goals, target role dropdown with custom role support (`isCustomTargetRole`), employment arrangements, timelines, locations, and optional salary preferences.
  - Technical skills library categorized across Languages, Frontend, Backend, Databases, AI, Cloud/DevOps, and CS Fundamentals with proficiency level selectors and custom skill adding.
  - Experience highlights and optional professional links (GitHub, LinkedIn, Portfolio, LeetCode).
  - Review screen with structured cards and direct "Edit" jump links.
  - Draft persistence via `PATCH /api/onboarding` allowing users to save and resume onboarding at any point.
  - Completion verification via `POST /api/onboarding/complete`.
- **Personalized Dashboard & Elimination of Hardcoded Demo User Data (`client/src/pages/DashboardPage.tsx`)**:
  - Welcomes the authenticated user by their actual name (`user.name`).
  - Displays the user's active target role and education summary.
  - Shows an actionable onboarding reminder banner if the user hasn't completed onboarding.
  - Honest readiness scoring adhering to the 5-factor weighted formula (Resume 20%, Skill Match 30%, DSA 20%, Mock Interview 20%, Roadmap 10%) without fake 76/54/72 fallback scores.
  - Dynamic role-tailored recommendations and genuine activity logs.
  - Eliminated hardcoded "Alex Sharma" fallbacks in `Navbar.tsx` and `ProfilePage.tsx`.
- **Dedicated Editable Student Profile (`client/src/pages/ProfilePage.tsx`)**:
  - Live data loading from MongoDB without Alex Sharma dummy defaults.
  - Supports updating education, target role, goals, skills, and links with real-time profile completion tracking.
- **Multi-User Isolation & Testing**:
  - Added 13 new backend unit tests (`server/tests/authAndOnboarding.test.js`, `server/tests/userIsolation.test.js`), bringing total passing unit tests to 39/39.
  - Clean TypeScript compilation with 0 errors (`npx tsc --noEmit`).

---

## [1.2.0] - 2026-10-27

### Added
- **Production-Grade PDF Resume Analyzer Module**:
  - Implemented `resumeParserService.js` with `%PDF-` signature verification, `pdf-parse` v2 text extraction, scanned PDF detection (< 80 characters / < 20 words -> `INSUFFICIENT_TEXT`), structured entity parsing (contact details, professional links, education, projects, skills, metrics).
  - Implemented `atsScoringService.js` with deterministic 7-category scoring rubric (100-point total), evidence extraction, actionable recommendations, benchmark gap detection, formatting checks, recommended ATS keywords, and bullet-point rewrites with recruiter rationales.
  - Implemented optional job description matching engine evaluating required vs detected skills and computing a separate `jobMatchScore`.
  - Implemented `resumeReportService.js` generating downloadable executive audit reports with official ATS disclaimers.
  - Added secure `uploadMiddleware.js` utilizing `memoryStorage()`, 5MB file size limit, and strict MIME / magic-byte verification.
  - Added endpoints in `resumeRoutes.js` and `resumeController.js`: `POST /api/resume/analyze`, `GET /api/resume`, `GET /api/resume/history`, `GET /api/resume/analysis/:id`, `POST /api/resume/analysis/:id/reanalyze`, `DELETE /api/resume/analysis/:id`, and `GET /api/resume/analysis/:id/report`.
  - Upgraded React `ResumePage.tsx` with drag-and-drop file upload, file size preview, role selector, collapsible job description matching, 7-category rubric accordion, strengths/gaps badges, keyword tags, bullet improvement cards, history modal, and report download.
  - Replaced hardcoded static 76 score in `llmClient.js` with dynamic evaluation based on actual resume text.
  - Added 14 unit and integration tests (`server/tests/resume.test.js`, `server/tests/resumeIntegration.test.js`) bringing the total passing backend tests to 26/26.
  - Updated Alex Sharma demo resume dataset in `seed.js` with full category scores and parsed metadata.

---

## [1.1.0] - 2026-10-26


### Added
- **Courses & Distraction-Free YouTube Learning Module**:
  - Implemented `Course` model with embedded lesson subdocuments and compound uniqueness index (`userId` + `youtubePlaylistId`).
  - Added `youtubeService.js` supporting YouTube Data API v3, SSRF-safe URL validation, ISO 8601 duration parsing, pagination, batch video duration resolution, and mock fallback generation.
  - Added `courseProgressService.js` for overall student learning analytics, zero-division safeguards, and playlist metadata refresh with lesson history preservation.
  - Added `courseController.js` and `courseRoutes.js` under `/api/courses` with complete authentication and ownership verification.
  - Added "My Learning Hub" dashboard (`CoursesPage.tsx`) with real persisted stats, category filter pills, status tabs, search, and sorting.
  - Added `ImportPlaylistModal.tsx` with input validation, duplicate course detection, and 1-click sample playlist presets.
  - Added `CourseDetailsPage.tsx` with course hero banner, searchable lesson checklist, and manual completion toggles.
  - Added `CourseLearnPage.tsx` distraction-free theater player layout with YouTube IFrame Player API integration, playback resume tracking, lesson drawer, and next/previous controls.
  - Added `Courses` navigation item to `Sidebar.tsx` with Lucide `GraduationCap` icon.
  - Extended centralized TypeScript interfaces in `client/src/types/index.ts`.
  - Added comprehensive backend unit tests (`server/tests/courses.test.js`) bringing test suite to 12 passing tests.
  - Seeded demo YouTube courses for Alex Sharma in `server/src/seed.js`.

---

## [1.0.0] - 2026-08-31

### Added
- **Complete Full-Stack Application Setup**:
  - Express.js backend server with Mongoose models, JWT authentication, and structured error handling.
  - React 18 + Vite + TypeScript frontend client with Tailwind CSS and glassmorphic UI design.
- **Career Readiness Score Engine**:
  - Implemented weighted calculation formula combining Resume ATS score (20%), Skill Match (30%), DSA performance (20%), Mock Interview score (20%), and Roadmap completion (10%).
- **Resume ATS Scanner**:
  - Support for resume PDF text extraction and detailed ATS breakdown report generation.
- **Skill-Gap Analysis Engine**:
  - Proficiency comparison between current student skills and target job specifications (High vs Medium priority gap classification).
- **Dynamic Adaptive Roadmap**:
  - Week-by-week interactive checklist with progress tracking.
- **DSA Feedback Loop**:
  - Algorithmic problem bank and assessment engine. Automated dynamic injection of remedial practice tasks into student roadmap when topic score is below 50%.
- **AI Mock Interview Simulator**:
  - Step-by-step Technical and Behavioral interview simulator with detailed feedback scoring on technical depth and communication.
- **Personalized AI Career Mentor**:
  - Context-aware chat interface integrated with student profile metrics, weak topics, and active tasks.
- **Standalone Mock AI Fallback**:
  - Offline-first AI provider (`llmClient.js`) enabling 100% testable standalone execution without requiring external API keys.
- **Backend Unit Tests & Seeding**:
  - Native Node test runner test suite covering scoring services.
  - Comprehensive seed script with Alex Sharma demo dataset.
- **Comprehensive Documentation**:
  - Architecture docs (`docs/architecture.md`, `docs/ai-architecture.md`, `docs/database.md`, `docs/api.md`).
  - Repository checkpoint docs (`AGENTS.md`, `PROJECT_SPEC.md`, `CURRENT_STATUS.md`, `TASKS.md`, `DECISIONS.md`).
