/**
 * Micro-Benchmark Runner Orchestrator — Phase 4 Step 8 (Milestone 8.5.2)
 * Orchestrates both document extraction and text chunking benchmarks,
 * saves machine-readable JSON reports, and prints summary comparisons.
 *
 * Execution Mode: OFFLINE_LOCAL_MICROBENCHMARK
 */

const fs = require('fs');
const path = require('path');
const { runDocumentExtractionBenchmark } = require('./documentExtractionBenchmark');
const { runChunkingBenchmark } = require('./chunkingBenchmark');

const REPORTS_DIR = path.resolve(__dirname, 'reports');

async function runAllMicroBenchmarks(options = {}) {
  const verbose = options.verbose !== false;
  const startT0 = Date.now();

  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }

  console.log(`\n======================================================================`);
  console.log(`CareerPilot AI — Milestone 8.5.2 Micro-Benchmark Suite`);
  console.log(`Mode: OFFLINE_LOCAL_MICROBENCHMARK`);
  console.log(`Reports Target: ${REPORTS_DIR}`);
  console.log(`======================================================================\n`);

  // 1. Run Document Extraction Benchmark
  console.log('--- 1. Executing Document Extraction Benchmarks (PDF, DOCX, TXT) ---');
  const extractionReport = await runDocumentExtractionBenchmark({ verbose });
  const extractionPath = path.join(REPORTS_DIR, 'document-extraction-benchmark.json');
  fs.writeFileSync(extractionPath, JSON.stringify(extractionReport, null, 2), 'utf-8');
  console.log(`Saved extraction report to: ${extractionPath}\n`);

  // 2. Run Text Chunking Benchmark
  console.log('--- 2. Executing Text Chunking Benchmarks (Structures & Volumes) ---');
  const chunkingReport = await runChunkingBenchmark({ verbose });
  const chunkingPath = path.join(REPORTS_DIR, 'chunking-benchmark.json');
  fs.writeFileSync(chunkingPath, JSON.stringify(chunkingReport, null, 2), 'utf-8');
  console.log(`Saved chunking report to: ${chunkingPath}\n`);

  const totalDurationSec = ((Date.now() - startT0) / 1000).toFixed(2);

  console.log(`======================================================================`);
  console.log(`Micro-Benchmark Suite Complete in ${totalDurationSec}s!`);
  console.log(`- Document Extraction Scenarios: ${extractionReport.totalScenarios}`);
  console.log(`- Text Chunking Scenarios: ${chunkingReport.totalScenarios}`);
  console.log(`======================================================================\n`);

  return {
    extractionReport,
    chunkingReport,
    totalDurationSec
  };
}

if (require.main === module) {
  runAllMicroBenchmarks().then(() => {
    process.exit(0);
  }).catch(err => {
    console.error('Micro-benchmark runner failed:', err);
    process.exit(1);
  });
}

module.exports = {
  runAllMicroBenchmarks
};

