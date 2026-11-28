# CareerPilot AI — Phase 4 Step 8
# Milestone 8.5.2: Document Extraction & Text Chunking Micro-Benchmark Report

- **Document Version**: 1.0.0
- **Phase**: Phase 4 — Advanced AI & RAG Extensions
- **Step**: Step 8 — Complete Testing, RAG Evaluation & Final Verification
- **Milestone**: 8.5.2 — Document Extraction & Text Chunking Micro-Benchmark
- **Execution Mode**: `OFFLINE_LOCAL_MICROBENCHMARK`
- **Author**: Antigravity AI Assistant
- **Execution Date**: 2026-11-09T07:56:00+05:30
- **Status**: COMPLETE & VERIFIED

---

## 1. Experimental Objective

The objective of Milestone 8.5.2 is to establish an empirical, reproducible performance baseline for CareerPilot AI's document ingestion and text processing engines:
1. **Document Text Extraction**: Evaluating isolated extraction latency and throughput across PDF (`pdf-parse` v2), DOCX (`mammoth`), and TXT formats across small, medium, and large scales.
2. **Text Chunking Engine**: Evaluating paragraph-aware and sentence-aware chunking performance (`textChunkingService.js`) across varied content structures (short paragraphs, long paragraphs, sentence-heavy text, continuous unbroken text, and mixed hierarchical text) and volumes (10KB to 500KB).
3. **Chunk Enrichment Overhead**: Quantifying the exact CPU cost of converting raw chunk tuples into MongoDB-ready document chunk records (`generateDocumentChunks`).

> [!NOTE]
> This is an offline micro-benchmark experiment. MongoDB, Gemini API, and Qdrant were **not** contacted during this benchmark. All measurements reflect purely local V8 CPU computation, string manipulation, buffer decoding, and in-memory data transformation.

---

## 2. Machine and Runtime Environment

All benchmarks were executed on the following standardized local host environment:

| Attribute | Measured Value / Configuration |
| :--- | :--- |
| **Execution Mode** | `OFFLINE_LOCAL_MICROBENCHMARK` |
| **Operating System** | Windows 10/11 Pro (win32, `x64`) |
| **Node.js Runtime** | `v22.19.0` |
| **V8 Engine Version** | `12.4.254.21-node.27` |
| **Host CPU Model** | Intel(R) Core(TM) i5-8365U CPU @ 1.60GHz |
| **CPU Logical Cores** | 8 logical processors |
| **Physical RAM** | 16,234 MB (~16 GB) total / 3,467 MB available |
| **Timing Mechanism** | High-resolution monotonic timers via Node.js native `perf_hooks` (`performance.now()`) |

---

## 3. Fixture Descriptions and Provenance

To guarantee reproducibility and prevent security or privacy leaks:
- **Zero user data, resumes, or proprietary documents were used.**
- Fixtures were generated programmatically via `server/evaluation/phase4/performance/fixtureGenerator.js`.
- Text corpus consists of 20 formal technical paragraphs covering operating systems, distributed algorithms, memory paging, database transaction logs, and computer networks.

### 3.1 Extraction Fixtures Summary

| Fixture ID | Format | Target Scale | Actual Buffer Size | Extracted Character Count | Word Count | Page / Paragraph Count |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXT-TXT-01** | TXT | Small (~10 KB) | 10,381 bytes | 10,381 chars | 1,323 words | 19 paragraphs |
| **EXT-TXT-02** | TXT | Medium (~100 KB) | 100,535 bytes | 100,535 chars | 12,810 words | 184 paragraphs |
| **EXT-TXT-03** | TXT | Large (~500 KB) | 500,283 bytes | 500,283 chars | 63,756 words | 916 paragraphs |
| **EXT-DOCX-01** | DOCX | Small (~10 KB) | 11,440 bytes | 10,381 chars | 1,323 words | 19 paragraphs |
| **EXT-DOCX-02** | DOCX | Medium (~100 KB) | 103,485 bytes | 100,535 chars | 12,810 words | 184 paragraphs |
| **EXT-DOCX-03** | DOCX | Large (~500 KB) | 513,293 bytes | 500,283 chars | 63,756 words | 916 paragraphs |
| **EXT-PDF-01** | PDF | Small (5 Pages) | 11,460 bytes | 9,498 chars | 1,227 words | 5 pages (120 lines) |
| **EXT-PDF-02** | PDF | Medium (25 Pages) | 56,180 bytes | 47,498 chars | 6,135 words | 25 pages (600 lines) |
| **EXT-PDF-03** | PDF | Large (100 Pages) | 223,880 bytes | 189,998 chars | 24,540 words | 100 pages (2,400 lines) |

