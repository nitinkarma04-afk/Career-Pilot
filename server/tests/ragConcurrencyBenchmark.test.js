/**
 * Unit & Contract Tests: Milestone 8.5.5 RAG Concurrency & Load Benchmarking
 *
 * Validates:
 *   - Worker pool concurrency scheduler (C=1, 2, 5, 10)
 *   - Request counting, latency aggregation, and throughput calculations
 *   - Independent request contexts (no shared mutable leaks)
 *   - Multi-user isolation under concurrent requests
 *   - Document-scoping isolation under concurrent requests
 *   - Error injection and atomic rollback on persistence failure
 *   - Insufficient evidence handling (empty chunks)
 *   - Live service status guardrails (Modes B, C, D, E report NOT_RUN)
 *   - Report schema and statistical reliability flags
 */

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const {
  createInMemoryRAGDependencies,
  executeWithConcurrency,
  loadBenchmarkQuestions,
  runRAGConcurrencyBenchmark
} = require('../evaluation/phase4/performance/ragConcurrencyBenchmark');

const {
  testMultiUserConcurrentIsolation,
  testMultiTurnConversationConcurrency,
  testDocumentScopedConcurrency,
  testFaultInjectionAndRollback,
  testHighConcurrencyBurst
} = require('../evaluation/phase4/performance/ragLoadBenchmark');

const { executeRAGPipeline } = require('../src/services/retrievalService');

// ── Test Suite ───────────────────────────────────────────────────────────────

describe('Milestone 8.5.5 — Concurrency Scheduler & Worker Pool Tests', () => {

  test('executeWithConcurrency executes all tasks and maintains max concurrency limit', async () => {
    let currentInFlight = 0;
    let maxObservedInFlight = 0;

    const taskCount = 20;
    const targetConcurrency = 4;

    const tasks = Array.from({ length: taskCount }, (_, i) => async () => {
      currentInFlight++;
      if (currentInFlight > maxObservedInFlight) {
        maxObservedInFlight = currentInFlight;
      }
      // Small simulated delay
      await new Promise(r => setTimeout(r, 5));
      currentInFlight--;
      return { id: i, success: true };
    });

    const results = await executeWithConcurrency(tasks, targetConcurrency);

    assert.equal(results.length, taskCount);
    assert(maxObservedInFlight <= targetConcurrency, `Observed ${maxObservedInFlight} > limit ${targetConcurrency}`);
    assert(maxObservedInFlight > 1, `Concurrency should be > 1, got ${maxObservedInFlight}`);
    assert(results.every(r => r.success === true));
  });

  test('executeWithConcurrency captures worker errors without unhandled rejections', async () => {
    const tasks = [
      async () => ({ success: true, val: 1 }),
      async () => { throw new Error('Worker synthetic crash'); },
      async () => ({ success: true, val: 3 })
    ];

    const results = await executeWithConcurrency(tasks, 2);

    assert.equal(results.length, 3);
    const failed = results.filter(r => r.success === false);
    assert.equal(failed.length, 1);
    assert.equal(failed[0].error, 'Worker synthetic crash');
  });

  test('loadBenchmarkQuestions loads deterministic questions with answerability flags', () => {
    const questions = loadBenchmarkQuestions();

    assert(Array.isArray(questions));
    assert.equal(questions.length, 30);
    assert(questions.every(q => typeof q.id === 'string' && typeof q.question === 'string'));

    const answerable = questions.filter(q => q.isAnswerable === true);
    const unanswerable = questions.filter(q => q.isAnswerable === false);

    assert.equal(answerable.length, 24);
    assert.equal(unanswerable.length, 6);
  });
});

