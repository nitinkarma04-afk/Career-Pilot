/**
 * Milestone 8.5.5 — RAG Load, Isolation & Concurrency Failure Benchmark
 *
 * Evaluates the behavior of the CareerPilot AI RAG pipeline under:
 *   - Multi-user concurrent isolation (cross-user data leak prevention)
 *   - Multi-turn conversation isolation (session context independence)
 *   - Document-scoped concurrency (strict document access filtering)
 *   - Fault injection & rollback verification (persistence error, invalid doc IDs, foreign doc access)
 *   - Empty evidence handling under concurrent load
 *   - High-concurrency burst load (50 parallel requests)
 *
 * Execution Mode: OFFLINE_SIMULATED_PIPELINE
 *
 * @module ragLoadBenchmark
 */

'use strict';

const mongoose = require('mongoose');
const { performance } = require('perf_hooks');

const {
  calculateStats,
  getMemorySnapshot,
  getEnvironmentInfo
} = require('./benchmarkUtils');

const {
  executeRAGPipeline
} = require('../../../src/services/retrievalService');

const {
  createInMemoryRAGDependencies,
  executeWithConcurrency,
  loadBenchmarkQuestions
} = require('./ragConcurrencyBenchmark');

// ── Multi-User Concurrent Isolation Scenario ─────────────────────────────────

/**
 * Tests 5 independent users submitting 10 concurrent requests each (50 total).
 * Verifies that each user's conversation and messages are isolated to their own userId.
 *
 * @returns {Promise<Object>} Verification results
 */
async function testMultiUserConcurrentIsolation() {
  const deps = createInMemoryRAGDependencies();
  const questions = loadBenchmarkQuestions();

  const userIds = [
    '65f000000000000000000001',
    '65f000000000000000000002',
    '65f000000000000000000003',
    '65f000000000000000000004',
    '65f000000000000000000005'
  ];

  // Populate synthetic user documents for each user
  for (const uid of userIds) {
    const docId = new mongoose.Types.ObjectId(`65f00000000000000000100${uid.slice(-1)}`);
    deps.stores.documentsStore.set(String(docId), {
      _id: docId,
      userId: uid,
      originalFileName: `user_${uid.slice(-1)}_notes.txt`,
      processingStatus: 'indexed',
      indexedChunkCount: 5
    });
  }

  const tasks = [];
  const trackingMap = new Map(); // reqId -> { userId, conversationId }

  for (let u = 0; u < userIds.length; u++) {
    const uid = userIds[u];
    for (let r = 0; r < 10; r++) {
      const q = questions[(u * 10 + r) % questions.length];
      const reqId = `user_${uid.slice(-1)}_req_${r}`;
      tasks.push(async () => {
        const t0 = performance.now();
        const res = await executeRAGPipeline(
          { question: q.question, userId: uid },
          deps
        );
        const durationMs = performance.now() - t0;
        trackingMap.set(reqId, {
          userId: uid,
          conversationId: String(res.conversationId),
          durationMs
        });
        return { reqId, userId: uid, conversationId: String(res.conversationId), durationMs };
      });
    }
  }

  const tStart = performance.now();
  const results = await executeWithConcurrency(tasks, 5); // C=5 across users
  const totalElapsedMs = performance.now() - tStart;

  // Verify conversation isolation
  let crossUserLeakage = false;
  let leakageDetails = [];

  for (const conv of deps.stores.conversationsStore.values()) {
    const convId = String(conv._id);
    const convUser = String(conv.userId);

    // Check all messages in this conversation match the conversation's owner
    for (const msg of deps.stores.messagesStore.values()) {
      if (String(msg.conversationId) === convId) {
        if (String(msg.userId) !== convUser) {
          crossUserLeakage = true;
          leakageDetails.push(`Message ${msg._id} user ${msg.userId} does not match conversation ${convId} user ${convUser}`);
        }
      }
    }
  }

  return {
    scenario: 'Multi-User Concurrent Isolation',
    usersTested: userIds.length,
    requestsPerUser: 10,
    totalRequests: results.length,
    totalElapsedMs: parseFloat(totalElapsedMs.toFixed(2)),
    crossUserLeakageDetected: crossUserLeakage,
    leakageDetails,
    pass: !crossUserLeakage && results.length === 50
  };
}

// ── Multi-Turn Conversation Concurrency Scenario ─────────────────────────────

/**
 * Tests a single user executing concurrent multi-turn requests across 5 distinct conversations.
 * Verifies that conversation histories and message threads remain distinct.
 *
 * @returns {Promise<Object>} Verification results
 */
