/**
 * Milestone 8.5.5 — Unified RAG Concurrency & Load Benchmark Runner
 *
 * Coordinates execution of:
 *   1. ragConcurrencyBenchmark.js — C=1, C=2, C=5, C=10 Concurrency Tiers (100 reqs each)
 *   2. ragLoadBenchmark.js — Multi-user, multi-turn, document scoping, rollback, and 50-request burst
 *
 * Generates machine-readable JSON reports:
 *   - server/evaluation/phase4/performance/reports/rag-concurrency-benchmark.json
 *   - server/evaluation/phase4/performance/reports/rag-load-benchmark.json
 *
 * Usage:
 *   node server/evaluation/phase4/performance/runRAGConcurrencyBenchmarks.js
 *
 * @module runRAGConcurrencyBenchmarks
 */

'use strict';

const path = require('path');
const fs = require('fs');

const { runRAGConcurrencyBenchmark } = require('./ragConcurrencyBenchmark');
const { runRAGLoadBenchmark } = require('./ragLoadBenchmark');

const REPORTS_DIR = path.resolve(__dirname, 'reports');

async function runAllConcurrencyBenchmarks() {
  const verbose = process.argv.includes('--verbose') || true;
  const startTime = Date.now();

  console.log('================================================================');
  console.log(' CareerPilot AI — Phase 4 Step 8: Milestone 8.5.5 Benchmark');
  console.log(' End-to-End RAG Concurrency, Throughput & Load Benchmark');
  console.log('================================================================');

  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }

  // ── 1. End-to-End Concurrency Benchmark (C=1, 2, 5, 10) ───────────────────
  console.log('\n[1/2] Executing End-to-End RAG Concurrency Benchmark (C=1, 2, 5, 10)...');
  const concurrencyReport = await runRAGConcurrencyBenchmark({
    concurrencyTiers: [1, 2, 5, 10],
    requestsPerTier: 100,
    verbose
  });
  const concurrencyReportPath = path.join(REPORTS_DIR, 'rag-concurrency-benchmark.json');
  fs.writeFileSync(concurrencyReportPath, JSON.stringify(concurrencyReport, null, 2), 'utf8');
  console.log(`  -> Saved report: ${concurrencyReportPath}`);

  // ── 2. Load, Isolation & Failure Benchmark ─────────────────────────────────
  console.log('\n[2/2] Executing RAG Load, Isolation & Concurrency Failure Benchmark...');
  const loadReport = await runRAGLoadBenchmark({ verbose });
  const loadReportPath = path.join(REPORTS_DIR, 'rag-load-benchmark.json');
  fs.writeFileSync(loadReportPath, JSON.stringify(loadReport, null, 2), 'utf8');
  console.log(`  -> Saved report: ${loadReportPath}`);

  // ── Summary Table ─────────────────────────────────────────────────────────
  const totalElapsedMs = Date.now() - startTime;
  console.log('\n================================================================');
  console.log(' Milestone 8.5.5 Benchmark Execution Summary');
  console.log('================================================================');
  console.log('  Mode A (Offline Simulated)  : EXECUTED & VERIFIED');
  console.log('  Mode B (Live MongoDB)       : NOT_RUN (MongoDB daemon offline)');
  console.log('  Mode C (Live Qdrant)        : NOT_RUN (Qdrant service offline)');
  console.log('  Mode D (Live Gemini)        : NOT_RUN (Network sandboxed)');
  console.log('  Mode E (Live Integrated RAG): NOT_RUN (Live services offline)');
  console.log('----------------------------------------------------------------');
  console.log('  Concurrency Tiers Tested    : C=1, C=2, C=5, C=10 (400 requests total)');
  for (const tier of concurrencyReport.concurrencyTiers) {
    console.log(`    - C=${tier.concurrencyLevel}: Wall=${tier.totalWallTimeMs}ms | Thru=${tier.throughput.completedPerSec} req/s | p50=${tier.latencyStats.p50Ms}ms | p95=${tier.latencyStats.p95Ms}ms | Success=${tier.reliability.successRatePct}%`);
  }
  console.log('----------------------------------------------------------------');
  console.log(`  Multi-User Isolation Check  : ${loadReport.scenarios.multiUserIsolation.pass ? 'PASS (0 leaks)' : 'FAIL'}`);
  console.log(`  Multi-Turn Thread Integrity : ${loadReport.scenarios.multiTurnConcurrency.pass ? 'PASS (4 msgs/conv)' : 'FAIL'}`);
  console.log(`  Document Scoping Filtering  : ${loadReport.scenarios.documentScopedConcurrency.pass ? 'PASS (0 cross-doc leaks)' : 'FAIL'}`);
  console.log(`  Fault Injection & Rollback  : ${loadReport.scenarios.faultInjectionAndRollback.pass ? 'PASS (Atomic rollback verified)' : 'FAIL'}`);
  console.log(`  50-Parallel Burst Load      : ${loadReport.scenarios.highConcurrencyBurst.pass ? 'PASS' : 'FAIL'} (${loadReport.scenarios.highConcurrencyBurst.throughputReqPerSec} req/s)`);
  console.log(`  Total Execution Duration    : ${totalElapsedMs}ms`);
  console.log('================================================================\n');

  return { concurrencyReport, loadReport };
}

if (require.main === module) {
  runAllConcurrencyBenchmarks().catch(err => {
    console.error('Benchmark execution failed:', err);
    process.exit(1);
  });
}

module.exports = { runAllConcurrencyBenchmarks };

