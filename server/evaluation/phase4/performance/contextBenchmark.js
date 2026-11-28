/**
 * Milestone 8.5.4 — RAG Context Construction Benchmark
 *
 * Benchmarks buildRAGContext() from retrievalService.js across:
 *   - Short, medium, near-budget, and over-budget inputs
 *   - Multi-document source scenarios
 *   - Duplicate chunk deduplication
 *   - Empty evidence (zero chunks)
 *   - Long individual chunks
 *
 * This module uses the production buildRAGContext() function without modification.
 * All inputs are synthetic in-memory fixtures.
 *
 * Mode: A — Offline only (no external service dependencies).
 *
 * @module contextBenchmark
 */

'use strict';

const { calculateStats, getMemorySnapshot, getEnvironmentInfo } = require('./benchmarkUtils');
const { buildRAGContext } = require('../../../src/services/retrievalService');

// Production constant (confirmed from retrievalService.js line 27)
const DEFAULT_MAX_CONTEXT_CHARS = 12000;

// ── Synthetic Chunk Factory ──────────────────────────────────────────────────

const BASE_USER_ID = 'user_benchmark_6a1b2c3d4e5f';
const BASE_DOC_ID = 'doc_ctx_benchmark_aa11bb22';

/**
 * Generates a 24-character hex ID.
 */
function makeHexId(index) {
  return String(index).padStart(24, '0');
}

/**
 * Generates a synthetic chunk object matching the shape consumed by buildRAGContext().
 * @param {number} i - Zero-based index
 * @param {Object} [overrides]
 * @returns {Object}
 */
function makeContextChunk(i, overrides = {}) {
  const targetLength = overrides.targetLength || 400;
  const baseText = `Operating system scheduling chunk ${i + 1}: Process management encompasses thread lifecycle, context switching overhead, and fair CPU time allocation. Deadlock avoidance mechanisms, semaphore-based IPC, and virtual memory mapping are discussed.`;
  // Pad or trim to approximate target length
  let text = baseText;
  while (text.length < targetLength) {
    text += ` Section ${i + 1} continued with additional technical detail on memory hierarchy, TLB invalidation, and page fault handling.`;
  }
  text = text.slice(0, targetLength);

  return {
    _id: overrides._id || makeHexId(i + 1),
    documentId: overrides.documentId || BASE_DOC_ID,
    userId: BASE_USER_ID,
    chunkIndex: i,
    chunkText: text,
    sourceFileName: overrides.sourceFileName || 'os_fundamentals.pdf',
    pageNumber: i + 1,
    score: parseFloat((0.95 - i * 0.01).toFixed(4)),
    characterCount: text.length
  };
}

// ── Scenario Definitions ─────────────────────────────────────────────────────

/**
 * Builds the scenario fixture for a given scenario ID.
 * @param {string} scenarioId
 * @returns {{ chunks: Array<Object>, question: string, options: Object, metadata: Object }}
 */
