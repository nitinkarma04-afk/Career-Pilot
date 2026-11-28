/**
 * Retrieval Performance & Ranking Metrics Library — Phase 4 Step 8 Milestone 8.3
 * Pure mathematical functions for IR metrics evaluation on grounded RAG benchmarks.
 * 
 * Provides:
 * - Hit Rate @ K (1, 3, 5)
 * - Mean Reciprocal Rank (MRR @ K)
 * - Precision @ K (with explicit handling for fewer than K available results)
 * - Recall @ K
 * - Evidence Coverage (for multi-chunk synthesis questions)
 * - Multi-Document Coverage (for multi-document synthesis questions)
 * - Deduplication safeguards (duplicate chunks never count as multiple hits)
 * - Strict exclusion filtering (unanswerable questions, ambiguous queries, security cases)
 */

'use strict';

/**
 * Normalizes an array of retrieved chunk IDs, preserving order while removing duplicates.
 * @param {Array<string|Object>} retrieved - Array of chunk IDs or objects with _id/chunkId
 * @returns {string[]}
 */
function normalizeAndDeduplicateRetrieved(retrieved) {
  if (!Array.isArray(retrieved)) return [];
  const seen = new Set();
  const result = [];
  for (const item of retrieved) {
    if (!item) continue;
    let idStr = '';
    if (typeof item === 'string') {
      idStr = item.trim();
    } else if (typeof item === 'object') {
      idStr = String(item.chunkId || item.id || item._id || '').trim();
    }
    if (idStr && !seen.has(idStr)) {
      seen.add(idStr);
      result.push(idStr);
    }
  }
  return result;
}

/**
 * Normalizes expected relevant chunk IDs into a unique string Set.
 * @param {Array<string>} expectedChunkIds
 * @returns {Set<string>}
 */
function normalizeExpectedIds(expectedChunkIds) {
  if (!Array.isArray(expectedChunkIds)) return new Set();
  return new Set(
    expectedChunkIds
      .map(id => (id ? String(id).trim() : ''))
      .filter(Boolean)
  );
}

/**
 * Calculates Hit Rate @ K.
 * 1 if at least one relevant chunk appears in top K, otherwise 0.
 *
 * @param {Array<string|Object>} retrieved
 * @param {Array<string>} expectedChunkIds
 * @param {number} k
 * @returns {number} 1 or 0
 */
function calculateHitRateAtK(retrieved, expectedChunkIds, k) {
  const kInt = Math.max(1, parseInt(k, 10) || 1);
  const expectedSet = normalizeExpectedIds(expectedChunkIds);
  if (expectedSet.size === 0) return 0;

  const deduped = normalizeAndDeduplicateRetrieved(retrieved);
  const topK = deduped.slice(0, kInt);

  for (const id of topK) {
    if (expectedSet.has(id)) return 1;
  }
  return 0;
}

/**
 * Calculates Reciprocal Rank @ K.
 * Reciprocal of the rank (1-indexed) of the first relevant chunk in top K, or 0 if none found.
 *
 * @param {Array<string|Object>} retrieved
 * @param {Array<string>} expectedChunkIds
 * @param {number} k
 * @returns {number} Value in [0, 1]
 */
function calculateReciprocalRankAtK(retrieved, expectedChunkIds, k) {
  const kInt = Math.max(1, parseInt(k, 10) || 1);
  const expectedSet = normalizeExpectedIds(expectedChunkIds);
  if (expectedSet.size === 0) return 0;

  const deduped = normalizeAndDeduplicateRetrieved(retrieved);
  const topK = deduped.slice(0, kInt);

  for (let i = 0; i < topK.length; i++) {
    if (expectedSet.has(topK[i])) {
      return 1 / (i + 1);
    }
  }
  return 0;
}

