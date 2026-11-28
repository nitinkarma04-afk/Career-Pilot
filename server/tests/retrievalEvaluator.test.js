/**
 * Retrieval Evaluator Unit Tests — Phase 4 Step 8 Milestone 8.3
 * 
 * Verifies mathematical precision, edge case handling, exclusion logic,
 * deduplication safeguards, and reproducibility of the retrieval evaluation suite.
 */

'use strict';

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeAndDeduplicateRetrieved,
  normalizeExpectedIds,
  calculateHitRateAtK,
  calculateReciprocalRankAtK,
  calculatePrecisionAtK,
  calculateRecallAtK,
  calculateEvidenceCoverage,
  calculateMultiDocCoverage,
  evaluateSingleQuestion,
  aggregateMetrics
} = require('../evaluation/retrievalMetrics');

const {
  loadBenchmarkDataset,
  checkLivePrerequisites,
  runRetrievalEvaluation
} = require('../evaluation/retrievalEvaluator');

describe('Milestone 8.3 — Retrieval Metrics & Evaluator Unit Tests', () => {

  // ── 1. Deduplication & Normalization ───────────────────────────────────────
  test('Deduplication: duplicate retrieved chunks do not count as multiple results', () => {
    const raw = ['chk-1', 'chk-1', 'chk-2', 'chk-1', 'chk-3'];
    const deduped = normalizeAndDeduplicateRetrieved(raw);
    assert.deepEqual(deduped, ['chk-1', 'chk-2', 'chk-3']);

    // Works with object shapes
    const objRaw = [{ chunkId: 'chk-A' }, { id: 'chk-A' }, { _id: 'chk-B' }];
    assert.deepEqual(normalizeAndDeduplicateRetrieved(objRaw), ['chk-A', 'chk-B']);
  });

  test('Deduplication: duplicate chunk in top-K does not inflate relevant count in Precision@K', () => {
    // If raw retriever returned duplicates of the single expected chunk:
    const raw = ['chk-relevant', 'chk-relevant', 'chk-irrelevant'];
    const expected = ['chk-relevant'];

    // At K=3, there should be exactly 1 unique relevant chunk
    const res = calculatePrecisionAtK(raw, expected, 3);
    assert.equal(res.relevantCount, 1, 'Should count relevant chunk only once');
    assert.equal(res.precision, 0.3333, 'Precision@3 should be 1/3, not 2/3');
  });

  // ── 2. Hit Rate @ K ────────────────────────────────────────────────────────
  test('Hit Rate@K: returns 1 when any expected chunk is present, 0 when absent', () => {
    const expected = ['c1', 'c2'];

    assert.equal(calculateHitRateAtK(['c1', 'c3', 'c4'], expected, 1), 1);
    assert.equal(calculateHitRateAtK(['c3', 'c1', 'c4'], expected, 1), 0); // c1 is at rank 2, so not in top 1
    assert.equal(calculateHitRateAtK(['c3', 'c1', 'c4'], expected, 3), 1); // in top 3
    assert.equal(calculateHitRateAtK(['c3', 'c4', 'c5'], expected, 3), 0); // none present
  });

  test('Hit Rate@K: handles empty or invalid inputs safely', () => {
    assert.equal(calculateHitRateAtK([], ['c1'], 5), 0);
    assert.equal(calculateHitRateAtK(['c1'], [], 5), 0);
    assert.equal(calculateHitRateAtK(null, null, 5), 0);
  });

  // ── 3. Reciprocal Rank (MRR @ K) ───────────────────────────────────────────
  test('Reciprocal Rank@K: calculates 1/rank for the first relevant chunk in top K', () => {
    const expected = ['target'];

    assert.equal(calculateReciprocalRankAtK(['target', 'other'], expected, 5), 1.0); // rank 1 -> 1/1
    assert.equal(calculateReciprocalRankAtK(['other', 'target'], expected, 5), 0.5); // rank 2 -> 1/2
    assert.equal(calculateReciprocalRankAtK(['o1', 'o2', 'target'], expected, 5), 1 / 3); // rank 3 -> 1/3
    assert.equal(calculateReciprocalRankAtK(['o1', 'o2', 'o3', 'target'], expected, 3), 0); // rank 4, excluded from K=3
    assert.equal(calculateReciprocalRankAtK(['o1', 'o2', 'o3'], expected, 5), 0); // absent
  });

  // ── 4. Precision & Recall @ K ──────────────────────────────────────────────
  test('Precision@K: calculates relevant/K and documents fewer than K results handling', () => {
    const expected = ['c1', 'c2'];
    const retrieved = ['c1', 'c3', 'c4', 'c2', 'c5'];

    // At K=1: only c1 is top-1 -> 1/1 = 1.0
    const p1 = calculatePrecisionAtK(retrieved, expected, 1);
    assert.equal(p1.precision, 1.0);
    assert.equal(p1.relevantCount, 1);

    // At K=3: c1, c3, c4 -> only c1 relevant -> 1/3 = 0.3333
    const p3 = calculatePrecisionAtK(retrieved, expected, 3);
    assert.equal(p3.precision, 0.3333);
    assert.equal(p3.relevantCount, 1);

    // At K=5: c1, c3, c4, c2, c5 -> c1 and c2 relevant -> 2/5 = 0.4
    const p5 = calculatePrecisionAtK(retrieved, expected, 5);
    assert.equal(p5.precision, 0.4);
    assert.equal(p5.relevantCount, 2);
  });

  test('Precision@K: handles fewer than K available results without division by zero', () => {
    const expected = ['c1'];
    const retrievedOnlyTwo = ['c1', 'c2']; // only 2 results returned

    // When K=5: standard IR precision divides by K=5 -> 1/5 = 0.2
    const p5 = calculatePrecisionAtK(retrievedOnlyTwo, expected, 5);
    assert.equal(p5.precision, 0.2);
    assert.equal(p5.availableResults, 2);
    // Diagnostic precisionAtAvailableK divides by available results (1/2 = 0.5)
    assert.equal(p5.precisionAtAvailableK, 0.5);

    // Empty retrieval
    const pEmpty = calculatePrecisionAtK([], expected, 5);
    assert.equal(pEmpty.precision, 0);
    assert.equal(pEmpty.availableResults, 0);
  });

  test('Recall@K: calculates relevant/totalExpected', () => {
    const expected = ['c1', 'c2', 'c3', 'c4'];
    const retrieved = ['c1', 'other', 'c2', 'other2', 'c3'];

    assert.equal(calculateRecallAtK(retrieved, expected, 1), 0.25); // 1 / 4
    assert.equal(calculateRecallAtK(retrieved, expected, 3), 0.5);  // 2 / 4 (c1, c2)
    assert.equal(calculateRecallAtK(retrieved, expected, 5), 0.75); // 3 / 4 (c1, c2, c3)
  });

  // ── 5. Multi-Chunk Evidence Coverage ───────────────────────────────────────
  test('Evidence Coverage: calculates proportion of multi-chunk evidence retrieved', () => {
    const multiChunkExpected = ['chk-A', 'chk-B'];
    const partialRetrieved = ['chk-A', 'chk-noise', 'chk-noise2'];
    const fullRetrieved = ['chk-A', 'chk-B', 'chk-noise'];

    assert.equal(calculateEvidenceCoverage(partialRetrieved, multiChunkExpected, 3), 0.5);
    assert.equal(calculateEvidenceCoverage(fullRetrieved, multiChunkExpected, 3), 1.0);

    // Returns null for single-chunk questions (not multi-evidence)
    assert.equal(calculateEvidenceCoverage(partialRetrieved, ['single-chk'], 3), null);
  });

  // ── 6. Multi-Document Coverage ─────────────────────────────────────────────
  test('Multi-Document Coverage: verifies representation across target documents', () => {
    const targetDocIds = ['doc-os', 'doc-db'];
    const chunkToDoc = new Map([
      ['c-os-1', 'doc-os'],
      ['c-os-2', 'doc-os'],
      ['c-db-1', 'doc-db'],
      ['c-net-1', 'doc-net']
    ]);

    // Scenario A: Only OS chunks retrieved -> 1 of 2 documents represented = 0.5
    const partialDocs = ['c-os-1', 'c-os-2', 'c-net-1'];
    assert.equal(calculateMultiDocCoverage(partialDocs, targetDocIds, chunkToDoc, 5), 0.5);

    // Scenario B: Both OS and DB chunks retrieved -> 2 of 2 documents represented = 1.0
    const fullDocs = ['c-os-1', 'c-db-1', 'c-net-1'];
    assert.equal(calculateMultiDocCoverage(fullDocs, targetDocIds, chunkToDoc, 5), 1.0);

    // Scenario C: Non-multi-doc question (< 2 target docs) returns null
    assert.equal(calculateMultiDocCoverage(fullDocs, ['doc-os'], chunkToDoc, 5), null);
  });

  // ── 7. Exclusion Filtering ─────────────────────────────────────────────────
  test('Exclusion filtering: unanswerable questions are flagged as excluded', () => {
    const unanswerableQ = {
      id: 'RAG-25',
      category: 'unanswerable',
      isUnanswerable: true,
      question: 'What is the optimal number of CNN layers?'
    };

    const res = evaluateSingleQuestion(unanswerableQ, ['any-chunk']);
    assert.equal(res.excluded, true);
    assert.ok(res.exclusionReason.includes('excluded from primary retrieval'));
  });

  // ── 8. Aggregation Functionality ───────────────────────────────────────────
  test('Aggregation: computes macro averages and per-category metrics correctly', () => {
    const q1 = {
      questionId: 'Q1',
      category: 'factual_recall',
      excluded: false,
      metricsByK: {
        k_1: { k: 1, hitRate: 1, mrr: 1.0, precision: 1.0, recall: 1.0 },
        k_3: { k: 3, hitRate: 1, mrr: 1.0, precision: 0.3333, recall: 1.0 },
        k_5: { k: 5, hitRate: 1, mrr: 1.0, precision: 0.2, recall: 1.0 }
      },
      evidenceCoverageK5: null,
      multiDocCoverageK5: null
    };

    const q2 = {
      questionId: 'Q2',
      category: 'multi_chunk_synthesis',
      excluded: false,
      metricsByK: {
        k_1: { k: 1, hitRate: 0, mrr: 0, precision: 0, recall: 0 },
        k_3: { k: 3, hitRate: 1, mrr: 0.5, precision: 0.3333, recall: 0.5 },
        k_5: { k: 5, hitRate: 1, mrr: 0.5, precision: 0.4, recall: 1.0 }
      },
      evidenceCoverageK5: 1.0,
      multiDocCoverageK5: null
    };

    const agg = aggregateMetrics([q1, q2], [1, 3, 5]);

    assert.equal(agg.totalEvaluated, 2);
    // HitRate@1 macro average = (1 + 0) / 2 = 0.5
    assert.equal(agg.macroAverages.k_1.hitRate, 0.5);
    // HitRate@3 macro average = (1 + 1) / 2 = 1.0
    assert.equal(agg.macroAverages.k_3.hitRate, 1.0);
    // MRR@1 = (1.0 + 0) / 2 = 0.5
    assert.equal(agg.macroAverages.k_1.mrr, 0.5);
    // Evidence coverage = 1.0
    assert.equal(agg.aggregateEvidenceCoverage, 1.0);
    // Per-category counts
    assert.equal(agg.byCategory.factual_recall.count, 1);
    assert.equal(agg.byCategory.multi_chunk_synthesis.count, 1);
  });

  test('Aggregation: empty evaluation list returns safe zero defaults', () => {
    const agg = aggregateMetrics([]);
    assert.equal(agg.totalEvaluated, 0);
    assert.deepEqual(agg.macroAverages, {});
  });

  // ── 9. Dataset & Evaluator Pipeline Integration ───────────────────────────
  test('Benchmark dataset contains exactly 24 answerable questions and exclusions', () => {
    const ds = loadBenchmarkDataset();
    assert.equal(ds.questions.length, 30);
    assert.equal(ds.ambiguousQueries.length, 5);
    assert.equal(ds.securityDataset.length, 6);

    const answerable = ds.questions.filter(q => !q.isUnanswerable && q.category !== 'unanswerable');
    assert.equal(answerable.length, 24);
  });

  test('Live prerequisites check reports accurately when external services are offline', async () => {
    const check = await checkLivePrerequisites();
    // In our test environment, MOCK_AI=true and local Qdrant is offline
    assert.equal(check.liveAvailable, false);
    assert.ok(check.reasons.length > 0);
  });

  test('Full offline evaluation executes cleanly with all 24 answerable questions', async () => {
    const result = await runRetrievalEvaluation({ mode: 'offline' });

    assert.equal(result.status, 'COMPLETED');
    assert.equal(result.evaluationMode, 'OFFLINE_MOCK');
    assert.equal(result.isSimulated, true);
    assert.equal(result.questionInventory.evaluatedAnswerableCount, 24);
    assert.equal(result.questionInventory.excludedUnanswerableCount, 6);
    assert.equal(result.questionInventory.excludedAmbiguousCount, 5);
    assert.equal(result.questionInventory.excludedSecurityCount, 6);

    // Verify aggregate structure exists
    assert.ok(result.aggregates.macroAverages.k_1 !== undefined);
    assert.ok(result.aggregates.macroAverages.k_3 !== undefined);
    assert.ok(result.aggregates.macroAverages.k_5 !== undefined);

    // Verify per-question results count
    assert.equal(result.perQuestionResults.length, 24);
  });

});