function buildScenarioFixture(scenarioId) {
  switch (scenarioId) {
    case 'CTX-01': {
      // Short context: 3 chunks ~350 chars each → ~1,050 chars total
      return {
        label: 'Short context — 3 chunks, ~1,050 chars total',
        chunks: Array.from({ length: 3 }, (_, i) => makeContextChunk(i, { targetLength: 350 })),
        question: 'What is process scheduling?',
        options: {},
        metadata: { expectedContextLength: '<2000', expectedSources: 3 }
      };
    }

    case 'CTX-02': {
      // Medium context: 10 chunks ~500 chars each → ~5,000 chars total
      return {
        label: 'Medium context — 10 chunks, ~5,000 chars total',
        chunks: Array.from({ length: 10 }, (_, i) => makeContextChunk(i, { targetLength: 500 })),
        question: 'Explain memory management in operating systems.',
        options: {},
        metadata: { expectedContextLength: '4000-7000', expectedSources: 10 }
      };
    }

    case 'CTX-03': {
      // Near-budget: 12 chunks ~960 chars each → ~11,520 chars total (just under 12,000)
      return {
        label: 'Near-budget context — 12 chunks, ~11,520 chars total',
        chunks: Array.from({ length: 12 }, (_, i) => makeContextChunk(i, { targetLength: 960 })),
        question: 'Describe virtual memory and page tables.',
        options: {},
        metadata: { expectedContextLength: '10000-12000', expectedSources: 12 }
      };
    }

    case 'CTX-04': {
      // Over-budget: 20 chunks ~800 chars each → 16,000 chars total; must truncate to ≤12,000
      return {
        label: 'Over-budget context — 20 chunks, truncated to ≤12,000 chars',
        chunks: Array.from({ length: 20 }, (_, i) => makeContextChunk(i, { targetLength: 800 })),
        question: 'Describe all synchronization primitives available in POSIX.',
        options: {},
        metadata: { expectedContextLength: '<=12000', expectedSources: '<20', budgetEnforced: true }
      };
    }

    case 'CTX-05': {
      // Multi-document: 10 chunks from 5 different documents (2 each)
      const multiDocChunks = [];
      for (let d = 0; d < 5; d++) {
        const docId = makeHexId(100 + d);
        for (let c = 0; c < 2; c++) {
          multiDocChunks.push(makeContextChunk(d * 2 + c, {
            documentId: docId,
            sourceFileName: `document_${d + 1}.pdf`,
            _id: makeHexId(d * 2 + c + 1),
            targetLength: 500
          }));
        }
      }
      return {
        label: 'Multi-document — 10 chunks from 5 documents',
        chunks: multiDocChunks,
        question: 'How do different systems handle inter-process communication?',
        options: {},
        metadata: { expectedContextLength: '4000-7000', expectedSources: 10, expectedDocuments: 5 }
      };
    }

    case 'CTX-06': {
      // Deduplication: 10 chunks, 5 unique + 5 exact duplicates
      const uniqueChunks = Array.from({ length: 5 }, (_, i) => makeContextChunk(i, { targetLength: 500 }));
      const duplicateChunks = uniqueChunks.map(c => ({ ...c })); // exact clones
      return {
        label: 'Duplicate deduplication — 10 chunks, 5 unique',
        chunks: [...uniqueChunks, ...duplicateChunks],
        question: 'What are the main OS scheduling algorithms?',
        options: {},
        metadata: { expectedContextLength: '<4000', expectedSources: 5, deduplicationExpected: true }
      };
    }

    case 'CTX-07': {
      // Empty evidence: 0 chunks
      return {
        label: 'Empty evidence — 0 chunks',
        chunks: [],
        question: 'Explain distributed consensus algorithms.',
        options: {},
        metadata: { expectedContextLength: '0', expectedSources: 0, emptyExpected: true }
      };
    }

    case 'CTX-08': {
      // Long individual chunks: 3 chunks each ~4,000 chars → 12,000 chars total; may hit budget
      return {
        label: 'Long individual chunks — 3 chunks, ~4,000 chars each',
        chunks: Array.from({ length: 3 }, (_, i) => makeContextChunk(i, { targetLength: 4000 })),
        question: 'Give a comprehensive overview of memory management subsystems.',
        options: {},
        metadata: { expectedContextLength: '<=12000', expectedSources: '<=3', mayTruncate: true }
      };
    }

    default:
      throw new Error(`Unknown scenario ID: ${scenarioId}`);
  }
}

// ── Correctness Verification ─────────────────────────────────────────────────

/**
 * Validates the output of buildRAGContext() for a given scenario.
 * @param {string} scenarioId
 * @param {Object} fixture
 * @param {Object} output - Return value of buildRAGContext()
 * @returns {Object} Verification result
 */