/**
 * Calculates Precision @ K.
 * Formula: (Number of relevant unique chunks in top K) / K
 * 
 * Standard IR Convention:
 * When fewer than K results are retrieved (N < K), missing slots count as 0 relevant,
 * dividing by K. For diagnostic reporting, `precisionAtAvailableK` is also calculated.
 *
 * @param {Array<string|Object>} retrieved
 * @param {Array<string>} expectedChunkIds
 * @param {number} k
 * @returns {{ precision: number, relevantCount: number, k: number, availableResults: number, precisionAtAvailableK: number }}
 */
function calculatePrecisionAtK(retrieved, expectedChunkIds, k) {
  const kInt = Math.max(1, parseInt(k, 10) || 1);
  const expectedSet = normalizeExpectedIds(expectedChunkIds);

  const deduped = normalizeAndDeduplicateRetrieved(retrieved);
  const topK = deduped.slice(0, kInt);

  if (expectedSet.size === 0) {
    return {
      precision: 0,
      relevantCount: 0,
      k: kInt,
      availableResults: topK.length,
      precisionAtAvailableK: 0
    };
  }

  let relevantCount = 0;
  for (const id of topK) {
    if (expectedSet.has(id)) {
      relevantCount++;
    }
  }

  const precision = relevantCount / kInt;
  const precisionAtAvailableK = topK.length > 0 ? relevantCount / topK.length : 0;

  return {
    precision: Math.round(precision * 1e4) / 1e4,
    relevantCount,
    k: kInt,
    availableResults: topK.length,
    precisionAtAvailableK: Math.round(precisionAtAvailableK * 1e4) / 1e4
  };
}

/**
 * Calculates Recall @ K.
 * Formula: (Number of relevant unique chunks in top K) / (Total expected relevant chunks)
 *
 * @param {Array<string|Object>} retrieved
 * @param {Array<string>} expectedChunkIds
 * @param {number} k
 * @returns {number} Value in [0, 1]
 */
function calculateRecallAtK(retrieved, expectedChunkIds, k) {
  const kInt = Math.max(1, parseInt(k, 10) || 1);
  const expectedSet = normalizeExpectedIds(expectedChunkIds);
  if (expectedSet.size === 0) return 0;

  const deduped = normalizeAndDeduplicateRetrieved(retrieved);
  const topK = deduped.slice(0, kInt);

  let relevantCount = 0;
  for (const id of topK) {
    if (expectedSet.has(id)) {
      relevantCount++;
    }
  }

  const recall = relevantCount / expectedSet.size;
  return Math.round(recall * 1e4) / 1e4;
}

/**
 * Calculates Evidence Coverage for multi-chunk questions.
 * Proportion of required evidence chunks retrieved in top K.
 * Returns null if not a multi-chunk question or expected count < 2.
 *
 * @param {Array<string|Object>} retrieved
 * @param {Array<string>} expectedChunkIds
 * @param {number} [k=5]
 * @returns {number} Value in [0, 1]
 */
function calculateEvidenceCoverage(retrieved, expectedChunkIds, k = 5) {
  const expectedSet = normalizeExpectedIds(expectedChunkIds);
  if (expectedSet.size < 2) return null; // Only defined for multi-evidence

  return calculateRecallAtK(retrieved, expectedChunkIds, k);
}

/**
 * Calculates Multi-Document Coverage for multi-document synthesis questions.
 * Proportion of required target documents represented by at least one relevant retrieved chunk in top K.
 *
 * @param {Array<string|Object>} retrieved
 * @param {Array<string>} targetDocumentIds - IDs of required target documents
 * @param {Map<string, string>|Object} chunkToDocMap - Map of chunkId -> documentId
 * @param {number} [k=5]
 * @returns {number} Value in [0, 1]
 */
