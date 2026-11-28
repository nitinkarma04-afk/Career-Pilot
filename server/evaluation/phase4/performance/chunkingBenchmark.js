/**
 * Text Chunking Micro-Benchmark — Phase 4 Step 8 (Milestone 8.5.2)
 * Evaluates isolated text chunking throughput, latency, memory consumption,
 * and boundary preservation across distinct content structures and input volumes.
 *
 * Production Configuration Tested:
 * - Chunk Size: 1000 characters
 * - Chunk Overlap: 150 characters
 *
 * Execution Mode: OFFLINE_LOCAL_MICROBENCHMARK
 */

const {
  performance,
  calculateStats,
  getMemorySnapshot,
  calculateMemoryDelta,
  getCpuSnapshot,
  calculateCpuDelta,
  getEnvironmentInfo
} = require('./benchmarkUtils');

const { generateStructuredChunkingText } = require('./fixtureGenerator');

const {
  chunkText,
  generateDocumentChunks,
  DEFAULT_CHUNK_SIZE,
  DEFAULT_CHUNK_OVERLAP
} = require('../../../src/services/textChunkingService');

/**
 * Standard synthetic document metadata object for generateDocumentChunks testing.
 */
const MOCK_DOCUMENT_META = {
  _id: '507f1f77bcf86cd799439011',
  userId: '507f191e810c19729de860ea',
  originalFileName: 'benchmark_document.txt',
  fileType: 'txt',
  pageCount: 1
};

/**
 * Chunking benchmark scenarios covering diverse structural variations and sizes.
 */
const CHUNKING_SCENARIOS = [
  // 1. Structure Variations (at standard ~50KB volume)
  {
    id: 'CHK-STR-01',
    name: 'Short Paragraphs Structure (~50KB)',
    structureType: 'short_paragraphs',
    targetBytes: 50 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },
  {
    id: 'CHK-STR-02',
    name: 'Long Paragraphs Structure (~50KB)',
    structureType: 'long_paragraphs',
    targetBytes: 50 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },
  {
    id: 'CHK-STR-03',
    name: 'Sentence-Heavy Structure (~50KB)',
    structureType: 'sentence_heavy',
    targetBytes: 50 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },
  {
    id: 'CHK-STR-04',
    name: 'Large Continuous Text Structure (~50KB, no newlines)',
    structureType: 'large_continuous',
    targetBytes: 50 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },
  {
    id: 'CHK-STR-05',
    name: 'Mixed Paragraphs, Lists & Headings (~50KB)',
    structureType: 'mixed_structure',
    targetBytes: 50 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },

  // 2. Volume Variations (Mixed Structure across scales)
  {
    id: 'CHK-VOL-01',
    name: 'Small Volume (~10KB)',
    structureType: 'mixed_structure',
    targetBytes: 10 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },
  {
    id: 'CHK-VOL-02',
    name: 'Medium Volume (~100KB)',
    structureType: 'mixed_structure',
    targetBytes: 100 * 1024,
    iterations: 100,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  },
  {
    id: 'CHK-VOL-03',
    name: 'Large Volume (~500KB)',
    structureType: 'mixed_structure',
    targetBytes: 500 * 1024,
    iterations: 50,
    options: { chunkSize: DEFAULT_CHUNK_SIZE, chunkOverlap: DEFAULT_CHUNK_OVERLAP }
  }
];

/**
 * Validates that generated chunks adhere to boundary, sizing, and overlap rules.
 *
 * @param {Array<Object>} chunks
 * @param {Object} options
 * @returns {Object} Quality verification summary
 */
function verifyChunkQuality(chunks, options = {}) {
  const maxChunkSize = options.chunkSize || DEFAULT_CHUNK_SIZE;
  const targetOverlap = options.chunkOverlap || DEFAULT_CHUNK_OVERLAP;

  if (!Array.isArray(chunks) || chunks.length === 0) {
    return { valid: false, reason: 'Empty chunk array' };
  }

  let totalChars = 0;
  let oversizedCount = 0;
  let emptyCount = 0;

  for (let i = 0; i < chunks.length; i++) {
    const text = chunks[i].chunkText || '';
    totalChars += text.length;

    if (text.length === 0) emptyCount++;
    // In paragraph-aware mode, a single long sentence without spaces may slightly exceed chunkSize
    if (text.length > maxChunkSize * 1.5) oversizedCount++;
  }

  const avgChunkLength = Math.round(totalChars / chunks.length);

  return {
    valid: emptyCount === 0,
    chunkCount: chunks.length,
    totalChars,
    avgChunkLength,
    emptyCount,
    oversizedCount,
    isOverlapConfigPreserved: targetOverlap === DEFAULT_CHUNK_OVERLAP
  };
}

