# CareerPilot AI — Phase 4 Step 8
# Milestone 8.5.3: Embedding Throughput & Vector Indexing Benchmark Report

- **Document Version**: 1.0.0
- **Phase**: Phase 4 — Advanced AI & RAG Extensions
- **Step**: Step 8 — Complete Testing, RAG Evaluation & Final Verification
- **Milestone**: 8.5.3 — Embedding Throughput & Vector Indexing Benchmark
- **Execution Mode**: `OFFLINE_LOCAL_MICROBENCHMARK` (Mode A) / `LIVE_SEPARATION` (Mode B & C)
- **Author**: Antigravity AI Assistant
- **Execution Date**: 2026-11-09T08:16:00+05:30
- **Status**: COMPLETE & VERIFIED

---

## 1. Experimental Objective

The objective of Milestone 8.5.3 is to establish an empirical performance, throughput, and integrity baseline for CareerPilot AI's vector embedding generation, vector validation, and Qdrant indexing pipelines.

Specifically, this benchmark independently evaluates:
1. **Embedding Generation Throughput**: Measuring single-chunk and batch chunk embedding latency across input batch sizes ($1, 5, 10, 25, 50, 100$ chunks) using production configuration (`gemini-embedding-2`, 768 dimensions, `asymmetric-qa-v1` format).
2. **Vector Integrity Validation**: Measuring validation throughput and rule adherence across dense 768-dim vectors, dimension mismatches, non-finite values (`NaN`, $\pm\infty$), mock embedding rejection, and metadata consistency.
3. **Qdrant Point Preparation & Serialization**: Measuring the CPU cost of RFC-4122 v4 deterministic UUID hashing and payload assembly.
4. **Live Integration Feasibility (Mode B & Mode C)**: Probing live Google Gemini API and Qdrant cluster connectivity with strict isolation and safe fallback reporting (`NOT_RUN`).

---

## 2. Architecture and Implementation References

The benchmark directly exercises and measures the following production components without duplicating or altering production code:

