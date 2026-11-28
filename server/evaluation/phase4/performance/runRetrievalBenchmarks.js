/**
 * Milestone 8.5.4 — Retrieval & Context Benchmark Orchestrator
 *
 * Coordinates execution of:
 *   1. retrievalBenchmark.js — Retrieval result processing & chunk resolution (RET-PROC-01 to RET-PROC-06)
 *   2. contextBenchmark.js — RAG context construction (CTX-01 to CTX-08)
 *
 * Writes results to:
 *   - server/evaluation/phase4/performance/reports/retrieval-benchmark.json
 *   - server/evaluation/phase4/performance/reports/context-benchmark.json
 *
 * Usage:
 *   node server/evaluation/phase4/performance/runRetrievalBenchmarks.js
 *   node server/evaluation/phase4/performance/runRetrievalBenchmarks.js --verbose
 *
 * @module runRetrievalBenchmarks
 */

'use strict';

const path = require('path');
const fs = require('fs');
const { runRetrievalBenchmark } = require('./retrievalBenchmark');
const { runContextBenchmark } = require('./contextBenchmark');

const REPORTS_DIR = path.resolve(__dirname, 'reports');

async function runAllBenchmarks() {
  const verbose = process.argv.includes('--verbose') || true;
  const startTime = Date.now();

  console.log('================================================================');
  console.log(' CareerPilot AI — Phase 4 Step 8: Milestone 8.5.4 Benchmark Harness');
  console.log(' Semantic Retrieval, Ranking & Context Assembly Benchmarks');
  console.log('================================================================');

  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }

  // ── 1. Retrieval Processing Benchmark ────────────────────────────────────
  console.log('\n[1/2] Running Retrieval Processing Benchmark...');
  const retrievalResults = await runRetrievalBenchmark({ verbose });
  const retrievalReportPath = path.join(REPORTS_DIR, 'retrieval-benchmark.json');
  fs.writeFileSync(retrievalReportPath, JSON.stringify(retrievalResults, null, 2), 'utf8');
  console.log(`  -> Saved report: ${retrievalReportPath}`);

  // ── 2. Context Construction Benchmark ────────────────────────────────────
  console.log('\n[2/2] Running Context Construction Benchmark...');
  const contextResults = runContextBenchmark({ verbose });
  const contextReportPath = path.join(REPORTS_DIR, 'context-benchmark.json');
  fs.writeFileSync(contextReportPath, JSON.stringify(contextResults, null, 2), 'utf8');
  console.log(`  -> Saved report: ${contextReportPath}`);

  // ── Summary ──────────────────────────────────────────────────────────────
  const totalElapsedMs = Date.now() - startTime;
  console.log('\n================================================================');
  console.log(' Benchmark Summary & Verification');
  console.log('================================================================');
  console.log(`  Retrieval Processing Scenarios : ${retrievalResults.scenarios.length} executed (Mode A)`);
  console.log(`  Tenant & Model Isolation Checks: ${retrievalResults.isolationVerifications.filter(v => v.pass).length}/${retrievalResults.isolationVerifications.length} passed`);
  console.log(`  Context Construction Scenarios : ${contextResults.scenarios.length} executed (Mode A)`);
  console.log(`  Context Verifications Passed   : ${contextResults.summary.allVerificationsPassed ? 'YES' : 'NO'}`);
  console.log(`  Mode B (MongoDB Live)          : ${retrievalResults.liveModeStatus.modeB_mongodb.status} (Offline)`);
  console.log(`  Mode C (Qdrant Live)           : ${retrievalResults.liveModeStatus.modeC_qdrant.status} (Offline)`);
  console.log(`  Total Execution Time           : ${totalElapsedMs}ms`);
  console.log('================================================================\n');

  return { retrievalResults, contextResults };
}

if (require.main === module) {
  runAllBenchmarks().catch(err => {
    console.error('Benchmark execution failed:', err);
    process.exit(1);
  });
}

module.exports = { runAllBenchmarks };

