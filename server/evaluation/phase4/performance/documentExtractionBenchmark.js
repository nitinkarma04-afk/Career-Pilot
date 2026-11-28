/**
 * Document Extraction Micro-Benchmark — Phase 4 Step 8 (Milestone 8.5.2)
 * Evaluates isolated text extraction latency, throughput, and memory consumption
 * across PDF (pdf-parse v2), DOCX (mammoth), and TXT formats of varying sizes.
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

const {
  createSyntheticTxt,
  createSyntheticDocx,
  createSyntheticPdf
} = require('./fixtureGenerator');

const { extractDocumentText } = require('../../../src/services/documentExtractorService');

/**
 * Benchmark configuration for extraction scenarios.
 */
const EXTRACTION_SCENARIOS = [
  // TXT Scenarios
  {
    id: 'EXT-TXT-01',
    name: 'TXT Extraction (Small ~10KB)',
    format: 'txt',
    mimeType: 'text/plain',
    targetSizeLabel: '10 KB',
    iterations: 100,
    generateBuffer: () => createSyntheticTxt(10 * 1024)
  },
  {
    id: 'EXT-TXT-02',
    name: 'TXT Extraction (Medium ~100KB)',
    format: 'txt',
    mimeType: 'text/plain',
    targetSizeLabel: '100 KB',
    iterations: 100,
    generateBuffer: () => createSyntheticTxt(100 * 1024)
  },
  {
    id: 'EXT-TXT-03',
    name: 'TXT Extraction (Large ~500KB)',
    format: 'txt',
    mimeType: 'text/plain',
    targetSizeLabel: '500 KB',
    iterations: 50,
    generateBuffer: () => createSyntheticTxt(500 * 1024)
  },

  // DOCX Scenarios
  {
    id: 'EXT-DOCX-01',
    name: 'DOCX Extraction (Small ~10KB)',
    format: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    targetSizeLabel: '10 KB',
    iterations: 100,
    generateBuffer: () => createSyntheticDocx(10 * 1024)
  },
  {
    id: 'EXT-DOCX-02',
    name: 'DOCX Extraction (Medium ~100KB)',
    format: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    targetSizeLabel: '100 KB',
    iterations: 50,
    generateBuffer: () => createSyntheticDocx(100 * 1024)
  },
  {
    id: 'EXT-DOCX-03',
    name: 'DOCX Extraction (Large ~500KB)',
    format: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    targetSizeLabel: '500 KB',
    iterations: 30,
    generateBuffer: () => createSyntheticDocx(500 * 1024)
  },

  // PDF Scenarios
  {
    id: 'EXT-PDF-01',
    name: 'PDF Extraction (Small 5 Pages)',
    format: 'pdf',
    mimeType: 'application/pdf',
    targetSizeLabel: '5 Pages (~10KB text)',
    iterations: 100,
    generateBuffer: () => createSyntheticPdf(5)
  },
  {
    id: 'EXT-PDF-02',
    name: 'PDF Extraction (Medium 25 Pages)',
    format: 'pdf',
    mimeType: 'application/pdf',
    targetSizeLabel: '25 Pages (~50KB text)',
    iterations: 40,
    generateBuffer: () => createSyntheticPdf(25)
  },
  {
    id: 'EXT-PDF-03',
    name: 'PDF Extraction (Large 100 Pages)',
    format: 'pdf',
    mimeType: 'application/pdf',
    targetSizeLabel: '100 Pages (~200KB text)',
    iterations: 30,
    generateBuffer: () => createSyntheticPdf(100)
  }
];

/**
 * Executes the complete document extraction micro-benchmark suite.
 *
 * @param {Object} [options]
 * @param {boolean} [options.verbose=false]
 * @returns {Promise<Object>} Full benchmark result report
 */