function verifyContextOutput(scenarioId, fixture, output) {
  const { contextText, sourceMap, sources, totalChars } = output;
  const checks = [];

  // 1. Budget enforcement: contextText.length ≤ DEFAULT_MAX_CONTEXT_CHARS
  checks.push({
    check: 'Context length within budget',
    pass: contextText.length <= DEFAULT_MAX_CONTEXT_CHARS,
    details: `contextText.length=${contextText.length}, budget=${DEFAULT_MAX_CONTEXT_CHARS}`
  });

  // 2. totalChars matches actual contextText.length accounting for '\n\n---\n\n' separator (7 chars per boundary)
  const expectedJoinedLength = sources.length > 0 ? totalChars + (sources.length - 1) * 7 : 0;
  checks.push({
    check: 'totalChars consistent with contextText',
    pass: Math.abs(expectedJoinedLength - contextText.length) <= 5 || (contextText.length === 0 && totalChars === 0),
    details: `totalChars=${totalChars}, expectedJoinedLength=${expectedJoinedLength}, contextText.length=${contextText.length}`
  });

  // 3. sourceMap and sources array have same size
  checks.push({
    check: 'sourceMap and sources array sizes match',
    pass: sourceMap.size === sources.length,
    details: `sourceMap.size=${sourceMap.size}, sources.length=${sources.length}`
  });

  // 4. SOURCE identifiers are sequential starting from SOURCE_1
  if (sources.length > 0) {
    const allSequential = sources.every((s, i) => s.sourceId === `SOURCE_${i + 1}`);
    checks.push({
      check: 'SOURCE identifiers are sequential (SOURCE_1, SOURCE_2, ...)',
      pass: allSequential,
      details: `First 3: ${sources.slice(0, 3).map(s => s.sourceId).join(', ')}`
    });
  }

  // Scenario-specific checks
  switch (scenarioId) {
    case 'CTX-04':
      checks.push({
        check: 'Over-budget: fewer than 20 sources returned',
        pass: sources.length < 20,
        details: `sources.length=${sources.length} (expected <20 due to 12,000 char budget)`
      });
      break;

    case 'CTX-06':
      checks.push({
        check: 'Deduplication: exactly 5 sources from 10 input chunks (5 unique)',
        pass: sources.length === 5,
        details: `sources.length=${sources.length} (expected 5 after deduplication)`
      });
      break;

    case 'CTX-07':
      checks.push({
        check: 'Empty evidence: contextText is empty string',
        pass: contextText === '',
        details: `contextText="${contextText.slice(0, 50)}"`
      });
      checks.push({
        check: 'Empty evidence: 0 sources',
        pass: sources.length === 0,
        details: `sources.length=${sources.length}`
      });
      break;

    case 'CTX-08':
      checks.push({
        check: 'Long chunks: at least 1 source included (always include first chunk)',
        pass: sources.length >= 1,
        details: `sources.length=${sources.length}`
      });
      break;

    default:
      break;
  }

  return {
    scenarioId,
    allPassed: checks.every(c => c.pass),
    checks
  };
}

// ── Scenario Runner ──────────────────────────────────────────────────────────

/**
 * Runs a timed benchmark for a single context scenario.
 * @param {string} scenarioId
 * @param {Object} fixture
 * @param {Object} options
 * @returns {Object}
 */
function runContextScenario(scenarioId, fixture, options = {}) {
  const { iterations = 100, warmup = 2 } = options;
  const { chunks, question, options: ctxOptions } = fixture;

  // Cold start
  const coldStartT = Date.now();
  const coldOutput = buildRAGContext(chunks, question, ctxOptions);
  const coldStartMs = Date.now() - coldStartT;

  // Warm-up
  for (let i = 0; i < warmup; i++) {
    buildRAGContext(chunks, question, ctxOptions);
  }

  // Benchmark
  const samples = [];
  const memBefore = getMemorySnapshot();
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now ? performance.now() : Date.now();
    buildRAGContext(chunks, question, ctxOptions);
    samples.push((performance.now ? performance.now() : Date.now()) - t0);
  }
  const memAfter = getMemorySnapshot();

  const stats = calculateStats(samples, { coldStartMs, warmupCount: warmup });

  // Verification on last cold output
  const verification = verifyContextOutput(scenarioId, fixture, coldOutput);

  return {
    scenarioId,
    label: fixture.label,
    mode: 'A — Offline (in-memory fixture)',
    inputChunkCount: chunks.length,
    outputSourceCount: coldOutput.sources.length,
    outputContextLength: coldOutput.contextText.length,
    outputTotalChars: coldOutput.totalChars,
    budgetLimit: DEFAULT_MAX_CONTEXT_CHARS,
    budgetUtilizationPct: parseFloat(((coldOutput.contextText.length / DEFAULT_MAX_CONTEXT_CHARS) * 100).toFixed(1)),
    iterations,
    warmupCount: warmup,
    coldStartMs,
    stats,
    memoryDeltaMb: parseFloat(((memAfter.heapUsedMb - memBefore.heapUsedMb)).toFixed(3)),
    metadata: fixture.metadata,
    verification
  };
}

