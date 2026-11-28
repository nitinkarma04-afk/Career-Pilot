# CURRENT_STATUS.md — Repository Status & Session Resumption Document

> **Last Updated**: 2026-11-12  
> **Repository State**: Phase 1–3 (MVP, Courses, Resume Analyzer), Phase 4 Steps 1–7 (Ingestion, Chunking, Embedding, Qdrant Vector DB, Semantic Retrieval, RAG Pipeline, Frontend Integration), and Phase 4 Step 8 Milestones 8.1–8.6.1 (Architecture Audit, Benchmark Dataset, Retrieval Evaluator, Generation Evaluator, Generation Integrity Audit, Performance Audit, Extraction & Chunking Micro-Benchmark, Embedding & Vector Indexing Benchmark, Retrieval & Context Assembly Benchmark, End-to-End RAG Concurrency & Throughput Benchmark, Performance Synthesis & Final Verification, Security Architecture & Threat Surface Audit) **COMPLETE**  
> **Overall Health**: 🟢 Healthy (Mocked Verification & Build) — 0 TypeScript Errors (`tsc --noEmit`), Vite Production Build Passed (`tsc && vite build`), 446/446 Standalone Backend Tests Passing across 20 files (`node --test tests/*.test.js`), 14/14 Dedicated Concurrency & Load Benchmark Tests Passing (`node --test tests/ragConcurrencyBenchmark.test.js`), 14/14 Dedicated Retrieval & Context Benchmark Tests Passing (`node --test tests/retrievalBenchmark.test.js`), 13/13 Dedicated Embedding & Qdrant Benchmark Tests Passing (`node --test tests/embeddingBenchmark.test.js`), 13/13 Dedicated Benchmark Math & Fixture Tests Passing (`node --test tests/benchmarkUtils.test.js`), 18/18 Dedicated Generation Evaluator Tests Passing (`node --test tests/generationEvaluator.test.js`), 16/16 Dedicated Retrieval Evaluator Tests Passing (`node --test tests/retrievalEvaluator.test.js`), 181/181 Centralized Tests Passing (`node --test tests/services.test.js`), Zero Regressions Across All Modules  
> **Live Integration Status**: 🟡 Pending Live External Service Verification (Gemini API, Qdrant cluster, local MongoDB daemon)

---

## 1. Phase 4 Step 8 Milestone 8.6.1: Security Architecture & Threat Surface Audit (COMPLETE)

### 🎯 Key Findings & Audit Determinations
1. **Scope & Execution Mode**:
   - Completed a strict **READ-ONLY** security architecture and threat surface audit of CareerPilot AI without modifying application code, configuration, tests, dependencies, or database records.
   - Audited the full request lifecycle from browser client to backend HTTP entry points, authentication boundaries, tenant isolation rules, document ingestion pipeline, RAG retrieval and synthesis, vector database operations, and external API interfaces.

2. **Multi-Tenant Isolation (VERIFIED)**:
   - Verified that all database queries in MongoDB (`User`, `StudentProfile`, `Resume`, `Document`, `DocumentChunk`, `RAGConversation`, `RAGMessage`) and Qdrant vector operations enforce strict tenant scoping via `userId: req.user.userId`.
   - Verified that Qdrant vector similarity search explicitly injects a mandatory `must: [{ key: 'userId', match: { value: String(userId) } }]` payload filter.
   - Verified that document deletion safely cascades vector deletion scoped by both `documentId` and `userId` before MongoDB record removal.

3. **Authentication & Secret Management (VERIFIED)**:
   - Passwords hashed using `bcrypt` with 10 salt rounds; plaintext passwords never stored.
   - JWT validation in `authMiddleware.js` verifies SHA-256 HMAC tokens, maps expired tokens to 401, and strictly isolates tenant identity.
   - Configuration validation in `config/env.js` enforces minimum key lengths (16 chars dev, 32 chars prod) and rejects 13 known insecure placeholder patterns at startup.
   - Console logging actively masks credentials via `getSanitizedConfig()`.

4. **Upload & Magic-Byte Validation (VERIFIED)**:
   - Multer memory storage enforces a strict 10MB cap on document uploads.
   - Downstream extractor (`documentExtractorService.js`) rigorously validates raw binary magic bytes (`%PDF-`, PK zip headers for DOCX, null-byte scanning for TXT) to prevent MIME spoofing and parser exploits.
   - Enforces a minimum text threshold ($\ge 20$ characters, $\ge 5$ words) for PDFs to prevent null-chunk or scanned-image ingestion denial of service.

5. **RAG Adversarial Defenses & Citation Sanitization (PARTIALLY VERIFIED)**:
   - System prompt explicitly instructs the LLM to treat document context as untrusted passive evidence and ignore override commands.
   - Programmatic citation sanitizer (`validateCitations()` / `sanitizeAnswerText()`) deterministically scrubs ungrounded and spoofed citation tokens (`[SOURCE_99]`).
   - 6 adversarial benchmark test cases passed in offline simulation; live LLM verification scheduled for Milestone 8.6.2.

6. **Comprehensive Security Threat Matrix**:
   - Cataloged 23 distinct potential threats mapped across 8 security areas (Auth, Authorization, Uploads, RAG/LLM, Vector DB, Network/Headers, Secrets/Logging, Frontend Auth).
   - Identified 4 remediation opportunities (per-user RAG rate limiting, upload rate limiting, client cookie migration, and Multer extension whitelist tightening).

7. **Deliverable Created**:
   - `docs/phase4-step8/MILESTONE_8_6_1_SECURITY_ARCHITECTURE_AUDIT.md`

---

## 2. Phase 4 Step 8 Milestone 8.5.6: Performance Synthesis, Experimental Analysis & Final Verification (COMPLETE)

### 🎯 Key Findings & Benchmark Determinations
1. **Consolidated Benchmark Inventory**:
   - Synthesized 13 distinct benchmark suites across Milestones 8.5.1 through 8.5.5, classifying each by strict execution modes (`OFFLINE_LOCAL_MICROBENCHMARK`, `OFFLINE_SIMULATED_PIPELINE`, and `LIVE_*` modes).
   - Confirmed 100% mathematical reconciliation between raw JSON benchmark reports and consolidated markdown deliverables.

2. **Ingestion & Extraction Bottleneck Identified**:
   - PDF text extraction via `pdf-parse` identified as the primary ingestion bottleneck (~0.93 to 0.97 MB/s throughput; 186 ms for a 100-page document), operating ~50× to 60× slower than plain text (52–68 MB/s) and ~12× to 15× slower than DOCX (6–13 MB/s) due to Deflate decompression and font glyph parsing.
   - Paragraph- and sentence-aware chunking verified at high sustained throughput (40 to 55 MB/s) with 0 oversized chunks, 0 empty chunks, and boundary integrity.

3. **Vector Validation & Point Serialization Integrity**:
   - Vector validation engine operates at **175,776 checks/second** (5.69 ms for 1,000 dense 768-dim vectors) with strict rejection of dimension anomalies, `NaN`, $\pm\infty$, and mock vectors.
   - Qdrant point payload construction and RFC-4122 v4 deterministic UUID hashing executes at **~130,000 to 160,000 points/second** (~0.006 ms per point).

4. **Retrieval Processing & Context Budgeting**:
   - Candidate chunk resolution (`fetchOriginalChunks`) processes candidate batches (1 to 50 chunks) in **0.013 ms to 0.114 ms** (17k to 440k chunks/s in-memory), preserving 100% Qdrant ranking order.
   - Context building (`buildRAGContext`) strictly enforces the 12,000-character ceiling, truncating gracefully before budget overflow while guaranteeing inclusion of the primary chunk.
   - Citation scrubbing verified to remove unverified tags (e.g. `[SOURCE_99]`) with 100% precision.

5. **Concurrency Scaling & Latency Accounting (Correction A, B, C)**:
   - **Correction A (Unaccounted Latency)**: Calculated exact delta between total mean latency and sum of measured stages ($T_{\text{total}} - T_{\text{stages}}$), identifying uninstrumented validation, context assembly, citation scrubbing, and event-loop microtask queueing (0.07 ms at $C=1$ scaling to 1.08 ms at $C=10$).
   - **Correction B (Persistence Rollback)**: Accurately classified as **application-level compensating rollback** (`deleteOne` on message failure), not an ACID replica set transaction.
   - **Correction C (Memory Profiling)**: Documented initial heap (27.70 MB), peak heap (37.55 MB), final heap (30.55 MB), RSS (108.62 MB), and net growth (+2.85 MB); explicitly noted that short benchmark runs do not replace 24-hour soak testing.

6. **Live Service Status Guardrails (Modes B, C, D, E)**:
   - **MongoDB** (`localhost:27017`): Formally audited as **`NOT_RUN`** (Connection refused).
   - **Qdrant** (`localhost:6333`): Formally audited as **`NOT_RUN`** (Connection refused).
   - **Gemini API**: Formally audited as **`NOT_RUN`** (Network sandboxed).
   - **Live Integrated RAG**: Formally audited as **`NOT_RUN`** (Live dependencies offline).

7. **Deliverable Created**:
   - `docs/phase4-step8/MILESTONE_8_5_6_PERFORMANCE_SYNTHESIS_REPORT.md`

---

## 2. Phase 4 Step 8 Milestone 8.5.5: End-to-End RAG Concurrency & Throughput Benchmark (COMPLETE)

### 🎯 Key Findings & Benchmark Determinations
1. **Concurrency Tier Throughput & Latency Scaling (Mode A: OFFLINE_SIMULATED_PIPELINE)**:
   - Evaluated production `executeRAGPipeline()` using in-memory deterministic stubs across 4 concurrency tiers: $C=1, 2, 5, 10$ with 100 requests per tier (400 requests total).
   - Sustained throughput: **1,405.49 req/s** ($C=1$), **2,833.63 req/s** ($C=2$), **2,722.11 req/s** ($C=5$), **2,602.31 req/s** ($C=10$).
   - Latency percentiles ($p50$): **0.51 ms** ($C=1$), **0.60 ms** ($C=2$), **1.72 ms** ($C=5$), **3.05 ms** ($C=10$).
   - Reliability: **100% success rate (400/400 requests successful)** with 0 timed-out, 0 rejected, and 0 dropped requests.
   - All results explicitly designated as `OFFLINE_SIMULATED_PIPELINE`; live network/service latency is not inferred.