async function runDocumentExtractionBenchmark(options = {}) {
  const verbose = options.verbose !== false;
  const env = getEnvironmentInfo();
  const startTime = performance.now();

  if (verbose) {
    console.log(`\n======================================================================`);
    console.log(`CareerPilot AI — Document Extraction Micro-Benchmark`);
    console.log(`Execution Mode: ${env.benchmarkExecutionMode}`);
    console.log(`Node: ${env.nodeVersion} | Platform: ${env.platform} (${env.architecture}) | CPU: ${env.cpuModel}`);
    console.log(`======================================================================\n`);
  }

  const results = [];

  for (const scenario of EXTRACTION_SCENARIOS) {
    if (verbose) {
      process.stdout.write(`Benchmarking ${scenario.id}: ${scenario.name}... `);
    }

    // 1. Generate buffer & verify extraction metadata
    const buffer = scenario.generateBuffer();
    const originalName = `benchmark_sample.${scenario.format}`;
    const initialExtraction = await extractDocumentText({
      buffer,
      originalName,
      mimeType: scenario.mimeType
    });

    const fileSizeBytes = buffer.length;
    const extractedChars = initialExtraction.text.length;
    const wordCount = initialExtraction.wordCount;
    const pageCount = initialExtraction.pageCount;
    const paragraphCount = initialExtraction.paragraphCount;

    // 2. Measure isolated Cold Start
    const coldStartT0 = performance.now();
    await extractDocumentText({ buffer, originalName, mimeType: scenario.mimeType });
    const coldStartMs = performance.now() - coldStartT0;

    // 3. Perform 2 Warm-up Iterations (Discarded)
    for (let w = 0; w < 2; w++) {
      await extractDocumentText({ buffer, originalName, mimeType: scenario.mimeType });
    }

    // 4. Memory & CPU Snapshot Before
    const memBefore = getMemorySnapshot();
    const cpuBefore = getCpuSnapshot();
    const suiteT0 = performance.now();

    // 5. Execute N Measured Iterations
    const samples = [];
    for (let i = 0; i < scenario.iterations; i++) {
      const t0 = performance.now();
      await extractDocumentText({ buffer, originalName, mimeType: scenario.mimeType });
      const t1 = performance.now();
      samples.push(t1 - t0);
    }

    const suiteElapsedMs = performance.now() - suiteT0;
    const memAfter = getMemorySnapshot();
    const cpuDelta = calculateCpuDelta(cpuBefore, suiteElapsedMs);
    const memDelta = calculateMemoryDelta(memBefore, memAfter);

    // 6. Compute Comprehensive Statistics
    const stats = calculateStats(samples, { coldStartMs, warmupCount: 2 });
    const throughputCharsPerSec = suiteElapsedMs > 0
      ? Math.round((extractedChars * scenario.iterations) / (suiteElapsedMs / 1000))
      : 0;

    const scenarioResult = {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      format: scenario.format,
      targetSize: scenario.targetSizeLabel,
      fileSizeBytes,
      extractedCharacterCount: extractedChars,
      extractedWordCount: wordCount,
      extractedPageCount: pageCount,
      extractedParagraphCount: paragraphCount,
      iterations: scenario.iterations,
      stats,
      throughputCharsPerSec,
      totalExecutionDurationMs: Number(suiteElapsedMs.toFixed(2)),
      resourceUsage: {
        cpuPercent: cpuDelta.cpuPercent,
        totalCpuMs: cpuDelta.totalCpuMs,
        heapUsedDeltaMb: memDelta.heapUsedDeltaMb,
        rssDeltaMb: memDelta.rssDeltaMb,
        memoryNote: 'Memory deltas reflect V8 heap snapshots before and after the iteration loop, not continuous peak allocation.'
      }
    };

    results.push(scenarioResult);

    if (verbose) {
      console.log(`DONE in ${suiteElapsedMs.toFixed(1)}ms | Mean: ${stats.meanMs}ms | Median: ${stats.medianMs}ms | Throughput: ${(throughputCharsPerSec / 1024).toFixed(1)} KB/s`);
    }
  }

  const totalSuiteDurationMs = Number((performance.now() - startTime).toFixed(2));

  const report = {
    benchmarkTitle: 'CareerPilot AI Document Extraction Micro-Benchmark',
    executionMode: 'OFFLINE_LOCAL_MICROBENCHMARK',
    generatedAt: new Date().toISOString(),
    environment: env,
    totalScenarios: results.length,
    totalSuiteDurationMs,
    scenarios: results
  };

  return report;
}

// CLI Execution support
if (require.main === module) {
  runDocumentExtractionBenchmark().then(report => {
    console.log('\nBenchmark execution completed successfully.');
  }).catch(err => {
    console.error('Benchmark execution failed:', err);
    process.exit(1);
  });
}

module.exports = {
  runDocumentExtractionBenchmark,
  EXTRACTION_SCENARIOS
};