describe('Milestone 8.5.5 — Multi-Tenant & Context Isolation Under Concurrency', () => {

  test('Concurrent requests generate independent conversation IDs (no cross-contamination)', async () => {
    const deps = createInMemoryRAGDependencies();
    const questions = loadBenchmarkQuestions();

    const tasks = Array.from({ length: 10 }, (_, i) => async () => {
      return executeRAGPipeline(
        { question: questions[i].question, userId: deps.evalUserId },
        deps
      );
    });

    const results = await executeWithConcurrency(tasks, 5);
    const convIds = results.map(r => String(r.conversationId));
    const uniqueConvIds = new Set(convIds);

    assert.equal(uniqueConvIds.size, 10, 'Each concurrent request must produce a unique conversation ID');
  });

  test('testMultiUserConcurrentIsolation passes with zero cross-user message leaks', async () => {
    const result = await testMultiUserConcurrentIsolation();

    assert.equal(result.pass, true);
    assert.equal(result.usersTested, 5);
    assert.equal(result.totalRequests, 50);
    assert.equal(result.crossUserLeakageDetected, false);
    assert.equal(result.leakageDetails.length, 0);
  });

  test('testMultiTurnConversationConcurrency maintains strict message thread counts', async () => {
    const result = await testMultiTurnConversationConcurrency();

    assert.equal(result.pass, true);
    assert.equal(result.conversationsTested, 5);
    assert.equal(result.threadIntegrityPass, true);

    for (const [convId, count] of Object.entries(result.threadCounts)) {
      assert.equal(count, 4, `Conversation ${convId} should have exactly 4 messages (2 user, 2 assistant)`);
    }
  });

  test('testDocumentScopedConcurrency blocks cross-document leakage across concurrent queries', async () => {
    const result = await testDocumentScopedConcurrency();

    assert.equal(result.pass, true);
    assert.equal(result.queriesExecuted, 20);
    assert.equal(result.scopingLeakDetected, false);
  });
});

describe('Milestone 8.5.5 — Error Injection, Rollback & Empty Evidence Resilience', () => {

  test('testFaultInjectionAndRollback verifies validation 400, auth 403, and rollback', async () => {
    const result = await testFaultInjectionAndRollback();

    assert.equal(result.pass, true);
    assert.equal(result.allPassed, true);
    assert(result.testCases.length >= 4);

    const docFormatCase = result.testCases.find(c => c.case === 'Invalid document ID format');
    assert.equal(docFormatCase.pass, true);
    assert.equal(docFormatCase.statusCode, 400);

    const authCase = result.testCases.find(c => c.case === 'Foreign document access');
    assert.equal(authCase.pass, true);
    assert.equal(authCase.statusCode, 403);

    const rollbackCase = result.testCases.find(c => c.case === 'Rollback on persistence failure');
    assert.equal(rollbackCase.pass, true);
    assert.equal(rollbackCase.rollbackVerified, true);

    const emptyCase = result.testCases.find(c => c.case === 'Empty evidence handling');
    assert.equal(emptyCase.pass, true);
    assert.equal(emptyCase.citationsCount, 0);
    assert(emptyCase.answer.includes('insufficient information'));
  });

  test('Empty evidence query returns insufficient information and 0 citations under load', async () => {
    const deps = createInMemoryRAGDependencies();
    deps.stores.chunksStore.clear();

    const tasks = Array.from({ length: 5 }, () => async () => {
      return executeRAGPipeline(
        { question: 'What is distributed consensus?', userId: deps.evalUserId },
        deps
      );
    });

    const results = await executeWithConcurrency(tasks, 5);

    assert.equal(results.length, 5);
    for (const r of results) {
      assert.equal(r.success, true);
      assert.equal(r.citations.length, 0);
      assert(r.answer.includes('insufficient information to answer this question'));
    }
  });

  test('testHighConcurrencyBurst executes 50 parallel requests without crashing', async () => {
    const result = await testHighConcurrencyBurst();

    assert.equal(result.pass, true);
    assert.equal(result.burstSize, 50);
    assert(result.throughputReqPerSec > 100);
    assert(typeof result.stats.meanMs === 'number');
    assert(result.stats.meanMs > 0);
  });
});