// ── Main Benchmark Function ──────────────────────────────────────────────────

/**
 * Runs all context construction benchmark scenarios.
 * @param {Object} options
 * @param {boolean} [options.verbose=false]
 * @returns {Object} Full benchmark result object
 */
function runContextBenchmark(options = {}) {
  const { verbose = false } = options;
  const startTime = Date.now();

  if (verbose) {
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║   Milestone 8.5.4 — Context Construction Benchmark          ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');
  }

  const env = getEnvironmentInfo();
  const scenarioIds = ['CTX-01', 'CTX-02', 'CTX-03', 'CTX-04', 'CTX-05', 'CTX-06', 'CTX-07', 'CTX-08'];
  const results = [];

  for (const scenarioId of scenarioIds) {
    if (verbose) {
      process.stdout.write(`  Running ${scenarioId}... `);
    }

    const fixture = buildScenarioFixture(scenarioId);
    const result = runContextScenario(scenarioId, fixture, { iterations: 100, warmup: 2 });
    results.push(result);

    if (verbose) {
      const passStr = result.verification.allPassed ? '✓' : '✗';
      console.log(`${passStr}  mean=${result.stats.meanMs.toFixed(3)}ms  sources=${result.outputSourceCount}  chars=${result.outputContextLength}/${DEFAULT_MAX_CONTEXT_CHARS}`);
    }
  }

  const totalDurationMs = Date.now() - startTime;
  const allPassed = results.every(r => r.verification.allPassed);
  const failedScenarios = results.filter(r => !r.verification.allPassed).map(r => r.scenarioId);

  if (verbose) {
    console.log(`\n  ${allPassed ? '✅' : '❌'} Context benchmark complete in ${totalDurationMs}ms`);
    console.log(`  Scenarios: ${results.length} | All verified: ${allPassed}`);
    if (failedScenarios.length > 0) {
      console.log(`  Failed: ${failedScenarios.join(', ')}`);
    }
    console.log();
  }

  return {
    benchmark: 'Milestone 8.5.4 — Context Construction Benchmark',
    generatedAt: new Date().toISOString(),
    totalDurationMs,
    environment: env,
    modeDescription: {
      A: 'Offline — in-memory synthetic chunk fixtures. buildRAGContext() is synchronous and requires no external services.'
    },
    productionConstants: {
      DEFAULT_MAX_CONTEXT_CHARS,
      dedupeKeyPattern: '${documentId}:${chunkIndex}:${text.slice(0,100)}',
      sourceIdPattern: 'SOURCE_${index}',
      blockFormat: '[SOURCE_X] (File: filename, Chunk #N, Page: N)\nContent:\n{text}'
    },
    scenarios: results,
    summary: {
      totalScenarios: results.length,
      allVerificationsPassed: allPassed,
      failedScenarios,
      minMeanMs: Math.min(...results.map(r => r.stats.meanMs)),
      maxMeanMs: Math.max(...results.map(r => r.stats.meanMs)),
      budgetEnforcementVerified: results.some(r => ['CTX-04', 'CTX-08'].includes(r.scenarioId) && r.outputContextLength <= DEFAULT_MAX_CONTEXT_CHARS),
      deduplicationVerified: results.find(r => r.scenarioId === 'CTX-06')?.verification.allPassed || false,
      emptyInputVerified: results.find(r => r.scenarioId === 'CTX-07')?.verification.allPassed || false
    }
  };
}

module.exports = { runContextBenchmark, buildScenarioFixture, verifyContextOutput };

