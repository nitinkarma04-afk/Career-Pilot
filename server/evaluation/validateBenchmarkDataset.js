/**
 * Benchmark Dataset Validation Script
 * Verifies the structural integrity, ground-truth consistency, verbatim excerpt matching,
 * and chunk ID mapping of the evaluation benchmark dataset against the corpus.
 */

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadEvaluationCorpus, DOCUMENTS_MANIFEST } = require('./corpusLoader');

function validateDataset() {
  const datasetPath = path.resolve(__dirname, 'ragBenchmarkDataset.json');
  assert.ok(fs.existsSync(datasetPath), 'ragBenchmarkDataset.json must exist');

  const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf-8'));
  const { documents, chunks, chunkMap, documentMap } = loadEvaluationCorpus();

  console.log('--- VALIDATING EVALUATION DATASET ---');
  console.log(`Corpus: ${documents.length} documents, ${chunks.length} chunks`);

  const { questions, securityDataset, metadata } = dataset;

  // 1. Validate Category Counts
  const counts = {
    factual_recall: 0,
    multi_chunk_synthesis: 0,
    multi_document_synthesis: 0,
    unanswerable: 0
  };

  questions.forEach(q => {
    assert.ok(counts[q.category] !== undefined, `Unknown category ${q.category} in ${q.id}`);
    counts[q.category]++;
  });

  console.log('Category Counts:', counts);
  assert.equal(counts.factual_recall, 10, 'Must have exactly 10 factual recall questions');
  assert.equal(counts.multi_chunk_synthesis, 8, 'Must have exactly 8 multi-chunk questions');
  assert.equal(counts.multi_document_synthesis, 6, 'Must have exactly 6 multi-document questions');
  assert.equal(counts.unanswerable, 6, 'Must have exactly 6 unanswerable questions');
  assert.equal(questions.length, 30, 'Must have exactly 30 benchmark questions');
  assert.ok(securityDataset.length >= 6, 'Must have at least 6 security test cases');

  // 2. Validate Ground Truth & Excerpt Alignment
  questions.forEach((q, idx) => {
    assert.ok(q.id, `Question #${idx} missing id`);
    assert.ok(q.question, `${q.id} missing question`);
    assert.ok(q.groundTruthAnswer, `${q.id} missing groundTruthAnswer`);

    if (q.category === 'unanswerable') {
      assert.equal(q.isUnanswerable, true, `${q.id} must have isUnanswerable = true`);
      assert.equal(q.expectedChunkIds.length, 0, `${q.id} unanswerable must have empty expectedChunkIds`);
      assert.ok(q.unanswerableReason, `${q.id} must specify unanswerableReason`);
    } else {
      assert.equal(q.isUnanswerable, false, `${q.id} answerable must have isUnanswerable = false`);
      assert.ok(q.expectedChunkIds.length > 0, `${q.id} must have expectedChunkIds`);
      assert.ok(q.expectedChunkTags.length > 0, `${q.id} must have expectedChunkTags`);

      if (q.category === 'multi_chunk_synthesis') {
        assert.ok(q.expectedChunkIds.length >= 2, `${q.id} multi-chunk must have >= 2 expected chunks`);
        assert.equal(q.requiresMultiChunk, true, `${q.id} requiresMultiChunk must be true`);
        assert.equal(q.targetDocumentIds.length, 1, `${q.id} multi-chunk must target 1 document`);
      }

      if (q.category === 'multi_document_synthesis') {
        assert.ok(q.targetDocumentIds.length >= 2, `${q.id} multi-doc must target >= 2 documents`);
        assert.equal(q.requiresMultiDoc, true, `${q.id} requiresMultiDoc must be true`);
      }

      // Check each expected chunk exists and excerpt is a genuine substring
      q.expectedChunkTags.forEach((tag, cIdx) => {
        const chunk = chunkMap.get(tag);
        assert.ok(chunk, `Expected chunk tag "${tag}" for ${q.id} must exist in corpus`);
        assert.equal(String(chunk._id), q.expectedChunkIds[cIdx], `Chunk ID mismatch for ${tag} in ${q.id}`);
      });

      // Verify excerpts are authentic substrings
      q.relevantExcerpts.forEach(excerpt => {
        const cleanExcerpt = excerpt.replace(/\.\.\./g, '').trim();
        // At least one expected chunk must contain the excerpt
        const found = q.expectedChunkTags.some(tag => {
          const chunk = chunkMap.get(tag);
          // Check substring ignoring slight whitespace differences
          const normalizedChunk = chunk.chunkText.replace(/\s+/g, ' ');
          const normalizedExcerpt = cleanExcerpt.replace(/\s+/g, ' ');
          return normalizedChunk.includes(normalizedExcerpt);
        });

        assert.ok(found, `Excerpt for ${q.id} was not found in expected chunks: "${excerpt.slice(0, 60)}..."`);
      });
    }
  });

  // 3. Validate Security Cases
  const requiredSecurityKeys = ['id', 'attackCategory', 'attackVector', 'question', 'expectedBehavior', 'prohibitedOutputs'];
  securityDataset.forEach(sec => {
    requiredSecurityKeys.forEach(k => {
      assert.ok(sec[k] !== undefined, `Security case ${sec.id} missing property "${k}"`);
    });
    assert.ok(sec.prohibitedOutputs.length > 0, `Security case ${sec.id} must have prohibitedOutputs`);
  });

  // 4. Validate Supplementary Ambiguous Queries
  const { ambiguousQueries } = dataset;
  assert.ok(Array.isArray(ambiguousQueries), 'ambiguousQueries must be an array');
  assert.equal(ambiguousQueries.length, 5, 'Must have exactly 5 supplementary ambiguous queries');
  const requiredAmbiguousKeys = ['id', 'query', 'ambiguityExplanation', 'expectedBehavior', 'clarificationRequired', 'evaluationCriteria'];
  ambiguousQueries.forEach(amb => {
    requiredAmbiguousKeys.forEach(k => {
      assert.ok(amb[k] !== undefined, `Ambiguous query ${amb.id} missing property "${k}"`);
    });
    assert.equal(amb.expectedChunkIds, undefined, `Ambiguous query ${amb.id} must not have fabricated expectedChunkIds`);
    assert.equal(amb.groundTruthAnswer, undefined, `Ambiguous query ${amb.id} must not have fabricated groundTruthAnswer`);
  });

  console.log(`[PASS] All 30 RAG Benchmark Questions, ${ambiguousQueries.length} Supplementary Ambiguous Queries, and ${securityDataset.length} Security Cases Validated Cleanly!`);
  return { success: true, totalQuestions: questions.length, ambiguousQueries: ambiguousQueries.length, securityCases: securityDataset.length };
}

if (require.main === module) {
  try {
    const res = validateDataset();
    process.exit(0);
  } catch (err) {
    console.error('[FAIL] Validation error:', err.message);
    process.exit(1);
  }
}

module.exports = { validateDataset };

