/**
 * Milestone 8.5.5 — Unified RAG Concurrency & Load Benchmark Runner
 * Proxy wrapper mapping to server/evaluation/phase4/performance/runRAGConcurrencyBenchmarks.js
 */

const runner = require('../../evaluation/phase4/performance/runRAGConcurrencyBenchmarks');

if (require.main === module) {
  runner.runAllConcurrencyBenchmarks().catch(err => {
    console.error('Benchmark execution failed:', err);
    process.exit(1);
  });
}

module.exports = runner;