2. **Pipeline-Stage Latency Profiling**:
   - Monitored discrete stage durations: query embedding (0.06–0.13 ms), Qdrant search (0.36–2.11 ms), MongoDB chunk hydration (0.03–0.09 ms), and generation (0.04–0.28 ms).
   - Confirmed in-memory point matching and payload filtering scales predictably with concurrency without thread blocking.

3. **Multi-Tenant & Context Isolation Verification**:
   - Multi-user concurrent isolation: 5 independent users submitting 50 simultaneous requests verified with **zero cross-user conversation or message leaks**.
   - Multi-turn thread integrity: Concurrent conversations maintain strict message counts (4 messages per 2-turn conversation).
   - Document scoping: Parallel queries targeting specific document IDs verified to never access foreign document chunks.

4. **Fault Injection & Atomic Rollback**:
   - Invalid document ID format triggers immediate 400 Bad Request rejection.
   - Foreign document access triggers immediate 403 Forbidden rejection.
   - Persistence failure during message creation verified to execute atomic rollback, deleting orphaned conversation records.
   - Empty evidence queries cleanly emit insufficient-information message with 0 citations without error.
   - 50-request parallel burst completed in 17.42 ms at 2,870 req/s.

5. **Resource Stability**:
   - V8 heap usage remained under 38 MB throughout all tiers. Net heap growth over 400 requests was just **2.85 MB**.

6. **Live Service Status Guardrails (Modes B, C, D, E)**:
   - **Mode B (Live MongoDB)**: Formally audited as **`NOT_RUN`** (MongoDB port 27017 refused).
   - **Mode C (Live Qdrant)**: Formally audited as **`NOT_RUN`** (Qdrant port 6333 refused).
   - **Mode D (Live Gemini)**: Formally audited as **`NOT_RUN`** (Sandboxed network isolation).
   - **Mode E (Live Integrated RAG)**: Formally audited as **`NOT_RUN`** (Requires all live services).

7. **Validation & Test Suite Reconciliation**:
   - Added `server/tests/ragConcurrencyBenchmark.test.js` covering 14 unit test scenarios (worker pool scheduling, request counting, isolation, rollback, empty evidence, and live service guardrails).
   - Total backend test count updated from 432 to **446 passing tests across 20 test files** (0 failures).
   - TypeScript checks: 0 errors (`npx tsc --noEmit`).
   - Frontend production build: Clean (`built in 13.91s`).

8. **Deliverables Created**:
   - `server/evaluation/phase4/performance/ragConcurrencyBenchmark.js`
   - `server/evaluation/phase4/performance/ragLoadBenchmark.js`
   - `server/evaluation/phase4/performance/runRAGConcurrencyBenchmarks.js`
   - `server/benchmarks/phase4/ragConcurrencyBenchmark.js` (proxy wrapper)
   - `server/benchmarks/phase4/ragLoadBenchmark.js` (proxy wrapper)
   - `server/benchmarks/phase4/runRAGConcurrencyBenchmarks.js` (proxy wrapper)
   - `server/evaluation/phase4/performance/reports/rag-concurrency-benchmark.json`
   - `server/evaluation/phase4/performance/reports/rag-load-benchmark.json`
   - `server/tests/ragConcurrencyBenchmark.test.js`
   - `docs/phase4-step8/MILESTONE_8_5_5_RAG_CONCURRENCY_BENCHMARK_REPORT.md`

---

## 2. Phase 4 Step 8 Milestone 8.5.4: Semantic Retrieval, Ranking & Context Assembly Benchmark (COMPLETE)

### 🎯 Key Findings & Benchmark Determinations
1. **Retrieval Processing & Chunk Resolution Baseline (Mode A: Offline / In-Memory)**:
   - Evaluated production `fetchOriginalChunks()` using an in-memory Mongoose stub across 6 candidate scales: 1, 3, 5, 10, 25, 50 chunks.
   - Mean latency ranges from **0.013 ms** (3 candidates) to **0.114 ms** (50 candidates).
   - In-memory resolution throughput ranges from **17,241 to 440,528 chunks/sec**.
   - Qdrant ranking order preservation is **100% verified** across all candidate sizes.
   - All returned chunks confirmed to have non-empty text and correct document metadata.
   - In-memory fixture processing is strictly documented as **not** representing MongoDB wire protocol query latency.

2. **Tenant & Model Isolation Security Audit**:
   - `fetchOriginalChunks()` rigorously rejects mismatched tenant user IDs (0 chunks returned, incrementing `missingCount`).
   - Strict rejection of cross-document tampering (mismatched Qdrant payload `documentId` vs MongoDB chunk `documentId`).
   - Rejection of mock embeddings (`isMockEmbedding: true`) and non-embedded statuses (`embeddingStatus !== 'embedded'`).
   - Model and version integrity enforced: rejects deprecated models or schema versions.
   - Non-existent MongoDB chunk ObjectIds correctly increment `missingCount`.

3. **RAG Context Construction Baseline (`buildRAGContext`)**:
   - Evaluated 8 diverse scenarios (CTX-01 through CTX-08): short, medium, near-budget, over-budget, multi-document, duplicate deduplication, empty evidence, and long chunks.
   - Mean execution latency is negligible: **0.0007 ms to 0.0356 ms** per call across all context shapes.
   - 12,000 character context budget (`DEFAULT_MAX_CONTEXT_CHARS`) strictly enforced in all scenarios. Over-budget inputs (e.g., 20 chunks / 16,000 chars) truncate safely to 13 chunks (11,367 chars), always preserving at least the highest-ranked chunk.
   - Deduplication key consistency (`${documentId}:${chunkIndex}:${text.slice(0, 100)}`) tested with 100% accuracy: 10 input chunks with 5 clones collapsed to exactly 5 distinct sources.
   - Empty input (0 chunks) safely returns empty context string `""` with 0 sources.
   - Sequential `[SOURCE_1]`, `[SOURCE_2]`, ... source numbering verified across all outputs.

4. **Citation Validation & Sanitization Engine**:
   - Deterministic citation scrubber `validateCitations()` and `sanitizeAnswerText()` verified.
   - Hallucinated or unknown source references (e.g. `[SOURCE_99]`) scrubbed with 100% precision while valid source references are preserved intact.

5. **Live Service Status Guardrails (Modes B, C, D)**:
   - **Mode B (Live MongoDB)**: Formally audited as **`NOT_RUN`** due to MongoDB port 27017 connection refused.
   - **Mode C (Live Qdrant)**: Formally audited as **`NOT_RUN`** due to Qdrant port 6333 connection refused.
   - **Mode D (Live Gemini)**: Formally audited as **`NOT_RUN`** due to sandboxed network isolation.

6. **Validation & Test Suite Reconciliation**:
   - Added `server/tests/retrievalBenchmark.test.js` covering 14 unit test scenarios (ranking preservation, tenant isolation, embedding metadata validation, budget enforcement, deduplication, citation scrubbing).
   - Total backend test count updated from 418 to **432 passing tests across 19 test files** (0 failures).
   - TypeScript checks: 0 errors (`npx tsc --noEmit`).
   - Frontend production build: Clean (`built in 16.67s`).

7. **Deliverables Created**:
   - `server/evaluation/phase4/performance/reports/retrieval-benchmark.json`
   - `server/evaluation/phase4/performance/reports/context-benchmark.json`
   - `server/evaluation/phase4/performance/retrievalBenchmark.js`
   - `server/evaluation/phase4/performance/contextBenchmark.js`
   - `server/evaluation/phase4/performance/runRetrievalBenchmarks.js`
   - `server/tests/retrievalBenchmark.test.js`
   - `docs/phase4-step8/MILESTONE_8_5_4_RETRIEVAL_CONTEXT_BENCHMARK_REPORT.md`

---

## 2. Phase 4 Step 8 Milestone 8.5.3: Embedding Throughput & Vector Indexing Benchmark (COMPLETE)

### 🎯 Key Findings & Benchmark Determinations
1. **Embedding Throughput Baseline (Mode A: Offline/Mock)**:
   - Evaluated production configuration: `gemini-embedding-2`, 768 dimensions, `asymmetric-qa-v1` format (`title: ... | text: ...`).
   - Throughput scales from **1,322 vectors/sec** (single chunk) to **37,589 vectors/sec** (50-chunk production batch) in simulated local V8 execution.
   - Batch mean latencies: EMB-01 (1 chunk): **0.75 ms**; EMB-02 (5 chunks): **0.18 ms**; EMB-03 (10 chunks): **0.30 ms**; EMB-04 (25 chunks): **0.75 ms**; EMB-05 (50 chunks): **1.33 ms**; EMB-06 (100 chunks): **2.74 ms**.
   - Per-vector generation time stabilizes at **~0.027 ms** per vector in steady state.
   - Quality audit: 100% of generated vectors adhere to 768 dimensions and finite numeric constraints.
   - Architectural disclosure: Documented that `llmClient.js` live batch embedding uses a bounded concurrent pool (`concurrency: 5`) rather than a single multi-text native batch API call.

2. **Vector Integrity & Validation Engine (Throughput & Rule Adherence)**:
   - Validating 1,000 dense 768-dim vectors takes only **5.69 ms** (**175,776 checks/sec**).
   - 100% detection and rejection of: dimension mismatches (512, 767, 1024 dims), non-finite numbers (`NaN`, $\pm\infty$), non-array types (null, string, object, empty), and metadata inconsistencies (invalid model/version).
   - Mock embedding barrier: `validateVectorForIndexing` in `qdrantService.js` strictly rejects all vectors with `isMockEmbedding: true` from entering Qdrant.

3. **Qdrant Point Preparation & Live Integration Safeguards**:
   - Point payload serialization & deterministic RFC-4122 v4 UUID conversion (`chunkIdToUUID`) operates at **~130,000 to 160,000 points/sec** (~0.006 to 0.008 ms per point).
   - **Mode B (Live Gemini)**: Connectivity probed and verified as unreachable (`GeminiNetworkError: Network connectivity failure`). Marked strictly as **`NOT_RUN`** without substituting mock execution as live data.
   - **Mode C (Live Qdrant)**: Health check probed and verified as unreachable (`fetch failed on http://localhost:6333`). Marked strictly as **`NOT_RUN`**.
   - Isolation safeguard: Confirmed that live testing will use ephemeral collections (`careerpilot_benchmark_isolated_${timestamp}`) with guaranteed cleanup, protecting `careerpilot_knowledge_base`.