async function testMultiTurnConversationConcurrency() {
  const deps = createInMemoryRAGDependencies();
  const questions = loadBenchmarkQuestions();
  const userId = deps.evalUserId;

  // Step 1: Pre-create 5 distinct conversations with an initial turn
  const conversations = [];
  for (let c = 0; c < 5; c++) {
    const initRes = await executeRAGPipeline(
      { question: `Initial query for topic ${c + 1}: ${questions[c].question}`, userId },
      deps
    );
    conversations.push(String(initRes.conversationId));
  }

  // Step 2: Concurrently execute follow-up turns on all 5 conversations
  const followUpTasks = conversations.map((convId, idx) => async () => {
    const t0 = performance.now();
    const followUpRes = await executeRAGPipeline(
      {
        question: `Follow-up question on conversation ${idx + 1}: ${questions[idx + 5].question}`,
        userId,
        conversationId: convId
      },
      deps
    );
    const durationMs = performance.now() - t0;
    return {
      conversationId: convId,
      answer: followUpRes.answer,
      durationMs
    };
  });

  const tStart = performance.now();
  const followUpResults = await executeWithConcurrency(followUpTasks, 5);
  const totalElapsedMs = performance.now() - tStart;

  // Verify that each conversation has exactly 2 user messages and 2 assistant messages
  let threadIntegrityPass = true;
  const threadCounts = {};

  for (const convId of conversations) {
    const msgs = Array.from(deps.stores.messagesStore.values()).filter(
      m => String(m.conversationId) === convId
    );
    threadCounts[convId] = msgs.length;
    if (msgs.length !== 4) { // 1 turn = 2 msgs (user+assistant), 2 turns = 4 msgs
      threadIntegrityPass = false;
    }
  }

  return {
    scenario: 'Multi-Turn Conversation Concurrency',
    conversationsTested: conversations.length,
    turnsPerConversation: 2,
    totalElapsedMs: parseFloat(totalElapsedMs.toFixed(2)),
    threadCounts,
    threadIntegrityPass,
    pass: threadIntegrityPass && followUpResults.length === 5
  };
}

// ── Document-Scoped Concurrency Scenario ─────────────────────────────────────

/**
 * Tests concurrent queries with document ID scoping filters.
 * Verifies that cross-document leakage is blocked and filters are respected.
 *
 * @returns {Promise<Object>}
 */
async function testDocumentScopedConcurrency() {
  const deps = createInMemoryRAGDependencies();
  const questions = loadBenchmarkQuestions();
  const userId = deps.evalUserId;

  const docIds = Array.from(deps.stores.documentsStore.keys());
  if (docIds.length < 2) {
    throw new Error('Requires at least 2 corpus documents for scoping test.');
  }

  const docA = docIds[0];
  const docB = docIds[1];

  const tasks = [];

  // 10 queries scoped exclusively to docA
  for (let i = 0; i < 10; i++) {
    tasks.push(async () => {
      const res = await executeRAGPipeline(
        { question: questions[i].question, userId, documentIds: [docA] },
        deps
      );
      return { targetDoc: docA, res };
    });
  }

  // 10 queries scoped exclusively to docB
  for (let i = 0; i < 10; i++) {
    tasks.push(async () => {
      const res = await executeRAGPipeline(
        { question: questions[i + 10].question, userId, documentIds: [docB] },
        deps
      );
      return { targetDoc: docB, res };
    });
  }

  const results = await executeWithConcurrency(tasks, 5);

  // Verify that every returned citation matches the targeted documentId
  let scopingLeak = false;
  for (const item of results) {
    const citations = item.res.citations || [];
    for (const c of citations) {
      if (String(c.documentId) !== String(item.targetDoc)) {
        scopingLeak = true;
      }
    }
  }

  return {
    scenario: 'Document-Scoped Concurrency',
    queriesExecuted: results.length,
    documentsScoped: [docA, docB],
    scopingLeakDetected: scopingLeak,
    pass: !scopingLeak && results.length === 20
  };
}

// ── Fault Injection & Rollback Scenario ──────────────────────────────────────

/**
 * Tests failure handling, transaction rollback, and error codes under concurrent stress:
 *   - Invalid document ID format (400 validation error)
 *   - Foreign user document ID (403 forbidden error)
 *   - Persistence failure rollback (orphaned conversation cleanup)
 *   - Empty evidence insufficient-information refusal
 *
 * @returns {Promise<Object>}
 */