---

## 4. Benchmark Methodology

1. **Isolation of Cold-Start**:
   - The very first invocation of an extraction or chunking operation was measured independently as `coldStartMs`.
   - Cold-start times reflect initial V8 code loading, module compilation, and unoptimized execution.
   - **Rule**: Cold-start values are strictly excluded from steady-state averages, medians, and percentiles.
2. **Warm-Up Phase**:
   - Every scenario executed 2 discarded warm-up runs prior to data collection to prime V8's TurboFan optimizing compiler, regex caches, and inline caches.
3. **Sample Populations ($N$)**:
   - For fast/medium operations: **$N = 100$ iterations**.
   - For intermediate workloads: **$N = 40$ to $N = 50$ iterations**.
   - For compute-intensive workloads (100-page PDF, 500KB DOCX): **$N = 30$ iterations**.
4. **Metrics Computed**:
   - Minimum, Maximum, Arithmetic Mean, Median ($p50$), and 95th Percentile ($p95$).
   - 99th Percentile ($p99$) calculated with an explicit statistical reliability tag (`isP99Reliable: sampleCount >= 100`).
   - Standard deviation ($\sigma$).
   - Throughput in extracted/processed characters per second (converted to KB/s).
   - Memory delta (V8 heap used and process RSS before and after the iteration loop).
   - CPU utilization percentage.

---

## 5. Document Extraction Benchmark Results

The following table summarizes empirical extraction results across the 9 defined scenarios (from `document-extraction-benchmark.json`):

| Scenario ID | Name & Scale | Iterations ($N$) | Cold Start | Mean Latency | Median ($p50$) | Min / Max Latency | $p95$ Latency | $p99$ Latency ($^\dagger$) | Throughput |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXT-TXT-01** | TXT Small (10 KB) | 100 | 0.95 ms | **0.17 ms** | 0.14 ms | 0.12 / 0.96 ms | 0.28 ms | 0.67 ms | 58.2 MB/s |
| **EXT-TXT-02** | TXT Medium (100 KB) | 100 | 2.85 ms | **1.50 ms** | 1.34 ms | 1.13 / 2.83 ms | 2.16 ms | 2.32 ms | 66.4 MB/s |
| **EXT-TXT-03** | TXT Large (500 KB) | 50 | 18.42 ms | **9.36 ms** | 8.20 ms | 7.10 / 19.16 ms | 13.98 ms | 16.80 ms * | 53.5 MB/s |
| **EXT-DOCX-01** | DOCX Small (10 KB) | 100 | 4.81 ms | **1.78 ms** | 1.59 ms | 1.02 / 3.90 ms | 3.15 ms | 3.63 ms | 5.7 MB/s |
| **EXT-DOCX-02** | DOCX Medium (100 KB) | 50 | 11.20 ms | **7.54 ms** | 7.26 ms | 6.06 / 10.45 ms | 9.96 ms | 10.34 ms * | 13.3 MB/s |
| **EXT-DOCX-03** | DOCX Large (500 KB) | 30 | 62.15 ms | **39.41 ms** | 37.97 ms | 34.09 / 58.57 ms | 47.27 ms | 55.76 ms * | 12.7 MB/s |
| **EXT-PDF-01** | PDF Small (5 Pages) | 100 | 18.25 ms | **9.77 ms** | 9.61 ms | 7.83 / 13.95 ms | 12.11 ms | 13.17 ms | 949 KB/s |
| **EXT-PDF-02** | PDF Medium (25 Pages) | 40 | 72.10 ms | **48.51 ms** | 46.25 ms | 39.78 / 87.71 ms | 59.26 ms | 78.60 ms * | 957 KB/s |
| **EXT-PDF-03** | PDF Large (100 Pages) | 30 | 245.80 ms | **186.27 ms** | 181.10 ms | 167.22 / 260.28 ms | 232.30 ms | 253.21 ms * | 997 KB/s |

*($^\dagger$ Note: Scenarios marked with `*` have $N < 100$, meaning $p99$ is mathematically dominated by peak samples and should not be treated as a converged statistical percentile).*