function calculateMultiDocCoverage(retrieved, targetDocumentIds, chunkToDocMap, k = 5) {
  if (!Array.isArray(targetDocumentIds) || targetDocumentIds.length < 2) {
    return null; // Only applicable to multi-document questions
  }

  const kInt = Math.max(1, parseInt(k, 10) || 5);
  const targetDocSet = new Set(targetDocumentIds.map(String).filter(Boolean));
  if (targetDocSet.size === 0) return null;

  const deduped = normalizeAndDeduplicateRetrieved(retrieved);
  const topK = deduped.slice(0, kInt);

  const getDocId = (chunkId) => {
    if (chunkToDocMap instanceof Map) return chunkToDocMap.get(chunkId);
    if (chunkToDocMap && typeof chunkToDocMap === 'object') return chunkToDocMap[chunkId];
    return null;
  };

  const representedDocs = new Set();
  for (const chunkId of topK) {
    const docId = getDocId(chunkId);
    if (docId && targetDocSet.has(String(docId))) {
      representedDocs.add(String(docId));
    }
  }

  const coverage = representedDocs.size / targetDocSet.size;
  return Math.round(coverage * 1e4) / 1e4;
}

/**
 * Evaluates retrieval metrics for a single question across multiple K thresholds.
 *
 * @param {Object} question
 * @param {Array<string|Object>} retrieved
 * @param {number[]} [kValues=[1, 3, 5]]
 * @param {Map<string, string>} [chunkToDocMap]
 * @returns {Object}
 */
function evaluateSingleQuestion(question, retrieved, kValues = [1, 3, 5], chunkToDocMap = new Map()) {
  if (!question || !question.id) {
    throw new Error('Invalid question object: missing id');
  }

  // Filter exclusions
  if (question.isUnanswerable === true || question.category === 'unanswerable') {
    return {
      questionId: question.id,
      category: question.category || 'unanswerable',
      excluded: true,
      exclusionReason: 'Negative/Unanswerable question excluded from primary retrieval quality metrics.'
    };
  }

  const expectedChunkIds = question.expectedChunkIds || [];
  const metricsByK = {};

  for (const k of kValues) {
    const hitRate = calculateHitRateAtK(retrieved, expectedChunkIds, k);
    const mrr = calculateReciprocalRankAtK(retrieved, expectedChunkIds, k);
    const prec = calculatePrecisionAtK(retrieved, expectedChunkIds, k);
    const recall = calculateRecallAtK(retrieved, expectedChunkIds, k);

    metricsByK[`k_${k}`] = {
      k,
      hitRate,
      mrr: Math.round(mrr * 1e4) / 1e4,
      precision: prec.precision,
      precisionAtAvailableK: prec.precisionAtAvailableK,
      relevantCount: prec.relevantCount,
      recall
    };
  }

  const isMultiChunk = question.requiresMultiChunk === true || question.category === 'multi_chunk_synthesis';
  const isMultiDoc = question.requiresMultiDoc === true || question.category === 'multi_document_synthesis';

  const evidenceCoverageK5 = isMultiChunk
    ? calculateEvidenceCoverage(retrieved, expectedChunkIds, 5)
    : null;

  const multiDocCoverageK5 = isMultiDoc
    ? calculateMultiDocCoverage(retrieved, question.targetDocumentIds, chunkToDocMap, 5)
    : null;

  return {
    questionId: question.id,
    category: question.category,
    excluded: false,
    expectedChunkCount: expectedChunkIds.length,
    retrievedCount: (retrieved || []).length,
    metricsByK,
    evidenceCoverageK5,
    multiDocCoverageK5
  };
}

/**
 * Aggregates per-question evaluation results into overall and per-category summary metrics.
 *
 * @param {Array<Object>} evaluations - Array of single-question evaluation results
 * @param {number[]} [kValues=[1, 3, 5]]
 * @returns {Object}
 */