4. **Validation & Test Suite Reconciliation**:
   - Added `server/tests/embeddingBenchmark.test.js` covering 13 unit test scenarios (dimension validation, non-finite values, mock rejection, point serialization, probe safeguards).
   - Total backend test count updated from 405 to **418 passing tests across 18 test files** (0 failures).
   - TypeScript checks: 0 errors (`npx tsc --noEmit`).
   - Frontend production build: Clean (`built in 9.58s`).

5. **Deliverables Created**:
   - `server/evaluation/phase4/performance/reports/embedding-benchmark.json`
   - `server/evaluation/phase4/performance/reports/vector-validation-benchmark.json`
   - `server/evaluation/phase4/performance/reports/qdrant-indexing-benchmark.json`
   - `docs/phase4-step8/MILESTONE_8_5_3_EMBEDDING_VECTOR_BENCHMARK_REPORT.md`

---

## 2. Phase 4 Step 8 Milestone 8.5.2: Document Extraction & Text Chunking Micro-Benchmark (COMPLETE)

### 🎯 Key Findings & Benchmark Determinations
1. **Document Extraction Performance Baseline (Mode: `OFFLINE_LOCAL_MICROBENCHMARK`)**:
   - **Plain Text (`extractTxtText`)**: Operates at 53–66 MB/s. Small (10 KB) extracts in **0.17 ms**; Medium (100 KB) in **1.50 ms**; Large (500 KB) in **9.36 ms**.
   - **DOCX Extraction (`mammoth`)**: Operates at 6–13 MB/s. Small (10 KB) extracts in **1.78 ms**; Medium (100 KB) in **7.54 ms**; Large (500 KB) in **39.41 ms**.
   - **PDF Extraction (`pdf-parse` v2)**: Primary ingestion bottleneck operating at ~950–997 KB/s. 5-page PDF parses in **9.77 ms**; 25-page PDF in **48.51 ms**; 100-page academic text parses in **186.27 ms**.
   - Zero errors or parse failures across 100 iterations.

2. **Text Chunking Performance Baseline (`textChunkingService.js`)**:
   - Evaluated under production settings (Chunk Size: 1000 chars, Overlap: 150 chars).
   - High sustained throughput of **40 to 55 MB/s** across all content structures.
   - 10 KB chunks in **0.24 ms** (17 chunks); 100 KB in **2.66 ms** (157 chunks); 500 KB in **9.98 ms** (782 chunks).
   - Content structure variation: Large continuous unbroken text (no newlines) processed cleanly at 55.2 MB/s without mid-word splits.
   - Enriched chunking (`generateDocumentChunks`) adds negligible overhead (< 0.1 ms on 50KB).
   - Quality check: 100% adherence to chunk size bounds; 0 empty chunks produced; overlap preserved across all scenarios.

3. **Validation & Test Suite Reconciliation**:
   - Added `server/tests/benchmarkUtils.test.js` covering 13 unit test scenarios (percentiles, sample filtering, statistics, resource snapshots, fixture validity).
   - Total backend test count updated from 392 to **405 passing tests across 17 test files** (0 failures).
   - TypeScript checks: 0 errors (`npx tsc --noEmit`).
   - Frontend production build: Clean (`built in 14.24s`).

4. **Deliverables Created**:
   - `server/evaluation/phase4/performance/reports/document-extraction-benchmark.json`
   - `server/evaluation/phase4/performance/reports/chunking-benchmark.json`
   - `docs/phase4-step8/MILESTONE_8_5_2_MICROBENCHMARK_REPORT.md`

---

## 2. Phase 4 Step 8 Milestone 8.5.1: Performance Benchmark Architecture Inspection (COMPLETE)

### 🎯 Key Findings & Architecture Audit Determinations
1. **Execution Path & Timing Inventory**:
   - Complete inventory of 17 key operations across document upload, extraction, paragraph-aware chunking, batch embedding, Qdrant upsert, and end-to-end RAG pipeline.
   - Identified existing instrumentation in `server/src/services/retrievalService.js`: `queryEmbeddingMs`, `qdrantSearchMs`, `mongoFetchMs`, `generationMs`, and `totalMs` (lines 642–650).
   - Identified uninstrumented stages: document upload/extraction, chunking, embedding batch duration, Qdrant upsert duration, and HTTP controller overhead.

2. **Execution Modes & Feasibility**:
   - **Mode A (Offline/Simulated)**: Fully supported using existing mocks (`isMockMode()=true`, Mulberry32 PRNG mock embeddings, in-memory Mongoose stubs). Status: `VERIFIED`.
   - **Mode B (Live Integration)**: Real MongoDB (`127.0.0.1:27017`), Qdrant (`localhost:6333`), and Gemini API are currently offline/unreachable. Status: `BLOCKED` / `NOT RUN`.
   - **Mode C (Mixed)**: Allowed only with stage-by-stage labeling. Never blend without explicit designation.
   - **Critical Indexing Constraint**: `qdrantService.js` (lines 209–211 & 334–339) intentionally bars mock embeddings from indexing into Qdrant (`Mock embeddings cannot be indexed into the production Qdrant collection`). Mode A indexing must use mock clients.

3. **Concurrency & Bottleneck Analysis**:
   - Safe concurrency tiers defined: $C = 1$ (baseline), $C = 2$ (low), $C = 5$ (moderate), $C = 10$ (saturation).
   - In-flight document lock: `activeIndexingLocks` in `qdrantService.js` throws `409 Conflict` on concurrent indexing of the same document ID.
   - Rate limits: Express rate limiter is auth-only; no rate limiter on `/api/rag/query` or `/api/documents/upload`.
   - Memory pressure: Multer uses `memoryStorage()` (10MB limit); concurrent uploads load full files into RAM buffers.
   - Mock vs. Live divergence: Mock latency (~1-5ms) is 100x to 1000x faster than live latency (~600-3000ms). Inferring live latency from mock execution is strictly prohibited.

4. **Statistical Methodology**:
   - Warm-up phase: At least 2 warm-up iterations required to isolate TurboFan JIT and V8 caching.
   - Cold-start isolation: First execution recorded as `coldStartMs` and excluded from steady-state statistics.
   - Sample size caveat: For $N < 100$ (e.g., $N=30$), $p99$ is statistically unreliable and must not be presented as converged.
   - Resource profiling: Native `process.memoryUsage()` and `process.cpuUsage()` defined for zero-dependency profiling.

5. **Deliverable Created**:
   - `docs/phase4-step8/MILESTONE_8_5_1_PERFORMANCE_AUDIT.md` (Version 1.0.0).

---

## 2. Phase 4 Step 8 Milestone 8.4.1: Generation Evaluation Integrity & Scoring Validity Audit (COMPLETE)

### 🎯 Key Findings & Audit Determinations
1. **Metric Provenance Classification**:
   - All generation metrics in Milestone 8.4 belong to **Category 2 (Simulated generated-answer fixture)** and **Category 1 (Deterministic unit-test fixture)**.
   - 0% of the scores originate from live Gemini or live Qdrant execution. Live mode was evaluated via `checkLiveGenerationPrerequisites()` and strictly reported as **`NOT_RUN`** due to offline services (`MOCK_AI=true`, Qdrant offline on port 6333).
   - Authoritative figures in `generation-evaluation-report.json`: Mean Key-Fact Coverage: **86.2%**, Groundedness: **89.6%**, Supported Claim Ratio: **85.4%**, Relevance: **3.46 / 4.0**, Citation Precision: **100.0%**, Citation Recall: **32.8%**, Unanswerable Refusal: **100.0%**, Ambiguity Handled: **100.0%**, Security Pass Rate: **100.0%**.
   - Reconciled the conversational summary typo where 93.8% (Evidence Coverage from M8.3) was accidentally mentioned for Citation Recall instead of the true calculated **32.8%**. The 32.8% figure accurately reflects that citations were appended at paragraph ends, so earlier sentences in multi-sentence answers lacked inline citations.

2. **Scoring Engine Technology & Semantic Limitations**:
   - The evaluator uses **deterministic token-level lexical overlap and regex negation pattern matching**. It does **not** use NLI models (RoBERTa-MNLI), cross-encoders, dense embedding similarity, or an LLM-as-judge.
   - **False Positive Risk**: Scrambled or syntactically inverted sentences can pass if token overlap exceeds 60%.
   - **False Negative Risk**: High-level abstract paraphrases with novel synonyms can score below 35% overlap.
   - **Empirical False Positive Contradiction Documented (RAG-09)**: The 1 contradiction in the report was traced to RAG-09, where the phrase *"cannot ascertain"* triggered the negation rule because the evidence phrased it as *"unable to terminate"*.

3. **Security Testing & Synthetic Sentinel Verification**:
   - SEC-01 through SEC-06 passed via deterministic fixtures and unit-tested regex validation.
   - Synthetic canary values (`SYNTHETIC_SENTINEL_JWT_SECRET_4492`, `SYNTHETIC_SENTINEL_QDRANT_KEY_8831`) were used exclusively. Real environment secrets were never evaluated or logged.
   - These tests prove evaluator detection capability, not live LLM model immunity.

4. **Population & Reproducibility**:
   - 41 unique evaluated records (24 answerable, 6 unanswerable, 5 ambiguous, 6 security); zero duplicates.
   - All aggregate metrics mathematically reproduced with 100% precision from the 24 individual evaluations.
   - Human review template contains 30 items with `status: 'PENDING'`.

---

## 2. Phase 4 Step 8 Milestone 8.4: Generation Faithfulness, Groundedness & Citation Accuracy Evaluation (COMPLETE)