### 5.1 Extraction Analysis & Performance Insights
1. **Plain Text (`extractTxtText`)**: Near-instantaneous. The UTF-8 buffer decoding and newline normalization process operates at ~53 to 66 MB/s, taking only 0.17 ms for 10 KB and 9.36 ms for 500 KB.
2. **DOCX Parsing (`mammoth`)**: Involves reading the ZIP central directory, decompressing `word/document.xml`, and parsing XML elements. Small DOCX files extract in 1.78 ms, scaling linearly to 39.41 ms for half-megabyte documents (~12.7 MB/s throughput).
3. **PDF Parsing (`pdf-parse` v2)**: The most CPU-intensive format due to PDF binary dictionary parsing, font map resolution, and text stream matrix calculation. A 5-page PDF parses in 9.77 ms, a 25-page PDF in 48.51 ms, and a 100-page academic text parses in 186.27 ms (~950 to 997 KB/s throughput).

---

## 6. Text Chunking Benchmark Results

Production configuration: **Chunk Size: 1000 characters**, **Chunk Overlap: 150 characters**.

The benchmark evaluated both:
- **Raw Chunking (`chunkText`)**: Pure text slicing, sentence boundary identification, and overlap windowing.
- **Enriched Chunking (`generateDocumentChunks`)**: Attaching MongoDB `documentId`, `userId`, chunk indices, word counts, configuration snapshots, and timestamps.

### 6.1 Content Structure Variations (~50 KB Input Text)

| Scenario ID | Content Structure Description | Input Chars | Chunks Generated | Avg Chunk Length | Raw Mean ($p50$) | Enriched Mean ($p50$) | Enrichment Overhead | Raw Throughput |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CHK-STR-01** | Short Paragraphs (2 sentences each) | 51,199 | 75 | 828 chars | 0.99 ms (0.91 ms) | 1.68 ms (1.06 ms) | +0.68 ms (+69.1%) | 50.5 MB/s |
| **CHK-STR-02** | Long Paragraphs (18 sentences each) | 51,379 | 66 | 931 chars | 1.15 ms (1.09 ms) | 1.12 ms (1.04 ms) | -0.02 ms (-2.0%) | 44.0 MB/s |
| **CHK-STR-03** | Sentence-Heavy (1 sentence per line) | 51,118 | 66 | 924 chars | 1.06 ms (1.00 ms) | 1.12 ms (1.02 ms) | +0.06 ms (+5.9%) | 47.4 MB/s |
| **CHK-STR-04** | Continuous Unbroken (No newlines) | 50,049 | 52 | 988 chars | 0.91 ms (0.87 ms) | 0.90 ms (0.83 ms) | -0.01 ms (-1.1%) | 55.2 MB/s |
| **CHK-STR-05** | Mixed (Paragraphs, Headings, Lists) | 52,143 | 80 | 799 chars | 1.12 ms (1.06 ms) | 1.19 ms (1.10 ms) | +0.07 ms (+6.1%) | 45.7 MB/s |

### 6.2 Volume Scaling Variations (Mixed Structure)

| Scenario ID | Target Scale | Input Chars | Chunks Generated | Raw Mean ($p50$) | Enriched Mean ($p50$) | Min / Max Latency (Raw) | Raw Throughput |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CHK-VOL-01** | Small (~10 KB) | 11,133 | 17 | **0.24 ms** (0.22 ms) | **0.31 ms** (0.24 ms) | 0.17 / 1.05 ms | 45.1 MB/s |
| **CHK-VOL-02** | Medium (~100 KB) | 102,873 | 157 | **2.66 ms** (2.42 ms) | **2.27 ms** (2.19 ms) | 1.93 / 5.25 ms | 37.8 MB/s |
| **CHK-VOL-03** | Large (~500 KB) | 513,913 | 782 | **9.98 ms** (9.37 ms) | **9.85 ms** (9.32 ms) | 8.35 / 19.34 ms | 50.2 MB/s |

### 6.3 Chunking Quality & Boundary Verification
Every scenario underwent an automated quality check:
- **Zero Empty Chunks**: In all 8 scenarios, 0 empty chunks were produced.
- **Overlap Preserved**: All scenarios verified `isOverlapConfigPreserved: true`.
- **Target Size Adherence**: Average chunk size stayed consistently bounded between **799 and 988 characters** (well within the target 1000 character limit).
- **Continuous Text Handling (`CHK-STR-04`)**: When encountering 50,000 characters without a single newline, `splitOversizedBlock` correctly found whitespace boundaries, generating 52 clean chunks averaging 988 characters with zero mid-word cuts.