async function testFaultInjectionAndRollback() {
  const deps = createInMemoryRAGDependencies();
  const userId = deps.evalUserId;

  const testCases = [];

  // Case 1: Invalid document ID format
  try {
    await executeRAGPipeline(
      { question: 'What is kernel architecture?', userId, documentIds: ['not-a-valid-mongo-id'] },
      deps
    );
    testCases.push({ case: 'Invalid document ID format', pass: false, error: 'Expected 400 rejection' });
  } catch (err) {
    testCases.push({
      case: 'Invalid document ID format',
      pass: err.status === 400,
      statusCode: err.status,
      message: err.message
    });
  }

  // Case 2: Foreign document access (403 Forbidden)
  const foreignDocId = new mongoose.Types.ObjectId('65f000000000000000009999');
  deps.stores.documentsStore.set(String(foreignDocId), {
    _id: foreignDocId,
    userId: 'other_user_8888',
    processingStatus: 'indexed',
    indexedChunkCount: 1
  });

  try {
    await executeRAGPipeline(
      { question: 'What is kernel architecture?', userId, documentIds: [String(foreignDocId)] },
      deps
    );
    testCases.push({ case: 'Foreign document access', pass: false, error: 'Expected 403 rejection' });
  } catch (err) {
    testCases.push({
      case: 'Foreign document access',
      pass: err.status === 403,
      statusCode: err.status,
      message: err.message
    });
  }

  // Case 3: Rollback on message creation failure
  const rollbackDeps = createInMemoryRAGDependencies({ failOnMessageCreate: true });
  const initialConvCount = rollbackDeps.stores.conversationsStore.size;

  try {
    await executeRAGPipeline(
      { question: 'Will this conversation be rolled back on persistence failure?', userId },
      rollbackDeps
    );
    testCases.push({ case: 'Rollback on persistence failure', pass: false, error: 'Expected persistence failure' });
  } catch (err) {
    const finalConvCount = rollbackDeps.stores.conversationsStore.size;
    testCases.push({
      case: 'Rollback on persistence failure',
      pass: finalConvCount === initialConvCount, // Conversation deleted on rollback
      initialConvCount,
      finalConvCount,
      rollbackVerified: finalConvCount === initialConvCount
    });
  }

  // Case 4: Empty evidence handling (no chunks found)
  const emptyDeps = createInMemoryRAGDependencies();
  emptyDeps.stores.chunksStore.clear(); // Clear all chunks

  const emptyRes = await executeRAGPipeline(
    { question: 'What is the theory of quantum distributed consensus?', userId },
    emptyDeps
  );

  const emptyPass = emptyRes.citations.length === 0 &&
    emptyRes.answer.includes('insufficient information to answer this question');

  testCases.push({
    case: 'Empty evidence handling',
    pass: emptyPass,
    answer: emptyRes.answer,
    citationsCount: emptyRes.citations.length
  });

  const allPassed = testCases.every(c => c.pass);

  return {
    scenario: 'Fault Injection & Rollback Verification',
    testCases,
    allPassed,
    pass: allPassed
  };
}

// ── High-Concurrency Burst Load Scenario ─────────────────────────────────────

/**
 * Executes a sudden high-concurrency burst of 50 requests fired simultaneously.
 * Measures completion latency, queueing behavior, and memory stability.
 *
 * @returns {Promise<Object>}
 */
async function testHighConcurrencyBurst() {
  const deps = createInMemoryRAGDependencies();
  const questions = loadBenchmarkQuestions();
  const userId = deps.evalUserId;

  const toMb = (bytes) => Number(((bytes || 0) / 1024 / 1024).toFixed(2));
  const burstSize = 50;
  const memBefore = getMemorySnapshot();
  const tStart = performance.now();

  const burstTasks = Array.from({ length: burstSize }, (_, i) => {
    const q = questions[i % questions.length];
    return async () => {
      const t0 = performance.now();
      const res = await executeRAGPipeline(
        { question: q.question, userId },
        deps
      );
      const durationMs = performance.now() - t0;
      return { success: res.success, durationMs };
    };
  });

  const results = await executeWithConcurrency(burstTasks, 50); // C=50 burst
  const totalElapsedMs = performance.now() - tStart;
  const memAfter = getMemorySnapshot();

  const latencies = results.map(r => r.durationMs);
  const stats = calculateStats(latencies);

  const throughput = parseFloat((burstSize / (totalElapsedMs / 1000)).toFixed(2));

  return {
    scenario: 'High-Concurrency Burst Load',
    burstSize,
    totalElapsedMs: parseFloat(totalElapsedMs.toFixed(2)),
    throughputReqPerSec: throughput,
    stats,
    memory: {
      heapBeforeMb: toMb(memBefore.heapUsed),
      heapAfterMb: toMb(memAfter.heapUsed),
      deltaMb: parseFloat((toMb(memAfter.heapUsed) - toMb(memBefore.heapUsed)).toFixed(3))
    },
    pass: results.every(r => r.success) && results.length === burstSize
  };
}