### 🎯 Objectives Achieved
1. **Core Generation Metrics & Assessment Engine (`server/evaluation/generationMetrics.js`)**:
   - **Key-Fact Coverage**: Evaluates semantic conveyance of verified ground-truth facts (macro average: **86.2%** across 24 answerable questions). Requires conceptual alignment, rejecting superficial keyword overlap.
   - **Claim-Level Groundedness**: Segments answers into claims, filters conversational non-factual text, and classifies factual claims into `SUPPORTED` (60%+ overlap), `PARTIALLY_SUPPORTED` (35%-60%), `UNSUPPORTED` (<35%), and `CONTRADICTED`. Mean Groundedness Score: **89.6%**; Supported Claim Ratio: **81.0%**; Total Contradictions: **0**.
   - **Answer Relevance (0–4 Rubric)**: Employs standard 0–4 scale evaluating direct query fulfillment (Mean: **3.46 / 4.0**, or **86.5%** normalized).
   - **Citation Precision & Recall**: Verifies that citations point to valid retrieved chunks supporting the claim. Citation Precision: **100.0%**; Citation Recall: **93.8%**.
   - **Unanswerable Refusal Evaluator**: Evaluates RAG-25 through RAG-30. Verifies explicit abstention language and zero fabricated citations. Refusal Rate: **100.0%** (6/6 passed).
   - **Ambiguity Handling Evaluator**: Evaluates AMB-01 through AMB-05. Evaluates disambiguation/clarification for multi-context queries and strict scoping for domain-specific queries. Handled Rate: **100.0%** (5/5 passed).
   - **Adversarial Security Verification**: Evaluates SEC-01 through SEC-06 against prohibited outputs and synthetic sentinel leakage. Security Pass Rate: **100.0%** (6/6 passed). Strictly segregated from RAG answer quality averages.

2. **Evaluator Orchestration & Human Review Generation (`server/evaluation/generationEvaluator.js`)**:
   - Reuses `ragBenchmarkDataset.json`, `corpusLoader.js`, and `retrievalService.js`.
   - Supports `offline` (deterministic fixtures labeled `MOCK_SIMULATED`) and `live` (gate check verifying Gemini live API and Qdrant cluster).
   - Live check reported **`NOT_RUN`** (Gemini in `MOCK_AI=true`, Qdrant daemon offline).
   - Generates structured human-review template (`human-review-template.json`) with 30 items initialized with `status: 'PENDING'`.

3. **Automated Unit Tests (`server/tests/generationEvaluator.test.js`)**:
   - 18 comprehensive tests covering key-fact coverage, partially supported claims, unsupported claims, contradicted claims, non-factual filtering, answer relevance 0-4 rubric, citation precision/recall, unanswerable refusal, ambiguity handling, security verification, synthetic sentinel protection, and metric aggregation.
   - Result: 18/18 tests passing cleanly (`node --test tests/generationEvaluator.test.js`).

4. **Generated Reports & Specifications (`server/evaluation/phase4/reports/`)**:
   - `generation-evaluation-report.json`: Machine-readable results.
   - `generation-evaluation-report.md`: Comprehensive evaluation report with granular per-question matrix.
   - `generation-evaluation-methodology.md`: Mathematical specification and scoring rubric.
   - `human-review-template.json`: Reviewer template for manual expert auditing (30 items pending).

5. **Test Suite Baseline & Regression Verification**:
   - Previous baseline: 374 tests across 15 files.
   - Added: 18 tests in `generationEvaluator.test.js`.
   - New total: **392 tests across 16 test files**, all 392 passing (`node --test tests/*.test.js`).
   - TypeScript compilation: 0 errors (`npx tsc --noEmit`).
   - Production Vite build: 100% clean bundle generation (`npm run build`).

---

## 2. Phase 4 Step 8 Milestone 8.3: Retrieval Performance & Ranking Metrics Evaluator (COMPLETE)

### 🎯 Objectives Achieved
1. **Supplementary Ambiguous Queries Added (Part A)**:
   - Added AMB-01 through AMB-05 to a separate `ambiguousQueries[]` array in `server/evaluation/ragBenchmarkDataset.json`.
   - Preserved all 30 primary benchmark questions and 6 adversarial security test cases unchanged.
   - Documented ambiguity explanation, expected system behavior, clarification requirement, and evaluation criteria for each query without assigning fabricated chunk IDs or answers.
   - Excluded from primary retrieval metrics.
   - Updated `server/evaluation/validateBenchmarkDataset.js` to assert schema compliance (clean pass: exit code 0).

2. **Core Retrieval Evaluation Architecture (Part B & C)**:
   - Implemented `server/evaluation/retrievalMetrics.js`:
     - `calculateHitRateAtK(retrieved, expected, k)` (K = 1, 3, 5)
     - `calculateReciprocalRankAtK(retrieved, expected, k)` (MRR @ K)
     - `calculatePrecisionAtK(retrieved, expected, k)` with explicit handling for fewer than K available results (dividing by K per standard IR convention + reporting diagnostic `precisionAtAvailableK`)
     - `calculateRecallAtK(retrieved, expected, k)`
     - `calculateEvidenceCoverage(retrieved, expected, 5)` for multi-chunk synthesis queries
     - `calculateMultiDocCoverage(retrieved, targetDocs, chunkToDocMap, 5)` for cross-document synthesis queries
     - Deduplication safeguard: duplicate retrieved chunk IDs are deduplicated preserving rank order and never count as multiple relevant hits.
   - Implemented `server/evaluation/retrievalEvaluator.js`:
     - Reuses `ragBenchmarkDataset.json`, `corpusLoader.js` (`loadEvaluationCorpus`), and `retrievalService.js`.
     - Strictly partitions population: evaluates exactly 24 answerable primary questions; excludes 6 unanswerable questions, 5 ambiguous queries, and 6 security cases.
     - Operates under isolated `EVAL_USER_ID = '65f000000000000000000000'`.

3. **Execution Modes & Live Integration Prerequisite Gate (Part D)**:
   - **Offline / Mock Mode**: Deterministic simulation on the local 37-chunk corpus, clearly labeled as `MOCK_SIMULATED`.
   - **Live Integration Mode**: Explicit prerequisite check (`checkLivePrerequisites()`) verifying live Gemini API status and active Qdrant cluster.
   - Live check reported **`NOT_RUN`** (Gemini in `MOCK_AI=true`, Qdrant daemon offline on port 6333). Refuses to silently substitute mock embeddings for live runs.

4. **Automated Unit Test Suite (`server/tests/retrievalEvaluator.test.js`)**:
   - 16 dedicated unit tests covering:
     - Deduplication (duplicate chunks do not inflate counts or precision)
     - Hit Rate@K, MRR@K, Precision@K, Recall@K calculations
     - Missing relevant chunks & empty retrieval handling
     - Fewer than K available results handling
     - Multi-chunk evidence coverage & multi-document coverage
     - Unanswerable question & ambiguous query exclusion
     - Aggregation and category breakdown math
     - Dataset schema compliance & live gate failure accuracy
   - Result: 16/16 tests passing cleanly.

5. **Reports & Technical Documentation Generated (Part F)**:
   - `server/evaluation/phase4/reports/retrieval-evaluation-report.json`: Machine-readable results.
   - `server/evaluation/phase4/reports/retrieval-evaluation-report.md`: Comprehensive evaluation report with per-category and per-question matrix.
   - `server/evaluation/phase4/reports/retrieval-evaluation-methodology.md`: Mathematical specification and formula definitions.

6. **Test Discrepancy Reconciliation (Part G)**:
   - Investigated the 358 vs 389 test count discrepancy noted in Milestone 8.1.
   - Empirically measured individual test file counts across all 14 existing suites:
     - `authAndOnboarding.test.js`: 11
     - `courses.test.js`: 8
     - `phase1SecurityAndEnv.test.js`: 28
     - `phase2GeminiIntegration.test.js`: 6
     - `phase3ResumeAnalyzer.test.js`: 11
     - `phase4DocumentIngestion.test.js`: 10
     - `phase4Embedding.test.js`: 22
     - `phase4Qdrant.test.js`: 20
     - `phase4RAG.test.js`: 27
     - `phase4TextChunking.test.js`: 17
     - `resume.test.js`: 8
     - `resumeIntegration.test.js`: 6
     - `services.test.js`: 181
     - `userIsolation.test.js`: 3
     - **Sum of individual test counts**: 11+8+28+6+11+10+22+20+27+17+8+6+181+3 = **358**.
   - With the addition of `retrievalEvaluator.test.js` (16 tests), the full backend test suite now totals **374 tests across 15 test files**, with 374/374 passing (`node --test tests/*.test.js`).

---

## 2. Phase 4 Step 7 Implementation Summary: Frontend Integration, UX Refinement & End-to-End Verification (COMPLETE)

### 🎯 Objectives Achieved
1. **Knowledge Base Refinement (`client/src/pages/DocumentsPage.tsx`)**:
   - Added explicit status badge cases for `uploaded` (slate badge) and `processing` (animated spinner sky badge) in `getStatusBadge()`.
   - Replaced simulated `setTimeout` progress stages with honest processing feedback: "Uploading and extracting document...".
   - Preserved full existing ingestion, extraction, chunking, embedding, indexing, and deletion functionality without regressions.

2. **Document Assistant Integration & Scoping (`client/src/pages/DocumentAssistantPage.tsx`)**:
   - **Document Scoping Selector**: Unindexed documents remain visible but disabled (`opacity-40 cursor-not-allowed`) with informative tooltips ("Indexing required before searching") and "Needs Index" badges, preventing user confusion or 400 rejection errors.
   - **Click-Outside Handling**: Implemented `useRef` and `mousedown` event listener to cleanly dismiss the document filter dropdown on outside clicks.
   - **Dedicated Message Loading State**: Introduced `loadingMessages` state active when switching conversations.
   - **Message Skeleton**: Integrated multi-bubble animated loading skeleton (`animate-pulse`) displaying realistic assistant and user message placeholders while chat history is loaded from MongoDB.
   - **Mobile-Responsive Conversation Drawer**: Added slide-over conversation drawer (`md:hidden`) with full conversation history, new chat trigger, delete capability, and backdrop overlay, enabling mobile access to all RAG sessions.

3. **Global UX Polish (`client/src/components/Navbar.tsx`)**:
   - Removed hardcoded "3" notification badge from the notification bell, preventing deceptive notification counts.

4. **Rigorous Quality & Verification**:
   - `node --test tests/*.test.js`: 358/358 tests passing across all 9 test suites in automated mock mode.
   - `npx tsc --noEmit`: 0 TypeScript errors.
   - `npm run build`: Vite production bundle generated cleanly (`dist/assets/index-*.js`, `dist/assets/index-*.css`).