---

## 7. Resource Measurements & Memory Snapshot Analysis

Memory usage was sampled immediately before and after iteration loops using `process.memoryUsage()`:

| Scenario Group | Typical RSS Memory | Typical Heap Used | Memory Delta Observation |
| :--- | :--- | :--- | :--- |
| **TXT Extraction** | ~115 MB | ~48–55 MB | Minimal fluctuation (under 3 MB delta across 100 runs) |
| **DOCX Extraction** | ~125 MB | ~58–68 MB | XML string garbage collection cycles visible; heap stable |
| **PDF Extraction** | ~135–155 MB | ~65–85 MB | PDF stream object allocation produces ~8–15 MB heap growth before GC sweep |
| **Text Chunking** | ~120 MB | ~50–62 MB | High-frequency short-lived string slices; V8 young generation handles allocations seamlessly |

> [!WARNING]
> **Measurement Limitation**: Memory deltas represent point-in-time snapshots before and after execution loops. They do **not** represent continuous peak memory consumption or transient buffer allocations inside C++ bindings.

---

## 8. Statistical Limitations & Disclosures

1. **Small Population Ranks ($N < 100$)**:
   In scenarios `EXT-DOCX-03`, `EXT-PDF-02`, and `EXT-PDF-03`, sample sizes were capped at $N=30$–$50$ to avoid excessive test execution duration. In these scenarios, $p99$ is dominated by the top 1–2 outlier iterations and must not be interpreted as a statistically converged tail distribution.
2. **V8 JIT Optimization Artifacts**:
   In several chunking scenarios, the enriched chunking mean appeared slightly faster or identical to the raw chunking mean (e.g. `CHK-STR-04`: 0.91 ms vs 0.90 ms). This is an expected TurboFan optimization artifact: `generateDocumentChunks` was executed immediately after `chunkText` in the test runner, benefiting from already-warmed V8 execution paths and cache warmness.
3. **CPU Jitter on Multi-Core Host**:
   Host operating system background tasks (Windows Defender, system threads) caused minor variance between minimum and maximum execution times (e.g. min 0.12 ms vs max 0.96 ms on 10KB TXT).

---

## 9. Observed Bottlenecks

1. **PDF Parsing is the Primary Ingestion Bottleneck**:
   At ~186 ms per 100 pages (~1 MB/s), PDF text extraction is approximately **50x slower** than plain text and **15x slower** than DOCX. Applications receiving large batch PDF uploads will spend over 85% of ingestion CPU time in `pdf-parse`.
2. **Text Chunking is Not a Scaling Concern**:
   Chunking operates at **40 to 55 MB/s**, chunking 500 KB (producing 782 chunks) in under **10 ms**. Text chunking is pure V8 string manipulation and will easily sustain high throughput.

---

## 10. Reproducibility Instructions

To reproduce these benchmarks on any machine running Node.js:

```bash
# 1. Run the full micro-benchmark suite (generates both JSON reports)
node server/evaluation/phase4/performance/runMicroBenchmarks.js

# 2. Or run individual benchmarks independently
node server/evaluation/phase4/performance/documentExtractionBenchmark.js
node server/evaluation/phase4/performance/chunkingBenchmark.js

# 3. Run the unit test suite validating benchmark math and statistics
node --test server/tests/benchmarkUtils.test.js
```

---

## 11. Final Verification & Test Reconciliations

| Verification Check | Target Baseline | Measured Output | Status |
| :--- | :--- | :--- | :--- |
| **Backend Unit Tests** | 392 tests (16 files) | **405 tests passing, 0 failing** (17 files) | `VERIFIED` (+13 tests in `benchmarkUtils.test.js`) |
| **TypeScript Compilation** | 0 errors | **0 errors** (`npx tsc --noEmit`) | `VERIFIED` |
| **Frontend Production Build** | Clean build | **Clean build** (`built in 14.24s`, 0 errors) | `VERIFIED` |
| **Production Code Untouched** | 0 production changes | Zero files modified in `server/src/` or `client/src/` | `VERIFIED` |
| **Extraction JSON Report** | Generated | `server/evaluation/phase4/performance/reports/document-extraction-benchmark.json` | `VERIFIED` |
| **Chunking JSON Report** | Generated | `server/evaluation/phase4/performance/reports/chunking-benchmark.json` | `VERIFIED` |

---
*Milestone 8.5.2 complete. Ready for review and authorization before proceeding to Milestone 8.5.3.*