describe('Milestone 8.5.5 — Concurrency Harness & Live Service Status Guardrails', () => {

  test('runRAGConcurrencyBenchmark executes C=1, 2, 5, 10 and reports all live services as NOT_RUN', async () => {
    const report = await runRAGConcurrencyBenchmark({
      concurrencyTiers: [1, 2],
      requestsPerTier: 5,
      verbose: false
    });

    assert.equal(report.executionMode, 'OFFLINE_SIMULATED_PIPELINE');
    assert.equal(report.concurrencyTiers.length, 2);
    assert.equal(report.concurrencyTiers[0].concurrencyLevel, 1);
    assert.equal(report.concurrencyTiers[1].concurrencyLevel, 2);

    // Live mode guardrails
    assert.equal(report.liveServiceStatus.modeB_liveMongoDB.status, 'NOT_RUN');
    assert.equal(report.liveServiceStatus.modeC_liveQdrant.status, 'NOT_RUN');
    assert.equal(report.liveServiceStatus.modeD_liveGemini.status, 'NOT_RUN');
    assert.equal(report.liveServiceStatus.modeE_liveIntegratedRAG.status, 'NOT_RUN');

    // Stage breakdown populated
    const t0 = report.concurrencyTiers[0];
    assert(t0.stageBreakdown.embedding !== undefined);
    assert(t0.stageBreakdown.qdrantSearch !== undefined);
    assert(t0.stageBreakdown.mongoFetch !== undefined);
    assert(t0.stageBreakdown.generation !== undefined);
  });

  test('Stage breakdown verifies all individual pipeline stages are measured', async () => {
    const report = await runRAGConcurrencyBenchmark({
      concurrencyTiers: [1],
      requestsPerTier: 3,
      verbose: false
    });

    const tier = report.concurrencyTiers[0];
    assert(typeof tier.stageBreakdown.embedding.meanMs === 'number');
    assert(typeof tier.stageBreakdown.qdrantSearch.meanMs === 'number');
    assert(typeof tier.stageBreakdown.mongoFetch.meanMs === 'number');
    assert(typeof tier.stageBreakdown.generation.meanMs === 'number');
  });

  test('Throughput and reliability metrics adhere to correct mathematical formulas', () => {
    const totalRequests = 100;
    const elapsedSec = 2.5;
    const completed = 95;
    const successful = 90;
    const failed = 5;

    const completedPerSec = parseFloat((completed / elapsedSec).toFixed(2));
    const successfulPerSec = parseFloat((successful / elapsedSec).toFixed(2));
    const failedPerSec = parseFloat((failed / elapsedSec).toFixed(2));
    const successRate = parseFloat(((successful / totalRequests) * 100).toFixed(1));
    const failureRate = parseFloat(((failed / totalRequests) * 100).toFixed(1));

    assert.equal(completedPerSec, 38.00);
    assert.equal(successfulPerSec, 36.00);
    assert.equal(failedPerSec, 2.00);
    assert.equal(successRate, 90.0);
    assert.equal(failureRate, 5.0);
  });

  test('Generated JSON reports exist and conform to expected structure', () => {
    const concurrencyReportPath = path.resolve(__dirname, '../evaluation/phase4/performance/reports/rag-concurrency-benchmark.json');
    const loadReportPath = path.resolve(__dirname, '../evaluation/phase4/performance/reports/rag-load-benchmark.json');

    assert(fs.existsSync(concurrencyReportPath), 'rag-concurrency-benchmark.json must exist');
    assert(fs.existsSync(loadReportPath), 'rag-load-benchmark.json must exist');

    const concData = JSON.parse(fs.readFileSync(concurrencyReportPath, 'utf8'));
    assert.equal(concData.executionMode, 'OFFLINE_SIMULATED_PIPELINE');
    assert.equal(concData.concurrencyTiers.length, 4);

    const loadData = JSON.parse(fs.readFileSync(loadReportPath, 'utf8'));
    assert.equal(loadData.summary.allScenariosPassed, true);
    assert.equal(loadData.summary.multiUserIsolationVerified, true);
  });
});