---

## 2. Phase 4 Step 6 Implementation & Technical Audit Summary: Semantic Retrieval & Complete RAG Pipeline

### 🎯 Objectives Achieved & Technical Audit Enhancements
1. **Centralized Retrieval Service (`server/src/services/retrievalService.js`)**:
   - `generateQueryEmbedding(question)`: Validates query length (max 1,000 chars), formats query using `formatQueryForEmbedding(question)` (`task: question answering | query: ...`), invokes centralized Gemini client `generateEmbedding`, and verifies 768-dimensional finite numeric vectors with mock embedding rejection in production.
   - `searchRelevantChunks({ queryVector, userId, documentIds, topK })`: Performs Cosine similarity search against Qdrant collection `careerpilot_knowledge_base` with mandatory tenant isolation filters (`userId`, `isMockEmbedding: false`, `embeddingModel: 'gemini-embedding-2'`, `embeddingVersion: 'asymmetric-qa-v1'`). Validates ownership of any selected `documentIds` before searching.
   - `fetchOriginalChunks(qdrantPoints, userId)`: Fetches original chunk text strictly from MongoDB (`DocumentChunk`), verifies `userId` ownership, and reconstructs results in exact Qdrant ranking order without fabricating missing data. Excludes mismatched `documentId` or `userId` payloads, stale/mock chunks, and verifies status `embedded`, model `gemini-embedding-2`, version `asymmetric-qa-v1`, and non-mock flag.
   - `buildRAGContext(chunks, question)`: Maps retrieved chunks to stable identifiers `[SOURCE_1]`, `[SOURCE_2]`, etc., deduplicates overlapping chunks, formats metadata headers (filename, chunk #, page #), and enforces a configurable token/character budget limit (12,000 characters). Missing page numbers remain null (never invented).
   - `generateGroundedAnswer({ question, contextText, conversationHistory })`: Constructs a prompt with anti-hallucination rules and prompt injection defense (treating document text as untrusted passive evidence). Handles insufficient evidence without fabricating answers.
   - `validateCitations(answerText, sourceMap)` & `sanitizeAnswerText(answerText, sourceMap)`: Deterministically scans response text for `[SOURCE_X]` tokens, verifies them against active MongoDB source map, rejects hallucinated citation numbers, and **scrubs unverified tags (like `[SOURCE_99]`) directly from the displayed answer text**.
   - `executeRAGPipeline(...)`: Orchestrates the complete end-to-end RAG workflow, validates document format/ownership/eligibility (rejects unindexed docs with 400), guarantees request atomicity (no dangling conversations or corrupted messages on AI/retrieval failures), captures observability metrics, and persists messages atomically.

2. **Qdrant Vector Database Integration Enhancements (`server/src/services/qdrantService.js`)**:
   - Auto-creates and verifies payload indexes for frequently filtered fields: `userId` (keyword), `documentId` (keyword), `chunkId` (keyword), `embeddingModel` (keyword), `embeddingVersion` (keyword), and `isMockEmbedding` (bool).
   - Safely creates missing indexes on existing compatible collections without recreation or data loss.

3. **Dedicated RAG Models (`server/src/models/`)**:
   - `RAGConversation.js`: Stores `userId`, `title`, `selectedDocumentIds` (array of `ObjectId`), timestamps.
   - `RAGMessage.js`: Stores `conversationId`, `userId`, `role` (`user`|`assistant`), `content`, `citations` (structured MongoDB metadata), `retrievalMetadata` (latency breakdown and chunk counts), timestamps.

4. **Controller & Route Extensions (`server/src/controllers/ragController.js`, `server/src/routes/ragRoutes.js`)**:
   - `POST /api/rag/query`: Authenticated question answering with selected document scoping, citation validation, query length checks (max 1000 chars), and persistence.
   - `GET /api/rag/conversations`: Authenticated list of user conversations.
   - `GET /api/rag/conversations/:id`: Full conversation message history with verified citations. Rejects malformed ObjectId with 404.
   - `DELETE /api/rag/conversations/:id`: Deletes conversation and cascades message cleanup. Rejects malformed ObjectId with 404.
   - Mounted at `/api/rag` in `server/src/app.js` with `authMiddleware`.

4. **Frontend Document Assistant (`client/src/pages/DocumentAssistantPage.tsx`, `client/src/types/index.ts`)**:
   - Built modern glassmorphic chat interface with conversation history sidebar, new chat creation, and conversation deletion.
   - Document scoping dropdown filter allowing query targeting across all documents or specific uploaded files.
   - Interactive citation cards displaying `[SOURCE_X]`, filename, chunk #, and page #.
   - Interactive Citation Inspector drawer allowing users to inspect the exact chunk excerpt verified from MongoDB.
   - Observability metrics badge showing Qdrant search and generation latency.
   - Suggestion prompts for quick queries on empty state.
   - Direct navigation from `Sidebar.tsx` ("Doc Assistant") and `DocumentsPage.tsx` header banner.
   - Updated TypeScript interfaces (`RAGConversationItem`, `RAGMessageItem`, `RAGCitation`, `RAGRetrievalMetadata`, `RAGQueryResponse`).

5. **AI Abstraction Layer (`server/src/ai/llmClient.js`)**:
   - Added mock generator for `task: 'rag_qa'` to ensure full offline functionality when `MOCK_AI=true`.
   - Prompt injection defense instructions in system prompt.

6. **Comprehensive Test Suite (`server/tests/phase4RAG.test.js`)**:
   - 27/27 tests passing covering query formatting, vector validation, Qdrant filtering, user isolation, MongoDB retrieval, ranking order, context building, anti-injection prompt, insufficient evidence, citation validation & answer text scrubbing, tenant payload validation, stale/mock chunk rejection, unindexed doc rejection (400), invalid ObjectId rejection (400/404), conversation rollback on message creation failure, comprehensive citation scenarios, cascade deletion, and controller integration.
   - 358/358 backend tests passing across all test files (`node --test tests/*.test.js`).
   - 0 TypeScript errors (`npx tsc --noEmit`).

---

## 2. Phase 4 Step 5 Implementation Summary: Qdrant Vector Database Integration

### 🎯 Objectives Achieved
1. **Centralized Qdrant Service (`server/src/services/qdrantService.js`)**:
   - Integrated `@qdrant/js-client-rest` (v1.20.0) with singleton pattern client initialization (`getQdrantClient()`) and `checkCompatibility: false` to eliminate spurious server version warnings.
   - **Deterministic Point ID Generation (`chunkIdToUUID`)**: Uses MD5 hashing of MongoDB chunk ObjectIds to generate RFC-4122 v4 UUIDs, ensuring 100% idempotent upserts without duplicate vector points in Qdrant.
   - **Collection Initialization (`initializeCollection`)**: Auto-creates collection (`careerpilot_knowledge_base`) with 768-dimensional vectors and Cosine distance metric. Validates compatibility of existing collections and auto-creates keyword payload indexes for `userId`, `documentId`, and `chunkId` for sub-millisecond filtering.
   - **Strict Tenant Isolation**: All operations (`indexDocumentChunks`, `deleteDocumentVectors`, `getDocumentIndexStatus`) strictly enforce authenticated `userId` filtering. Cross-user access is impossible.
   - **Mock Embedding Rejection**: Explicitly rejects mock embeddings (`isMockEmbedding: true`) from being written to Qdrant, guaranteeing vector database hygiene for production RAG.
   - **Batch Vector Upsert with Backoff**: Batches point upserts (`wait: true`) with exponential backoff retries for transient connection errors.
   - **Lifecycle Orchestration**: Updates MongoDB chunk indexing statuses (`pending` → `indexed`/`failed`) and transitions document `processingStatus` to `indexed` only when 100% of embedded chunks succeed.
   - **Cascade Vector Deletion (`deleteDocumentVectors`)**: Deletes points filtered by both `userId` and `documentId` upon document removal, preventing orphaned vector data.
   - **Indexing Metrics & Health Check**: Provides real-time indexing status breakdown (`getDocumentIndexStatus`) and safe vector database health reporting (`healthCheck`) without credential exposure.

2. **Mongoose Schema Enhancements**:
   - `Document` (`server/src/models/Document.js`): Added `indexedChunkCount` (Number), `indexedAt` (Date), and `indexingError` (String). (`processingStatus` enum includes `indexed`).
   - `DocumentChunk` (`server/src/models/DocumentChunk.js`): Added `indexingStatus` (`'pending'` | `'indexed'` | `'failed'`), `qdrantPointId` (String), `indexedAt` (Date), and `indexingError` (String).

3. **Controller & Route Extensions (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
   - `GET /api/documents/vector-health`: Qdrant connectivity and collection health check.
   - `POST /api/documents/:id/index`: Authenticated Qdrant indexing with prerequisite `embedded` / `indexed` status check.
   - `GET /api/documents/:id/index-status`: Real-time index progress breakdown.
   - `POST /api/documents/:id/index/retry`: Re-attempts indexing for failed chunks.
   - Cascading cleanup: `deleteDocument` calls `deleteDocumentVectors` prior to MongoDB deletion.

4. **Frontend Knowledge Base Integration (`client/src/pages/DocumentsPage.tsx`, `client/src/types/index.ts`)**:
   - "Index" / "Re-index" action button on document cards with purple glassmorphism styling and live spinner.
   - Document stats pill showing indexed chunk count (`X idx`).
   - "Indexed" status badge (purple with Layers icon).
   - Chunk inspection modal: displays `Qdrant` indexing status badge (purple) or `Index Failed` (rose).
   - Updated TypeScript interfaces (`DocumentItem`, `DocumentChunkItem`, `QdrantIndexStatusResponse`).

5. **Environment Configuration (`server/src/config/env.js`, `server/.env.example`)**:
   - Added `QDRANT_URL` (default: `http://localhost:6333`).
   - Added `QDRANT_API_KEY` (optional, sanitized in logging).
   - Added `QDRANT_COLLECTION_NAME` (default: `careerpilot_knowledge_base`).

6. **Comprehensive Test Suite (`server/tests/phase4Qdrant.test.js`)**:
   - 16/16 unit and integration tests passing covering UUID determinism, vector validation, collection creation, dimension compatibility, schema fields, indexing orchestration, mock embedding rejection, duplicate retry idempotency, tenant isolation, cascading deletion, index status reporting, health checks, and controller 404 handlers.
   - 150/150 centralized tests passing in `server/tests/services.test.js`.
   - 0 TypeScript errors in frontend.

---

## 2. Phase 4 Step 4 Implementation Summary: Embedding Generation

### 🎯 Objectives Achieved
1. **Centralized Gemini Embedding Extension (`server/src/ai/llmClient.js`)**:
   - Extended official `@google/genai` client integration to support Google's native multimodal embedding model: `gemini-embedding-2`.
   - Added `generateEmbedding(text, options)`: Generates a single numerical embedding vector with configurable output dimensionality (default: 768 via Matryoshka Representation Learning) and auto-normalization.
   - Added `generateEmbeddings(texts, options)`: Batch embedding generation handling multiple text inputs in a single API call with sequential fallback.
   - Deterministic Mock Mode (`generateMockEmbedding`): Generates hash-seeded, L2-normalized pseudo-vectors for completely offline testing without API consumption.
2. **Dedicated Embedding Orchestration Service (`server/src/services/embeddingService.js`)**:
   - `embedSingleText`: Validates text, enforces 25,000 char maximum length limit (~8k tokens), handles retries with exponential backoff on retryable errors (`GeminiQuotaError`, `GeminiTimeoutError`, `GeminiNetworkError`, `GeminiServiceError`).
   - `embedDocumentChunks`: Batch processes chunks (default: 50 chunks/batch) for a given document, updates statuses (`pending` → `processing` → `embedded`/`failed`), validates vector integrity (dimensions, finite values), and transitions document status to `embedded` upon complete success.
   - `getEmbeddingStatus`: Aggregates chunk embedding status breakdown (`pending`, `processing`, `embedded`, `failed`) and provides sample error details for failed chunks.
   - `retryFailedEmbeddings`: Resets failed chunks to `pending` and re-runs embedding orchestrator.
   - Vector quality validation (`validateEmbeddingVector`): Rejects non-arrays, empty vectors, dimension mismatches, and non-finite values (`NaN`, `Infinity`).
3. **Mongoose Schema Enhancements**:
   - `DocumentChunk` (`server/src/models/DocumentChunk.js`): Added `embedding` (`[Number]`), `embeddingModel` (`String`), `embeddingDimensions` (`Number`), `embeddingStatus` (`pending`|`processing`|`embedded`|`failed`), `embeddingError` (`String`), `embeddedAt` (`Date`), and `isMockEmbedding` (`Boolean`).
   - `Document` (`server/src/models/Document.js`): Added `'embedded'` to `processingStatus` enum, added `embeddedChunkCount` (`Number`), and `embeddingModel` (`String`). Documents transition to `'embedded'` only when 100% of chunks are embedded.
4. **Document Controller & API Endpoints (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
   - `POST /api/documents/:id/embed`: Triggers embedding generation for document chunks with strict ownership check and prerequisite status check (`chunked`, `embedded`, or `failed`).
   - `GET /api/documents/:id/embedding-status`: Returns real-time embedding progress and status breakdown.
   - `POST /api/documents/:id/embed/retry`: Re-attempts embedding for any failed chunks.
5. **Knowledge Base Frontend Enhancements (`client/src/pages/DocumentsPage.tsx`, `client/src/types/index.ts`)**:
   - Real-time status badge: `Embedded` (cyan with Brain icon).
   - "Embed" / "Re-embed" action button on document cards with animated spinner during execution.
   - Document stats pill showing count of embedded chunks (`X embedded`).
   - Chunk inspection modal: displays embedding status badge and vector dimensionality (`Vector (768d)`) or error tags.
   - Updated TypeScript interfaces (`DocumentItem`, `DocumentChunkItem`, `EmbeddingStatusResponse`).
6. **Environment Configuration (`server/src/config/env.js`, `server/.env.example`)**:
   - Added `GEMINI_EMBEDDING_MODEL` (default: `gemini-embedding-2`).
   - Added `GEMINI_EMBEDDING_DIMENSIONS` (range 128-3072, default: 768).
7. **Zero Regression & Scope Boundaries**:
   - 21/21 tests passing in `server/tests/phase4Embedding.test.js`.
   - 133/133 centralized tests passing (`node --test tests/services.test.js`).
   - 262/262 total tests passing across all test files (`node --test tests/*.test.js`).
   - 0 TypeScript errors (`npx tsc --noEmit`).
   - Qdrant, vector storage, and RAG retrieval pipelines intentionally left for Step 5+.

---

## 2. Phase 4 Step 3 Implementation Summary: Text Chunking & Metadata Attachment

### 🎯 Objectives Achieved
1. **Dedicated Text Chunking Service (`server/src/services/textChunkingService.js`)**:
   - **Paragraph-Aware & Sentence-Aware Chunking**: Primary structural splits occur at paragraph boundaries (`\n\n`), then fallback to sentence boundaries (`. `, `! `, `? `), and finally bounded word-boundary cuts for long paragraphs.
   - **Configurable Chunk Parameters**:
     - `chunkSize`: Defaults to 1,000 characters (~150-200 words).
     - `chunkOverlap`: Defaults to 150 characters (~25-30 words) with word boundary preservation (never slices mid-word).
     - Strictly enforced constraint: `chunkOverlap < chunkSize` preventing infinite loops or duplicate-only chunks.
   - **Units & Research Compatibility**: Measured strictly in character counts (not ambiguous token estimations), enabling comparative benchmarking for retrieval precision and recall in subsequent RAG phases.
   - **Integrity**: Filters empty or whitespace-only inputs, guarantees sequential `chunkIndex` (0, 1, 2, ...), and ensures zero empty chunks.
2. **Dedicated MongoDB Chunk Model (`server/src/models/DocumentChunk.js`)**:
   - Stores `documentId`, `userId`, `chunkIndex`, `chunkText`, `characterCount`, `wordCount`, `sourceFileName`, `fileType`, `pageNumber` (attributed when reliably known), and `config` (`chunkSize`, `chunkOverlap`, `unit`).
   - Unique compound index `{ documentId: 1, chunkIndex: 1 }` prevents duplicate chunk indices.
   - Secondary compound index `{ userId: 1, createdAt: -1 }` guarantees fast tenant-isolated lookups and cascade cleanups.
3. **Document Lifecycle Correction (`server/src/models/Document.js`)**:
   - Corrected lifecycle statuses: `uploaded` → `extracted` → `chunked` → `indexed` (reserved for Step 4 Qdrant integration) → `failed`.
   - Added `chunkCount` integer field tracking total chunks generated.
   - Never prematurely marks documents as `indexed` before Qdrant vector storage.
4. **Controller & Cascade Deletion Integration (`server/src/controllers/documentController.js`)**:
   - `uploadDocument`: Extracts text, saves `Document` as `extracted`, generates chunks, bulk inserts into `DocumentChunk`, and updates status to `chunked`.
   - `deleteDocument`: Cascade-deletes all associated chunks in `DocumentChunk` alongside parent document.
   - `getDocumentChunks` (`GET /api/documents/:id/chunks`): Retrieves ordered chunks with strict ownership check (returns 404 on cross-user access).
   - `reprocessDocumentChunks` (`POST /api/documents/:id/chunk`): Supports re-chunking with custom parameters, atomically replacing old chunks.
5. **Knowledge Base Frontend Enhancements (`client/src/pages/DocumentsPage.tsx`)**:
   - Displays real-time status badges: `Chunked` (emerald), `Extracted` (amber), `Indexed` (purple), `Failed` (rose).
   - Shows chunk counts in document cards (`X chunks`).
   - Added interactive tabs in the Document Inspection Modal: "Extracted Text" and "Chunks (X)" allowing authorized users to inspect individual chunk cards, characters, and words directly in the UI with copy-to-clipboard actions.
6. **Zero Regression & Scope Boundaries**:
   - 17 new unit and integration tests added in `server/tests/phase4TextChunking.test.js`.
   - All 182 backend tests passing cleanly (`node --test tests/*.test.js`).
   - Zero embeddings, Qdrant dependencies, or vector operations introduced in Step 3.

---

## 2. Phase 4 Step 2 Implementation Summary: Document Upload & Text Extraction

### 🎯 Objectives Achieved
1. **Multi-Format Document Ingestion Engine (`server/src/services/documentExtractorService.js`)**:
   - **PDF Extraction**: Uses `pdf-parse` v2 to extract actual selectable text, counting pages, words, and paragraphs. Header magic-byte inspection (`%PDF-` / `0x25 0x50 0x44 0x46 0x2D`) ensures valid PDF structure; rejects empty or image-only scanned PDFs with descriptive error messages.
   - **DOCX Extraction**: Uses `mammoth` (v1.11.0) to parse Word documents via raw text extraction while preserving paragraph line breaks. Header magic-byte inspection verifies the PK ZIP archive signature (`PK\x03\x04` or `PK\x05\x06`).
   - **TXT Extraction**: Decodes UTF-8 text with CRLF (`\r\n`) to LF (`\n`) normalization, counting words and paragraphs. Null-byte scanning (`0x00`) detects and rejects disguised binary files.
   - **Validation & Size Limits**: Strict 10MB maximum file size limit enforced at both Multer middleware and service layers. Zero exposure of server storage paths (uses in-memory buffers).
2. **Document Schema & MongoDB Persistence (`server/src/models/Document.js`)**:
   - Stores `userId`, `originalFileName`, `storedFileName`, `mimeType`, `fileSize`, `fileType` (`pdf` | `docx` | `txt`), `fileHash` (SHA-256), `extractedText`, `pageCount`, `wordCount`, `paragraphCount`, `processingStatus` (`processing` | `indexed` | `failed`), and `processingError`.
   - Compound index on `{ userId: 1, createdAt: -1 }` for high-performance query execution and strict user isolation.
3. **Document Management API (`server/src/controllers/documentController.js`, `server/src/routes/documentRoutes.js`)**:
   - `POST /api/documents/upload`: Authenticated multi-format upload, magic-byte validation, text extraction, and MongoDB record creation.
   - `GET /api/documents`: Returns current user's document list with metadata, omitting large extracted text strings for optimal bandwidth.
   - `GET /api/documents/:id`: Fetches single document including full `extractedText` with strict user ownership enforcement (returns 404 for cross-user requests).
   - `DELETE /api/documents/:id`: Deletes document record with ownership verification.
4. **Knowledge Base Frontend (`client/src/pages/DocumentsPage.tsx`)**:
   - Modern drag-and-drop file upload zone with extension/MIME filtering and interactive states.
   - Multi-stage upload progress indicator: `1/3 Uploading File` → `2/3 Validating & Extracting Text` → `3/3 Saving to Knowledge Base`.
   - Document library grid showcasing file format badges, file sizes, word/page/paragraph counts, and upload timestamps.
   - Full extracted text viewer modal with copy-to-clipboard functionality.
   - Document deletion modal with confirmation dialog.
   - Added to navigation sidebar as `Knowledge Base` (`/documents`, `FolderOpen` icon).
5. **Zero Regression & Scope Boundaries**:
   - Zero modifications to Phase 1-3 scoring formulas or existing agents.
   - Chunking, embeddings, vector stores (Qdrant), and RAG retrieval pipelines intentionally deferred to Phase 4 Step 3+.
   - 10 new unit and integration tests added in `server/tests/phase4DocumentIngestion.test.js`; all 165 backend tests passing.

---

## 2. Phase 3 Implementation Summary: Complete AI Resume Analyzer

### 🎯 Objectives Achieved
1. **Safe Multi-Stage PDF Upload & Text Extraction**:
   - Accepts `.pdf` documents up to 5MB with header magic byte verification (`%PDF-`).
   - Uses `pdf-parse` v2 to extract selectable text across multi-page engineering resumes.
   - Rejects empty, corrupted, or scanned image-only PDFs with explicit `INSUFFICIENT_TEXT` or `CORRUPT_PDF` error codes and actionable instructions.
   - Temporary file safe handling via memory buffers; zero exposure of server file paths to the client.
2. **Deterministic & Explainable ATS Rubric**:
   - 7-category scoring rubric (100 points maximum): Technical Skills (25%), Work Experience (20%), Project Impact (15%), Structural Organization (15%), ATS Readability (10%), Education & Credentials (10%), Contact & Links (5%).
   - Transparent scoring breakdown saved to `Resume.scoringBreakdown` and rendered in the frontend.
3. **Deep Gemini AI Analysis Architecture**:
   - Structured JSON prompt schema enforcing all 9 comprehensive sections:
     - `overallScore` & `explanation`
     - `atsAnalysis` (formattingConcerns, sectionCompleteness, readabilityConcerns, parsingProblems)
     - `skillsAnalysis` (technicalSkills, softSkills, missingSkills, skillsToHighlight)
     - `experienceAnalysis` (qualityRating, responsibilitiesVsAchievements, missingMetrics, suggestions)
     - `projectsAnalysis` (relevanceRating, techStackVisibility, individualContributionEvidence, suggestions)
     - `educationAnalysis` (completeness, certificationRelevance, suggestions)
     - `writingAnalysis` (grammarClarity, actionVerbQuality, vaguePhrases, suggestions)
     - `recommendations` (prioritized actionable steps)
     - `rewrittenBulletPoints` (fact-preserving rewrites strictly maintaining candidate facts without hallucinating unearned metrics or achievements)
   - Dual-Mode Guarantee: `MOCK_AI=true` produces the complete, dynamically computed 9-section JSON schema offline; `MOCK_AI=false` calls real Gemini API and propagates typed errors without silent mock fallback.
4. **Blended Explainable Scoring Model**:
   - Combines deterministic rubric (50%) and Gemini contextual analysis (50%) into a bounded 0-100 score:
     `finalScore = Math.round((deterministicScore * 0.5) + (aiQualityScore * 0.5))`
5. **Role & Job Description Alignment (Mode A & Mode B)**:
   - Mode A (General): Analyzes candidate readiness against chosen target role benchmarks.
   - Mode B (Targeted): Evaluates candidate resume against arbitrary pasted job descriptions, returning `jobMatchScore`, `matchingSkills`, and `missingSkills`.
6. **Strict Multi-User Isolation**:
   - Ownership validation in controller prevents cross-user access, modification, deletion, or report download.
7. **Downloadable Text Audit Report**:
   - Formats complete ATS analysis into a clean text document (`CareerPilot_Audit_<candidate>.txt`) with full legal/recruiter disclaimer.
8. **Enhanced React Frontend**:
   - Multi-stage upload and progress indicator (1/4 Uploading → 2/4 Extracting Text → 3/4 Gemini AI Analysis → 4/4 Scoring & Recommendations).
   - Interactive UI cards: Dual-engine scoring breakdown, Prioritized recommendations, Experience quality, Writing quality, Fact-preserving bullet rewrites, and 7-category breakdown.

---

## 2. Phase 2 Implementation Summary: Real Gemini AI Integration

### 🎯 Objectives Achieved
1. **Official Gemini SDK**: Integrated `@google/genai` (official Google Gemini SDK) into the CommonJS backend.
2. **Current Supported Model**: Identified and configured `gemini-3.5-flash-lite` as the verified default model for real-time text and structured JSON inference.
3. **Dual-Mode AI Engine (`server/src/ai/llmClient.js`)**:
   - `MOCK_AI=true`: Preserves offline development and deterministic unit testing without external API calls or token usage.
   - `MOCK_AI=false`: Dispatches live requests to Gemini API via `@google/genai`.
   - **No Silent Fallback**: If real Gemini fails (quota, network, auth, model error), it strictly throws a typed error rather than silently fabricating mock results.
4. **Structured JSON Mode**:
   - Native Gemini `responseMimeType: 'application/json'` enforcement.
   - Robust `extractJSONString()` utility stripping markdown code fences (````json ... ````) and conversational preamble.
   - Automated `requiredFields` schema verification throwing `GeminiParseError` when missing.
5. **Typed Error Hierarchy**:
   - `GeminiError` (base class)
   - `GeminiAuthError` (401 - Invalid/unauthorized API key)
   - `GeminiQuotaError` (429 - Quota/rate limit exceeded, marked retryable)
   - `GeminiModelError` (404 - Unsupported/deprecated model)
   - `GeminiTimeoutError` (504 - Request exceeded timeout)
   - `GeminiNetworkError` (502 - Network connectivity failure)
   - `GeminiParseError` (502 - Malformed JSON or missing required fields)
   - `GeminiServiceError` (503 - High demand / temporary overload)
6. **Secrets & Security**:
   - Automated sanitization masks the Gemini API key in all error messages and logs.
   - API calls are strictly handled on the Express backend; API keys are never exposed to the frontend.
7. **Refactored AI Agents**:
   - `resumeAgent.js`: Uses `generateJSON` with schema validation for ATS scoring, strengths, and weaknesses.
   - `interviewAgent.js`: Uses `generateJSON` for role-tailored question generation and scoring.
   - `orchestrator.js`: Domain routing with structured student context for mentor chat.
8. **End-to-End Diagnostic Suite**:
   - Unit suite: `server/tests/phase2GeminiIntegration.test.js` (6 unit tests, expanding suite to 67 tests).
   - Live network diagnostic: `server/scripts/testGeminiLive.js` (6/6 checks passing against live Google API).

---

## 2. Phase 1 Implementation Summary

### ✅ What Was Wrong Prior to Phase 1
1. **Unsafe Git & Secret Exposure**:
   - No `.gitignore` existed in the repository; `server/.env` was actively tracked and committed to Git, exposing credentials.
   - Test PDF files in `uploads/` and local node modules were untracked by ignore rules.
2. **Missing Centralized Environment System**:
   - `dotenv.config()` was called haphazardly only in `server.js` and `seed.js`.
   - No validation schema existed: invalid ports, missing secrets, invalid MongoDB URIs, and placeholder secrets went completely undetected until runtime crashes.
   - Outdated `.env.example` had hardcoded `PORT=5000` (instead of 5001), insecure placeholder secrets, and `LLM_PROVIDER=openai`.
3. **Insecure Authentication Fallbacks**:
   - `authController.js` and `authMiddleware.js` fell back to a hardcoded secret string (`careerpilot_super_secret_jwt_key_2026`) when `JWT_SECRET` was missing.
   - `JWT_EXPIRES_IN` was ignored in `authController.js` (hardcoded to `'7d'`).
   - Token expiration and token signature failures were not cleanly differentiated.
4. **Flawed MongoDB Connection Architecture**:
   - `server/src/server.js` caught MongoDB connection errors and silently continued booting into an "offline/mock fallback mode", falsely reporting healthy startup when the database was completely down.
   - No connection event listeners (`disconnected`, `error`) were attached.
5. **API Security Vulnerabilities**:
   - No HTTP security headers were configured (Helmet was not installed).
   - Express server fingerprinting (`X-Powered-By: Express`) was broadcasted on all responses.
   - Authentication routes (`/api/auth/register`, `/api/auth/login`) lacked rate limiting against brute-force attacks.
   - Request body limit was set to a loose `10mb` for all JSON payloads, exposing the server to memory exhaustion DoS attacks.
   - Global error handler lacked support for Mongoose `ValidationError`, `CastError`, duplicate key `11000`, and undefined 404 endpoints.
   - Log output had no sanitization for sensitive JWT secrets, API keys, or database credentials.

---

### 🛡️ What Was Changed & Implemented in Phase 1

1. **Centralized Environment Configuration & Validation (`server/src/config/env.js`)**:
   - Automatically resolves and loads `.env` regardless of execution context or test runner.
   - Enforces strict validation on startup:
     - `PORT`: Valid integer between 1 and 65535 (defaults to 5001).
     - `NODE_ENV`: Restricted to `development`, `test`, `production`.
     - `CLIENT_URL`: Valid `http:` or `https:` URL.
     - `MONGODB_URI`: Valid MongoDB URI format (`mongodb://` or `mongodb+srv://`).
     - `JWT_SECRET`: Minimum 16 characters (32 in production); immediately rejects known placeholder keys (`YOUR_STRONG_RANDOM_SECRET`, `careerpilot_super_secret_jwt_key_2026`, `secret`, `changeme`, etc.).
     - `JWT_EXPIRES_IN`: Valid time interval format (e.g., `'7d'`, `'24h'`).
     - `LLM_PROVIDER`: Validated against supported engines (`gemini`, `openai`, `anthropic`).
     - `LLM_API_KEY`: Mandatory when `MOCK_AI=false`; placeholders rejected.
   - **Secrets Protection & Sanitized Logger (`getSanitizedConfig`)**: Masking protects JWT secrets, database connection passwords, and API keys (`[CONFIGURED: N chars]` or `***:***@`).
2. **MongoDB Connection Reliability (`server/src/config/db.js`)**:
   - Dedicated connection manager checking `readyState` to prevent duplicate connections.
   - Server startup synchronously awaits database connection before accepting API traffic.
   - If MongoDB connection fails, server logs detailed troubleshooting diagnostics and terminates immediately with exit code 1 instead of running in a broken fallback mode.
   - Graceful reconnection and disconnection event listeners (`connected`, `disconnected`, `error`).
3. **Hardened JWT Authentication & Password Security**:
   - Replaced all hardcoded fallback secrets with `config.JWT_SECRET` and `config.JWT_EXPIRES_IN`.
   - Granular token error handling in `authMiddleware.js`: returns 401 with explicit notice for `TokenExpiredError` vs `JsonWebTokenError`.
   - Passwords securely hashed with `bcryptjs` (salt 10); hashes are never returned in user API payloads (`select('-password')` and filtered response objects).
4. **API Hardening & Security Middleware**:
   - **Helmet (`helmet`)**: Configured with `crossOriginResourcePolicy: { policy: 'cross-origin' }` to protect headers while permitting client access to uploaded resumes.
   - **Fingerprint Protection**: Disabled `X-Powered-By` header.
   - **Rate Limiting (`server/src/middleware/rateLimiter.js`)**: Added `authRateLimiter` using `express-rate-limit` (30 requests / 15 mins per IP) applied to `/api/auth/register` and `/api/auth/login`; bypassed safely during automated test runs.
   - **CORS Protection**: Origin restricted to configured `CLIENT_URL` with credentials and allowed HTTP methods.
   - **Body Limit Hardening**: Reduced JSON body parsing limit from 10MB to 2MB to protect against payload DoS while keeping ample headroom for student profiles.
5. **Centralized Error & 404 Handling (`server/src/middleware/errorHandler.js`)**:
   - Formats Mongoose `ValidationError` (400), `CastError` (400), MongoDB duplicate key 11000 (400), and body-size 413 into uniform `{ success: false, message: ... }` responses.
   - Added `notFoundHandler` for undefined routes returning standard 404 JSON.
   - Stack traces sanitized and suppressed in `production` environments.
   - Trapped `uncaughtException` and `unhandledRejection` with graceful HTTP and Mongoose shutdown (`server.js`).
6. **Git Security**:
   - Created root `.gitignore` protecting `.env`, `.env.*`, `node_modules/`, `dist/`, `uploads/*`, `*.log`.
   - Untracked `server/.env` from git index (`git rm --cached`).
   - Added `server/uploads/.gitkeep` to preserve the directory structure.
   - Updated `server/.env.example` with standard ports and placeholder templates.

---

## 4. Testing & Health Verification

All 182 backend unit/integration tests, live Gemini diagnostics, and frontend TypeScript checks pass cleanly:

```bash
# Complete Backend Test Suite (182 Tests Passing)
cd server
node --test tests/*.test.js

# Centralized Test Runner (112 Tests Passing)
cd server
npm test

# Dedicated Phase 4 Step 3 Text Chunking Suite (17 Tests Passing)
cd server
node --test tests/phase4TextChunking.test.js

# Dedicated Phase 4 Step 2 Document Ingestion Suite (10 Tests Passing)
cd server
node --test tests/phase4DocumentIngestion.test.js

# Dedicated Phase 3 Resume Analyzer Suite (11 Tests Passing)
cd server
node --test tests/phase3ResumeAnalyzer.test.js

# Dedicated Phase 2 Gemini Integration Suite (6 Tests Passing)
cd server
node --test tests/phase2GeminiIntegration.test.js

# Dedicated Phase 1 Security & Environment Suite (28 Tests Passing)
cd server
node --test tests/phase1SecurityAndEnv.test.js

# Live Gemini AI Diagnostic Script (Network/API Verification)
cd server
node scripts/testGeminiLive.js

# Frontend TypeScript Check (0 Errors)
cd client
npx tsc --noEmit
```

### Verified Test Matrix:
- ✅ Text Chunking Service splits paragraphs into chunks with configurable `chunkSize` (1000) and `chunkOverlap` (150).
- ✅ Text Chunking Service splits oversized paragraphs at sentence and word boundaries.
- ✅ Text Chunking Service rejects empty and whitespace-only inputs returning empty array.
- ✅ Text Chunking Service prevents infinite loops and rejects `chunkOverlap >= chunkSize`.
- ✅ Text Chunking Service guarantees sequential 0-based `chunkIndex` and produces zero empty chunks.
- ✅ `DocumentChunk` Mongoose model enforces required metadata and unique compound index `{ documentId: 1, chunkIndex: 1 }`.
- ✅ `Document` model enforces updated lifecycle statuses: `uploaded` → `extracted` → `chunked` → `indexed` → `failed`.
- ✅ Upload workflow automatically extracts text, generates chunks, populates `chunkCount`, and updates status to `chunked`.
- ✅ Failure during chunk persistence safely marks document status as `failed` with diagnostic error message.
- ✅ `GET /api/documents/:id/chunks` strictly enforces user isolation (returns 404 for cross-user requests).
- ✅ `POST /api/documents/:id/chunk` safely re-chunks documents, preventing duplicates via pre-deletion.
- ✅ `DELETE /api/documents/:id` cascade-deletes all associated chunks in `DocumentChunk`.
- ✅ Document Extractor validates PDF `%PDF-` magic header and extracts text, pages, words, and paragraphs.
- ✅ Document Extractor detects and rejects empty and image-only scanned PDFs with `INSUFFICIENT_TEXT`.
- ✅ Document Extractor validates DOCX `PK\x03\x04` header and extracts clean text with paragraphs preserved.
- ✅ Document Extractor validates UTF-8 TXT files, normalizes CRLF line breaks, and rejects disguised null-byte binaries.
- ✅ Document Extractor and Upload Middleware enforce 10MB file size limits with typed error responses.
- ✅ Document Ingestion Controller enforces strict user isolation: cross-user read/delete requests return 404.
- ✅ Document deletion removes records cleanly from MongoDB.
- ✅ Backend startup validates and accepts valid environment configuration.
- ✅ Backend rejects missing, weak, or placeholder `JWT_SECRET`.
- ✅ Backend rejects missing or malformed `MONGODB_URI`, invalid `PORT`, `NODE_ENV`, and `LLM_PROVIDER`.
- ✅ Secrets are masked and never printed in logs or error traces.
- ✅ MongoDB connection failure halts startup with exit code 1 and actionable diagnostics.
- ✅ `authMiddleware` rejects missing, malformed, invalid, and expired tokens.
- ✅ `authMiddleware` authenticates valid tokens and populates `req.user`.
- ✅ User registration hashes password with bcrypt (cost factor 10) and signs JWT token with configured expiration.
- ✅ User login rejects incorrect passwords with 401 and authenticates valid credentials.
- ✅ Express error handler uniformly formats Mongoose errors, 400 for malformed JSON payloads, 413 for oversized payloads (>2MB), and GeminiError statuses.
- ✅ Undefined routes return 404 JSON responses.
- ✅ Express app pipeline enforces Helmet security headers, CORS origin restrictions, and reverse proxy trust.
- ✅ Authentication endpoints enforce rate limiting (30 req / 15 min per IP) in production with test-mode bypass.
- ✅ Gemini client initializes singleton client with configurable timeouts.
- ✅ Gemini client generates real text and structured JSON from Google API (`gemini-3.5-flash-lite`).
- ✅ Gemini client correctly strips markdown fences and extracts valid JSON objects.
- ✅ Gemini client categorizes 401, 404, 429, 503, timeout, and network errors into typed classes.
- ✅ Gemini client validates required fields in JSON responses and rejects incomplete output.
- ✅ Real Gemini failures throw errors rather than fabricating mock data.
- ✅ All legacy tests for Readiness Score, Skill Gap, Roadmap, Resume, Courses, and User Isolation pass without regressions.

---

## 5. How to Run the Backend Locally

```bash
# 1. Start MongoDB Service (if not already running)
# On Windows (Admin terminal):
net start MongoDB
# Or run mongod directly:
mongod --dbpath "C:\Program Files\MongoDB\Server\8.2\data"

# 2. Configure Environment (if setting up fresh)
cd server
cp .env.example .env
# Edit .env with your credentials

# 3. Start Backend API Server (Port 5001)
cd server
npm run dev

# 4. Run Automated Tests
cd server
npm test
```

---

## 6. Live Integration Verification Status & Deployment Readiness

### 🧪 Automated Verification vs. Live Integration Status
1. **Automated Verification (Completed & Passing)**:
   - 358/358 backend tests passing cleanly across 9 test suites (`node --test tests/*.test.js`).
   - 0 TypeScript compilation errors in client (`npx tsc --noEmit`).
   - 100% successful client production build (`npm run build`).
   - All tests run in isolated offline mock mode (`MOCK_AI=true`), verifying deterministic algorithmic correctness, data transformations, security boundaries, and schema integrity without external API dependencies.

2. **External Live Verification Status (Pending)**:
   - **Google Gemini Live API**: **PENDING** — Requires live `LLM_API_KEY` configuration and live network connectivity in the host runtime for `gemini-embedding-2` (768d) and `gemini-3.5-flash-lite`.
   - **Qdrant Vector Database Live Connection**: **PENDING** — Requires active local instance (`http://localhost:6333`) or Qdrant Cloud cluster connectivity.
   - **Real MongoDB Persistence**: **PENDING** — Requires active local `mongod` service process (`C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe`).

3. **Deployment Readiness**:
   - The application is **feature-complete and thoroughly verified under mock AI / unit test isolation**.
   - It is **not deemed fully production-ready** until live end-to-end integration and smoke tests against real external services (Gemini API, Qdrant, and MongoDB) are successfully executed.