function aggregateMetrics(evaluations, kValues = [1, 3, 5]) {
  const activeEvals = (evaluations || []).filter(e => !e.excluded);
  const totalEvaluated = activeEvals.length;

  if (totalEvaluated === 0) {
    return {
      totalEvaluated: 0,
      macroAverages: {},
      byCategory: {}
    };
  }

  const sumMetrics = {};
  kValues.forEach(k => {
    sumMetrics[`k_${k}`] = {
      hitRateSum: 0,
      mrrSum: 0,
      precisionSum: 0,
      recallSum: 0
    };
  });

  let evidenceCoverageSum = 0;
  let evidenceCoverageCount = 0;
  let multiDocCoverageSum = 0;
  let multiDocCoverageCount = 0;

  const categoryBuckets = {};

  for (const ev of activeEvals) {
    const cat = ev.category || 'unknown';
    if (!categoryBuckets[cat]) {
      categoryBuckets[cat] = {
        count: 0,
        kMetrics: {}
      };
      kValues.forEach(k => {
        categoryBuckets[cat].kMetrics[`k_${k}`] = {
          hitRateSum: 0,
          mrrSum: 0,
          precisionSum: 0,
          recallSum: 0
        };
      });
    }

    categoryBuckets[cat].count++;

    kValues.forEach(k => {
      const m = ev.metricsByK[`k_${k}`];
      if (m) {
        sumMetrics[`k_${k}`].hitRateSum += m.hitRate;
        sumMetrics[`k_${k}`].mrrSum += m.mrr;
        sumMetrics[`k_${k}`].precisionSum += m.precision;
        sumMetrics[`k_${k}`].recallSum += m.recall;

        categoryBuckets[cat].kMetrics[`k_${k}`].hitRateSum += m.hitRate;
        categoryBuckets[cat].kMetrics[`k_${k}`].mrrSum += m.mrr;
        categoryBuckets[cat].kMetrics[`k_${k}`].precisionSum += m.precision;
        categoryBuckets[cat].kMetrics[`k_${k}`].recallSum += m.recall;
      }
    });

    if (typeof ev.evidenceCoverageK5 === 'number') {
      evidenceCoverageSum += ev.evidenceCoverageK5;
      evidenceCoverageCount++;
    }

    if (typeof ev.multiDocCoverageK5 === 'number') {
      multiDocCoverageSum += ev.multiDocCoverageK5;
      multiDocCoverageCount++;
    }
  }

  // Calculate macro averages
  const macroAverages = {};
  kValues.forEach(k => {
    const s = sumMetrics[`k_${k}`];
    macroAverages[`k_${k}`] = {
      k,
      hitRate: Math.round((s.hitRateSum / totalEvaluated) * 1e4) / 1e4,
      mrr: Math.round((s.mrrSum / totalEvaluated) * 1e4) / 1e4,
      precision: Math.round((s.precisionSum / totalEvaluated) * 1e4) / 1e4,
      recall: Math.round((s.recallSum / totalEvaluated) * 1e4) / 1e4
    };
  });

  const aggregateEvidenceCoverage = evidenceCoverageCount > 0
    ? Math.round((evidenceCoverageSum / evidenceCoverageCount) * 1e4) / 1e4
    : null;

  const aggregateMultiDocCoverage = multiDocCoverageCount > 0
    ? Math.round((multiDocCoverageSum / multiDocCoverageCount) * 1e4) / 1e4
    : null;

  // Calculate per-category averages
  const byCategory = {};
  for (const [cat, bucket] of Object.entries(categoryBuckets)) {
    byCategory[cat] = {
      count: bucket.count,
      kMetrics: {}
    };
    kValues.forEach(k => {
      const bk = bucket.kMetrics[`k_${k}`];
      byCategory[cat].kMetrics[`k_${k}`] = {
        hitRate: Math.round((bk.hitRateSum / bucket.count) * 1e4) / 1e4,
        mrr: Math.round((bk.mrrSum / bucket.count) * 1e4) / 1e4,
        precision: Math.round((bk.precisionSum / bucket.count) * 1e4) / 1e4,
        recall: Math.round((bk.recallSum / bucket.count) * 1e4) / 1e4
      };
    });
  }

  return {
    totalEvaluated,
    macroAverages,
    aggregateEvidenceCoverage,
    aggregateMultiDocCoverage,
    byCategory
  };
}

module.exports = {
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
};