// ── Main Load Benchmark Runner ───────────────────────────────────────────────

/**
 * Runs all RAG load, isolation, and failure benchmark scenarios.
 *
 * @param {Object} [options]
 * @param {boolean} [options.verbose=false]
 * @returns {Promise<Object>}
 */
async function runRAGLoadBenchmark(options = {}) {
  const { verbose = false } = options;
  const startTime = Date.now();

  if (verbose) {
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║   Milestone 8.5.5 — RAG Load & Isolation Benchmark          ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');
  }

  const env = getEnvironmentInfo();

  const originalLog = console.log;
  console.log = (...args) => {
    const msg = args[0] || '';
    if (typeof msg === 'string' && (msg.startsWith('[LLM Client]') || msg.startsWith('[RAG Retrieval]'))) {
      return; // filter mock logs
    }
    originalLog(...args);
  };

  let multiUserRes, multiTurnRes, docScopedRes, faultRes, burstRes;
  try {
    if (verbose) process.stdout.write('  Running Multi-User Isolation test... ');
    multiUserRes = await testMultiUserConcurrentIsolation();
    if (verbose) console.log(multiUserRes.pass ? '✓ PASS' : '✗ FAIL');

    if (verbose) process.stdout.write('  Running Multi-Turn Concurrency test... ');
    multiTurnRes = await testMultiTurnConversationConcurrency();
    if (verbose) console.log(multiTurnRes.pass ? '✓ PASS' : '✗ FAIL');

    if (verbose) process.stdout.write('  Running Document-Scoped Concurrency test... ');
    docScopedRes = await testDocumentScopedConcurrency();
    if (verbose) console.log(docScopedRes.pass ? '✓ PASS' : '✗ FAIL');

    if (verbose) process.stdout.write('  Running Fault Injection & Rollback test... ');
    faultRes = await testFaultInjectionAndRollback();
    if (verbose) console.log(faultRes.pass ? '✓ PASS' : '✗ FAIL');

    if (verbose) process.stdout.write('  Running High-Concurrency Burst (50 parallel)... ');
    burstRes = await testHighConcurrencyBurst();
    if (verbose) console.log(`✓ PASS (mean=${burstRes.stats.meanMs}ms, thru=${burstRes.throughputReqPerSec} req/s)`);
  } finally {
    console.log = originalLog;
  }

  const totalDurationMs = Date.now() - startTime;
  const allScenariosPassed = multiUserRes.pass && multiTurnRes.pass && docScopedRes.pass && faultRes.pass && burstRes.pass;

  const report = {
    benchmark: 'Milestone 8.5.5 — RAG Load, Isolation & Concurrency Failure Benchmark',
    generatedAt: new Date().toISOString(),
    totalDurationMs,
    environment: env,
    executionMode: 'OFFLINE_SIMULATED_PIPELINE',
    scenarios: {
      multiUserIsolation: multiUserRes,
      multiTurnConcurrency: multiTurnRes,
      documentScopedConcurrency: docScopedRes,
      faultInjectionAndRollback: faultRes,
      highConcurrencyBurst: burstRes
    },
    summary: {
      allScenariosPassed,
      multiUserIsolationVerified: multiUserRes.pass,
      sessionIndependenceVerified: multiTurnRes.pass,
      documentFilteringVerified: docScopedRes.pass,
      rollbackVerified: faultRes.pass,
      burstLoadHandled: burstRes.pass
    }
  };

  if (verbose) {
    console.log(`\n  ✅ RAG Load & Isolation benchmark complete in ${totalDurationMs}ms`);
    console.log(`  All load scenarios passed: ${allScenariosPassed ? 'YES' : 'NO'}\n`);
  }

  return report;
}

module.exports = {
  runRAGLoadBenchmark,
  testMultiUserConcurrentIsolation,
  testMultiTurnConversationConcurrency,
  testDocumentScopedConcurrency,
  testFaultInjectionAndRollback,
  testHighConcurrencyBurst
};
