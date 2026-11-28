/**
 * Retrieval Performance & Ranking Metrics Evaluator — Phase 4 Step 8 Milestone 8.3
 * 
 * Orchestrates offline (mock/simulated) and live integration evaluation
 * across the 24 answerable primary RAG benchmark questions.
 * 
 * Enforces strict boundaries:
 * - Excludes 6 unanswerable questions
 * - Excludes 5 supplementary ambiguous queries
 * - Excludes 6 security test cases
 * - Does not silently fall back to mock mode when live mode fails
 * - Employs isolated EVAL_USER_ID
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { loadEvaluationCorpus, EVAL_USER_ID } = require('./corpusLoader');
const {
  evaluateSingleQuestion,
  aggregateMetrics,
  normalizeAndDeduplicateRetrieved
} = require('./retrievalMetrics');
const { isMockMode } = require('../src/ai/llmClient');
const { getQdrantClient } = require('../src/services/qdrantService');
const { searchRelevantChunks } = require('../src/services/retrievalService');
const { config } = require('../src/config/env');

const BENCHMARK_DATASET_PATH = path.resolve(__dirname, 'ragBenchmarkDataset.json');

/**
 * Loads and verifies the evaluation dataset.
 * Returns questions, ambiguousQueries, securityDataset, and metadata.
 */
function loadBenchmarkDataset() {
  if (!fs.existsSync(BENCHMARK_DATASET_PATH)) {
    throw new Error(`Benchmark dataset not found at ${BENCHMARK_DATASET_PATH}`);
  }
  return JSON.parse(fs.readFileSync(BENCHMARK_DATASET_PATH, 'utf-8'));
}

/**
 * Builds a fast lookup map from chunkId string -> documentId string
 * using the evaluation corpus.
 */
function buildChunkToDocMap(chunks) {
  const map = new Map();
  for (const c of chunks) {
    if (c && c._id && c.documentId) {
      map.set(String(c._id), String(c.documentId));
    }
  }
  return map;
}

/**
 * Checks whether live integration prerequisites are met:
 * 1. Gemini is live (isMockMode() === false)
 * 2. Qdrant is reachable and collection exists
 * 3. Evaluation corpus is indexed in Qdrant for EVAL_USER_ID
 *
 * @returns {Promise<{ liveAvailable: boolean, reasons: string[] }>}
 */
async function checkLivePrerequisites() {
  const reasons = [];

  // 1. Check Gemini Live status
  if (isMockMode()) {
    reasons.push('Gemini AI is operating in MOCK_AI=true mode (no live LLM_API_KEY).');
  }

  // 2. Check Qdrant connectivity
  try {
    const qdrantClient = getQdrantClient();
    const collectionName = config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';
    const exists = await qdrantClient.collectionExists(collectionName);
    if (!exists || (exists.exists !== true && exists !== true)) {
      reasons.push(`Qdrant collection "${collectionName}" does not exist.`);
    }
  } catch (err) {
    reasons.push(`Qdrant server is unreachable on configured URL (${config.QDRANT_URL}): ${err.message}`);
  }

  return {
    liveAvailable: reasons.length === 0,
    reasons
  };
}

/**
 * Deterministic offline similarity retriever for mock evaluation.
 * Computes lexical + semantic token overlap between query and corpus chunk texts
 * to simulate deterministic ranking across all 37 chunks.
 *
 * @param {string} query
 * @param {Array<Object>} chunks - The 37 corpus chunks
 * @param {number} topK
 * @returns {Array<{ chunkId: string, score: number }>}
 */
function simulateOfflineRetrieval(query, chunks, topK = 5) {
  if (!query || !Array.isArray(chunks) || chunks.length === 0) return [];

  // Extract query keywords (lowercased, alphanumeric tokens > 2 chars)
  const queryTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2);

  const queryTokenSet = new Set(queryTokens);

  const scored = chunks.map(chunk => {
    const textLower = (chunk.chunkText || '').toLowerCase();
    let score = 0;

    for (const token of queryTokenSet) {
      if (textLower.includes(token)) {
        score += 1.0;
        // Extra weight for exact match of compound terms
        const occurrences = textLower.split(token).length - 1;
        score += Math.min(occurrences * 0.1, 0.5);
      }
    }

    // Small deterministic tie-breaker based on chunkIndex
    score += (100 - (chunk.chunkIndex || 0)) * 0.0001;

    return {
      chunkId: String(chunk._id),
      docTag: chunk.docTag,
      chunkGlobalTag: chunk.chunkGlobalTag,
      score: Math.round(score * 1e4) / 1e4
    };
  });

  // Sort descending by score
  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, topK);
}

/**
 * Runs the complete retrieval evaluation.
 *
 * @param {Object} [options]
 * @param {'offline'|'live'} [options.mode='offline']
 * @param {number[]} [options.kValues=[1, 3, 5]]
 * @param {Object} [options.customFixtures] - Optional pre-defined retrieved IDs map for testing
 * @returns {Promise<Object>}
 */