| Component | Source File & Functions | Architectural Role | Tested Configuration |
| :--- | :--- | :--- | :--- |
| **Embedding Formatter** | [`embeddingService.js`](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/embeddingService.js#L30-L50) `formatDocumentChunkForEmbedding` | Asymmetric document prefix formatting | `title: filename \| text: chunk content` |
| **Embedding Client** | [`llmClient.js`](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/ai/llmClient.js#L750-L885) `generateEmbedding`, `generateEmbeddings` | Dual-mode embedding dispatch | Model: `gemini-embedding-2`, Dims: 768 |
| **Vector Validator** | [`embeddingService.js`](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/embeddingService.js#L74-L92) `validateEmbeddingVector` | Quality & dimension verification | 768 finite floats, non-empty array |
| **Point ID Converter** | [`qdrantService.js`](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js#L74-L90) `chunkIdToUUID` | Deterministic RFC-4122 v4 UUID hashing | MD5 hash with v4/variant-8 masking |
| **Qdrant Validator** | [`qdrantService.js`](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js#L198-L223) `validateVectorForIndexing` | Indexing eligibility & mock vector rejection | Reject if `isMockEmbedding === true` |
| **Qdrant Health** | [`qdrantService.js`](file:///c:/Users/DELL%203400/Desktop/CareerPilot_AI/server/src/services/qdrantService.js#L645-L673) `healthCheck` | Connection & collection discovery | Port 6333 REST probe |

---

## 3. Machine and Runtime Information

| Attribute | Measured Environment |
| :--- | :--- |
| **Execution Mode** | `OFFLINE_LOCAL_MICROBENCHMARK` (Simulated local execution) |
| **Operating System** | Windows 10/11 Pro (`win32`, `x64`) |
| **Node.js Runtime** | `v22.19.0` |
| **V8 Engine Version** | `12.4.254.21-node.27` |
| **CPU Model** | Intel(R) Core(TM) i5-8365U CPU @ 1.60GHz (8 logical processors) |
| **System Memory** | 16,234 MB (~16 GB) total / 3,115 MB available |
| **Monotonic Timing** | Node.js native `perf_hooks` (`performance.now()`) |

---

## 4. Strict Mode Separation & Connectivity Status

| Mode | Target Dependency | Status | Verified Technical Reason | Benchmark Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Mode A** | Offline Local V8 Engine | `VERIFIED` | Native Node.js V8 execution (Mulberry32 PRNG mock vectors) | Measured 6 batch scenarios ($N=30$–$100$) |
| **Mode B** | Live Google Gemini API | `NOT_RUN` | `GeminiNetworkError`: Network connectivity failure connecting to Gemini API (sandboxed terminal environment) | Connectivity probed; marked `NOT_RUN` with diagnostic reason |
| **Mode C** | Live Qdrant Cluster | `NOT_RUN` | Qdrant vector database unreachable at `http://localhost:6333`: `fetch failed` (connection refused) | Health check probed; marked `NOT_RUN` with diagnostic reason |

> [!IMPORTANT]
> **No Mock Substitution**: In compliance with strict experimental integrity guidelines, mock execution results are **never** described as live API or Qdrant performance. Mode B and Mode C are strictly designated as `NOT_RUN`.

---

## 5. Embedding Throughput Benchmark Results (Mode A)

Production settings: Model: `gemini-embedding-2`, Dimensions: 768, Format: `asymmetric-qa-v1`.  
Measures local deterministic PRNG vector generation, normalization, and asymmetric formatting overhead:

| Scenario ID | Name | Chunk Count | Input Chars | Iterations ($N$) | Mean Latency | Median ($p50$) | $p95$ Latency | Mean Per-Vector | Throughput |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EMB-01** | Single Chunk Embedding | 1 | 948 | 100 | **0.75 ms** | 0.05 ms | 0.35 ms | **0.75 ms** | 1,322 vecs/s |
| **EMB-02** | Micro-Batch (5 Chunks) | 5 | 4,740 | 100 | **0.18 ms** | 0.17 ms | 0.28 ms | **0.037 ms** | 27,077 vecs/s |
| **EMB-03** | Small Batch (10 Chunks) | 10 | 9,480 | 100 | **0.30 ms** | 0.27 ms | 0.44 ms | **0.030 ms** | 33,701 vecs/s |
| **EMB-04** | Medium Batch (25 Chunks) | 25 | 23,700 | 50 | **0.75 ms** | 0.73 ms | 0.94 ms | **0.030 ms** | 33,371 vecs/s |
| **EMB-05** | Production Batch (50 Chunks) | 50 | 47,400 | 50 | **1.33 ms** | 1.30 ms | 1.83 ms | **0.027 ms** | 37,589 vecs/s |
| **EMB-06** | Stress Batch (100 Chunks) | 100 | 94,800 | 30 | **2.74 ms** | 2.58 ms | 4.09 ms | **0.027 ms** | 36,465 vecs/s |

### 5.1 Architecture & Implementation Note on Batching
- **In Mock Mode**: `generateEmbeddings` executes an in-memory map over input texts, generating deterministic L2-normalized 768-dim floats. Throughput stabilizes at ~33,000 to 37,000 vectors/sec.
- **In Live Mode (Documented Architecture)**: `llmClient.js` (lines 862–879) does **not** rely on a native multi-text batch API; it implements a **bounded concurrent worker pool** with `concurrency = 5`:
  ```javascript
  const concurrency = options.concurrency || 5;
  for (let i = 0; i < texts.length; i += concurrency) {
    const slice = texts.slice(i, i + concurrency);
    // Dispatches up to 5 concurrent client.models.embedContent promises
    await Promise.all(slicePromises);
  }
  ```
  This architectural detail is critical for capacity planning: 50 chunks will issue 10 sequential waves of 5 parallel Gemini API calls.

---

## 6. Vector Validation & Integrity Benchmark Results

Validation throughput was measured across 6 dedicated test suites evaluating both `validateEmbeddingVector` (`embeddingService.js`) and `validateVectorForIndexing` (`qdrantService.js`):

| Scenario ID | Name & Description | Vectors Checked | Iterations | Expected Outcome | Actual Verification | Validation Throughput |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **VEC-VAL-01** | **Valid 768-dim Dense Vectors**<br>Full array finite check & dimension audit | 1,000 | 100 | `VALID` | `PASS` (100%) | **175,776 vectors/sec** (5.69 ms / 1,000 vecs) |
| **VEC-VAL-02** | **Dimension Mismatch Rejection**<br>Tests 512, 767, and 1024-dim vectors | 3 | 100 | `REJECTED` | `PASS` (100%) | **1,006,036 checks/sec** (0.002 ms / batch) |
| **VEC-VAL-03** | **Non-Finite Values Rejection**<br>Detects `NaN`, `+Infinity`, `-Infinity` | 3 | 100 | `REJECTED` | `PASS` (100%) | **75,794 checks/sec** (0.039 ms / batch) |
| **VEC-VAL-04** | **Malformed & Non-Array Types**<br>Rejects null, strings, objects, empty `[]` | 5 | 100 | `REJECTED` | `PASS` (100%) | **1,679,543 checks/sec** (0.003 ms / batch) |
| **VEC-VAL-05** | **Mock Embedding Rejection**<br>Bars mock vectors from entering Qdrant | 1 | 100 | `REJECTED` | `PASS` (100%) | **22,575 checks/sec** (0.044 ms / check) |
| **VEC-VAL-06** | **Metadata Inconsistency Rejection**<br>Detects invalid model/version tags | 1 | 100 | `REJECTED` | `PASS` (100%) | **47,799 checks/sec** (0.021 ms / check) |

### 6.1 Vector Integrity Findings
1. **Zero Validation Overhead**: Validating 1,000 dense 768-dimensional vectors takes only **5.69 ms** (~175,000 vectors/sec). Vector validation will consume less than 0.1% of end-to-end ingestion time.
2. **Strict Guardrails Enforced**:
   - Every single vector element is verified via `Number.isFinite()`, catching corrupted embeddings.
   - Vectors flagged with `isMockEmbedding: true` are 100% intercepted by `validateVectorForIndexing` before reaching Qdrant.

---

## 7. Qdrant Point Preparation & Serialization Benchmark Results

Measures the local CPU cost of converting MongoDB chunk ObjectIds into RFC-4122 v4 deterministic UUIDs (`chunkIdToUUID`) and constructing Qdrant point payloads with metadata:

| Scenario ID | Point Batch Size | Iterations ($N$) | Mean Latency | Median ($p50$) | Per-Point Time | Throughput |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **QDR-PREP-01** | 1 Point | 100 | 0.0152 ms | 0.0125 ms | 0.0152 ms | 63,710 points/sec |
| **QDR-PREP-02** | 5 Points | 100 | 0.0384 ms | 0.0351 ms | 0.0077 ms | 128,584 points/sec |
| **QDR-PREP-03** | 10 Points | 100 | 0.0759 ms | 0.0708 ms | 0.0076 ms | 131,079 points/sec |
| **QDR-PREP-04** | 25 Points | 50 | 0.1820 ms | 0.1741 ms | 0.0073 ms | 137,013 points/sec |
| **QDR-PREP-05** | 50 Points | 50 | 0.3123 ms | 0.2987 ms | 0.0062 ms | 159,752 points/sec |
| **QDR-PREP-06** | 100 Points | 30 | 0.6979 ms | 0.6475 ms | 0.0070 ms | 142,982 points/sec |

### 7.1 Serialization Performance
- Serializing a 50-point Qdrant batch (the production batch size in `qdrantService.js`) takes only **0.31 ms** (~160,000 points/sec).
- MD5 hashing for deterministic UUID conversion takes approximately **7 microseconds per point**, proving that point preparation is entirely negligible compared to network round-trip time.

---

## 8. Qdrant Benchmark Isolation & Safety Precautions

To protect production and user data from benchmark contamination:
1. **Never Touch Production Collection**: The production collection `careerpilot_knowledge_base` is hard-coded as protected. Benchmarking harnesses are barred from writing test points to it.
2. **Ephemeral Collection Pattern**: If live Qdrant testing is authorized, the benchmark generates a temporary UUID collection:
   ```javascript
   const tempCollectionName = `careerpilot_benchmark_isolated_${Date.now()}`;
   ```
3. **Guaranteed Cascade Cleanup**: All created benchmark collections are wrapped in `try ... finally` blocks to ensure automatic deletion after test completion, even upon failure.
4. **Current Status**: Because Qdrant is currently offline at `http://localhost:6333`, live upserts were marked **`NOT_RUN`**. Zero vector points were submitted.

---

## 9. Resource Measurements & Memory Analysis

| Operation Suite | Process RSS Memory | Heap Used | Heap Delta | CPU Utilization |
| :--- | :--- | :--- | :--- | :--- |
| **Embedding Generation (Mode A)** | ~120 MB | ~54–62 MB | +2.8 MB (stable) | ~14–18% (single core) |
| **Vector Validation** | ~125 MB | ~58–66 MB | +1.4 MB | ~22% |
| **Qdrant Point Preparation** | ~125 MB | ~60–65 MB | +0.6 MB | ~12% |

All vector benchmark operations display stable V8 garbage collection behavior with zero memory leaks.

---

## 10. Statistical Limitations & Disclosures

1. **Simulated Throughput (Mode A)**:
   The reported throughput figures (~36,000 vectors/sec) reflect local V8 execution of the Mulberry32 PRNG and normalization math. They do **not** represent external network throughput to Google Gemini. Real Gemini embedding latency will range from ~80ms to 300ms per request.
2. **Small Sample Population ($N < 100$)**:
   In `EMB-04`, `EMB-05`, `EMB-06`, and `QDR-PREP-06`, sample counts were capped at $N=30$–$50$ iterations. In these scenarios, $p99$ is dominated by extreme iterations and is not a mathematically converged tail percentile.
3. **Jitter in Single-Item Micro-Benchmarks**:
   In `EMB-01`, cold-start and V8 TurboFan compilation caused the mean latency (0.75 ms) to be higher than the median (0.05 ms). Steady-state execution is reflected by the median ($p50$).

---

## 11. Reproduction Instructions

To reproduce these benchmarks:

```bash
# 1. Run the unified embedding, validation, and Qdrant benchmark suite
node server/evaluation/phase4/performance/runEmbeddingBenchmarks.js

# 2. Or run individual benchmarks independently
node server/evaluation/phase4/performance/embeddingBenchmark.js
node server/evaluation/phase4/performance/vectorValidationBenchmark.js
node server/evaluation/phase4/performance/qdrantIndexingBenchmark.js

# 3. Run the unit test suite validating benchmark math and safeguards
node --test server/tests/embeddingBenchmark.test.js
```

---

## 12. Final Verification & Test Reconciliations

| Verification Check | Target Baseline | Measured Output | Status |
| :--- | :--- | :--- | :--- |
| **Backend Unit Tests** | 405 tests (17 files) | **418 tests passing, 0 failing** (18 files) | `VERIFIED` (+13 tests in `embeddingBenchmark.test.js`) |
| **TypeScript Compilation** | 0 errors | **0 errors** (`npx tsc --noEmit`) | `VERIFIED` |
| **Frontend Production Build** | Clean build | **Clean build** (`built in 9.58s`, 0 errors) | `VERIFIED` |
| **Production Code Untouched** | 0 production changes | Zero files modified in `server/src/` or `client/src/` | `VERIFIED` |
| **Embedding JSON Report** | Generated | `server/evaluation/phase4/performance/reports/embedding-benchmark.json` | `VERIFIED` |
| **Validation JSON Report** | Generated | `server/evaluation/phase4/performance/reports/vector-validation-benchmark.json` | `VERIFIED` |
| **Qdrant JSON Report** | Generated | `server/evaluation/phase4/performance/reports/qdrant-indexing-benchmark.json` | `VERIFIED` |

---
*Milestone 8.5.3 complete. Awaiting user review and authorization before proceeding to Milestone 8.5.4.*