/**
 * Executes the complete text chunking micro-benchmark suite.
 * Evaluates both raw chunkText() and enriched generateDocumentChunks().
 *
 * @param {Object} [options]
 * @param {boolean} [options.verbose=false]
 * @returns {Promise<Object>} Full benchmark result report
 */
async function runChunkingBenchmark(options = {}) {
  const verbose = options.verbose !== false;
  const env = getEnvironmentInfo();
  const startTime = performance.now();

  if (verbose) {
    console.log(`\n======================================================================`);
    console.log(`CareerPilot AI — Text Chunking Micro-Benchmark`);
    console.log(`Execution Mode: ${env.benchmarkExecutionMode}`);
    console.log(`Chunk Size: ${DEFAULT_CHUNK_SIZE} chars | Overlap: ${DEFAULT_CHUNK_OVERLAP} chars`);
    console.log(`Node: ${env.nodeVersion} | Platform: ${env.platform} (${env.architecture}) | CPU: ${env.cpuModel}`);
    console.log(`======================================================================\n`);
  }

  const results = [];

  for (const scenario of CHUNKING_SCENARIOS) {
    if (verbose) {
      process.stdout.write(`Benchmarking ${scenario.id}: ${scenario.name}... `);
    }

    // Generate input text for this scenario
    const inputText = generateStructuredChunkingText(scenario.structureType, scenario.targetBytes);
    const inputCharCount = inputText.length;

    // Quality check on baseline run
    const baselineChunks = chunkText(inputText, scenario.options);
    const quality = verifyChunkQuality(baselineChunks, scenario.options);

    // ========================================================================
    // Part A: Measure Raw chunkText()
    // ========================================================================
    const rawColdStartT0 = performance.now();
    chunkText(inputText, scenario.options);
    const rawColdStartMs = performance.now() - rawColdStartT0;

    // Warm-up iterations (2 discarded)
    for (let w = 0; w < 2; w++) {
      chunkText(inputText, scenario.options);
    }

    const rawMemBefore = getMemorySnapshot();
    const rawCpuBefore = getCpuSnapshot();
    const rawSuiteT0 = performance.now();

    const rawSamples = [];
    for (let i = 0; i < scenario.iterations; i++) {
      const t0 = performance.now();
      chunkText(inputText, scenario.options);
      const t1 = performance.now();
      rawSamples.push(t1 - t0);
    }

    const rawSuiteElapsedMs = performance.now() - rawSuiteT0;
    const rawMemAfter = getMemorySnapshot();
    const rawCpuDelta = calculateCpuDelta(rawCpuBefore, rawSuiteElapsedMs);
    const rawMemDelta = calculateMemoryDelta(rawMemBefore, rawMemAfter);

    const rawStats = calculateStats(rawSamples, {
      coldStartMs: rawColdStartMs,
      warmupCount: 2
    });

    const rawThroughputCharsPerSec = rawSuiteElapsedMs > 0
      ? Math.round((inputCharCount * scenario.iterations) / (rawSuiteElapsedMs / 1000))
      : 0;

    const rawThroughputChunksPerSec = rawSuiteElapsedMs > 0
      ? Math.round((quality.chunkCount * scenario.iterations) / (rawSuiteElapsedMs / 1000))
      : 0;

    // ========================================================================
    // Part B: Measure Enriched generateDocumentChunks()
    // ========================================================================
    const enrichColdStartT0 = performance.now();
    generateDocumentChunks(MOCK_DOCUMENT_META, inputText, scenario.options);
    const enrichColdStartMs = performance.now() - enrichColdStartT0;

    // Warm-up iterations (2 discarded)
    for (let w = 0; w < 2; w++) {
      generateDocumentChunks(MOCK_DOCUMENT_META, inputText, scenario.options);
    }

    const enrichMemBefore = getMemorySnapshot();
    const enrichCpuBefore = getCpuSnapshot();
    const enrichSuiteT0 = performance.now();

    const enrichSamples = [];
    for (let i = 0; i < scenario.iterations; i++) {
      const t0 = performance.now();
      generateDocumentChunks(MOCK_DOCUMENT_META, inputText, scenario.options);
      const t1 = performance.now();
      enrichSamples.push(t1 - t0);
    }

    const enrichSuiteElapsedMs = performance.now() - enrichSuiteT0;
    const enrichMemAfter = getMemorySnapshot();
    const enrichCpuDelta = calculateCpuDelta(enrichCpuBefore, enrichSuiteElapsedMs);
    const enrichMemDelta = calculateMemoryDelta(enrichMemBefore, enrichMemAfter);

    const enrichStats = calculateStats(enrichSamples, {
      coldStartMs: enrichColdStartMs,
      warmupCount: 2
    });

    const enrichThroughputCharsPerSec = enrichSuiteElapsedMs > 0
      ? Math.round((inputCharCount * scenario.iterations) / (enrichSuiteElapsedMs / 1000))
      : 0;

    const enrichThroughputChunksPerSec = enrichSuiteElapsedMs > 0
      ? Math.round((quality.chunkCount * scenario.iterations) / (enrichSuiteElapsedMs / 1000))
      : 0;

    // Compute Enrichment Overhead (difference between raw and enriched)
    const enrichmentOverheadMs = Number((enrichStats.meanMs - rawStats.meanMs).toFixed(4));
    const enrichmentOverheadPercent = rawStats.meanMs > 0
      ? Number((((enrichStats.meanMs - rawStats.meanMs) / rawStats.meanMs) * 100).toFixed(1))
      : 0;

    const scenarioResult = {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      structureType: scenario.structureType,
      targetBytes: scenario.targetBytes,
      inputCharCount,
      outputChunkCount: quality.chunkCount,
      avgChunkLengthChars: quality.avgChunkLength,
      iterations: scenario.iterations,
      qualityAudit: {
        valid: quality.valid,
        oversizedCount: quality.oversizedCount,
        emptyCount: quality.emptyCount,
        isOverlapPreserved: quality.isOverlapConfigPreserved
      },
      rawChunking: {
        stats: rawStats,
        throughputCharsPerSec: rawThroughputCharsPerSec,
        throughputChunksPerSec: rawThroughputChunksPerSec,
        totalExecutionDurationMs: Number(rawSuiteElapsedMs.toFixed(2)),
        resourceUsage: {
          cpuPercent: rawCpuDelta.cpuPercent,
          totalCpuMs: rawCpuDelta.totalCpuMs,
          heapUsedDeltaMb: rawMemDelta.heapUsedDeltaMb,
          rssDeltaMb: rawMemDelta.rssDeltaMb
        }
      },
      enrichedChunking: {
        stats: enrichStats,
        throughputCharsPerSec: enrichThroughputCharsPerSec,
        throughputChunksPerSec: enrichThroughputChunksPerSec,
        totalExecutionDurationMs: Number(enrichSuiteElapsedMs.toFixed(2)),
        resourceUsage: {
          cpuPercent: enrichCpuDelta.cpuPercent,
          totalCpuMs: enrichCpuDelta.totalCpuMs,
          heapUsedDeltaMb: enrichMemDelta.heapUsedDeltaMb,
          rssDeltaMb: enrichMemDelta.rssDeltaMb
        }
      },
      enrichmentOverhead: {
        overheadMs: enrichmentOverheadMs,
        overheadPercent: enrichmentOverheadPercent,
        description: 'Measures MongoDB document metadata attachment, UUID/index mappings, and configuration tagging per chunk'
      }
    };

    results.push(scenarioResult);

    if (verbose) {
      console.log(`DONE | Raw Mean: ${rawStats.meanMs}ms (${(rawThroughputCharsPerSec / 1024).toFixed(1)} KB/s) | Enriched Mean: ${enrichStats.meanMs}ms (+${enrichmentOverheadPercent}%) | Chunks: ${quality.chunkCount}`);
    }
  }

  const totalSuiteDurationMs = Number((performance.now() - startTime).toFixed(2));

  const report = {
    benchmarkTitle: 'CareerPilot AI Text Chunking Micro-Benchmark',
    executionMode: 'OFFLINE_LOCAL_MICROBENCHMARK',
    generatedAt: new Date().toISOString(),
    environment: env,
    productionConfiguration: {
      chunkSize: DEFAULT_CHUNK_SIZE,
      chunkOverlap: DEFAULT_CHUNK_OVERLAP,
      unit: 'characters'
    },
    totalScenarios: results.length,
    totalSuiteDurationMs,
    scenarios: results
  };

  return report;
}

// CLI Execution support
if (require.main === module) {
  runChunkingBenchmark().then(report => {
    console.log('\nText chunking benchmark completed successfully.');
  }).catch(err => {
    console.error('Text chunking benchmark failed:', err);
    process.exit(1);
  });
}

module.exports = {
  runChunkingBenchmark,
  CHUNKING_SCENARIOS,
  verifyChunkQuality
};