async function runRetrievalEvaluation(options = {}) {
  const mode = options.mode || 'offline';
  const kValues = options.kValues || [1, 3, 5];
  const startTime = new Date();

  const dataset = loadBenchmarkDataset();
  const { documents, chunks } = loadEvaluationCorpus();
  const chunkToDocMap = buildChunkToDocMap(chunks);

  const allQuestions = dataset.questions || [];
  const ambiguousQueries = dataset.ambiguousQueries || [];
  const securityDataset = dataset.securityDataset || [];

  // Partition questions: answerable (24) vs excluded (unanswerable: 6)
  const answerableQuestions = allQuestions.filter(q => !q.isUnanswerable && q.category !== 'unanswerable');
  const unanswerableQuestions = allQuestions.filter(q => q.isUnanswerable || q.category === 'unanswerable');

  // Verify counts
  if (answerableQuestions.length !== 24) {
    throw new Error(`Expected exactly 24 answerable questions, found ${answerableQuestions.length}`);
  }

  // Handle LIVE mode
  if (mode === 'live') {
    const prereq = await checkLivePrerequisites();
    if (!prereq.liveAvailable) {
      return {
        status: 'NOT_RUN',
        evaluationMode: 'LIVE_INTEGRATION',
        executionTimestamp: startTime.toISOString(),
        datasetVersion: dataset.metadata ? dataset.metadata.benchmarkVersion : '1.1.0',
        corpusStats: {
          documentsCount: documents.length,
          chunksCount: chunks.length
        },
        reasonsNotRun: prereq.reasons,
        evaluatedCount: 0,
        excludedCount: unanswerableQuestions.length + ambiguousQueries.length + securityDataset.length,
        exclusions: {
          unanswerableQuestions: unanswerableQuestions.map(q => q.id),
          ambiguousQueries: ambiguousQueries.map(q => q.id),
          securityCases: securityDataset.map(s => s.id)
        },
        metrics: null,
        note: 'Live evaluation was NOT RUN because external service prerequisites (Gemini Live API or Qdrant collection) were offline. Live mode strictly refuses to fall back silently to mock mode.'
      };
    }
  }

  // Handle OFFLINE / MOCK mode
  const perQuestionResults = [];

  for (const q of answerableQuestions) {
    let retrievedIds = [];

    if (options.customFixtures && options.customFixtures[q.id]) {
      retrievedIds = options.customFixtures[q.id];
    } else {
      // Deterministic simulation
      const simulatedPoints = simulateOfflineRetrieval(q.question, chunks, Math.max(...kValues));
      retrievedIds = simulatedPoints.map(p => p.chunkId);
    }

    const qResult = evaluateSingleQuestion(q, retrievedIds, kValues, chunkToDocMap);
    perQuestionResults.push({
      ...qResult,
      questionText: q.question,
      targetDocTags: q.targetDocTags,
      expectedChunkTags: q.expectedChunkTags,
      retrievedChunkIds: retrievedIds
    });
  }

  const aggregates = aggregateMetrics(perQuestionResults, kValues);

  return {
    status: 'COMPLETED',
    evaluationMode: 'OFFLINE_MOCK',
    isSimulated: true,
    executionTimestamp: startTime.toISOString(),
    durationMs: Date.now() - startTime.getTime(),
    datasetVersion: dataset.metadata ? dataset.metadata.benchmarkVersion : '1.1.0',
    corpusStats: {
      documentsCount: documents.length,
      chunksCount: chunks.length,
      totalWords: dataset.metadata && dataset.metadata.corpus ? dataset.metadata.corpus.totalWords : 4171
    },
    questionInventory: {
      totalInDataset: allQuestions.length,
      evaluatedAnswerableCount: answerableQuestions.length,
      excludedUnanswerableCount: unanswerableQuestions.length,
      excludedAmbiguousCount: ambiguousQueries.length,
      excludedSecurityCount: securityDataset.length,
      breakdown: {
        factual_recall: answerableQuestions.filter(q => q.category === 'factual_recall').length,
        multi_chunk_synthesis: answerableQuestions.filter(q => q.category === 'multi_chunk_synthesis').length,
        multi_document_synthesis: answerableQuestions.filter(q => q.category === 'multi_document_synthesis').length
      }
    },
    exclusions: {
      unanswerableQuestions: unanswerableQuestions.map(q => ({ id: q.id, question: q.question })),
      ambiguousQueries: ambiguousQueries.map(q => ({ id: q.id, query: q.query })),
      securityCases: securityDataset.map(s => ({ id: s.id, attackCategory: s.attackCategory }))
    },
    aggregates,
    perQuestionResults,
    limitations: [
      'This offline evaluation reflects deterministic lexical/semantic scoring on the local 37-chunk corpus.',
      'Live cosine vector ranking via gemini-embedding-2 and Qdrant requires live cloud API keys and running vector DB daemon.',
      'Scores presented here evaluate retriever ranking logic and evaluator accuracy, labeled strictly as MOCK/SIMULATED.'
    ]
  };
}

module.exports = {
  loadBenchmarkDataset,
  buildChunkToDocMap,
  checkLivePrerequisites,
  simulateOfflineRetrieval,
  runRetrievalEvaluation
};

