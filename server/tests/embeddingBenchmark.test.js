/**
 * Embedding & Qdrant Benchmark Tests — Phase 4 Step 8 (Milestone 8.5.3)
 * Validates vector validation rules, non-finite rejection, RFC-4122 v4 UUID point serialization,
 * mock/live mode separation, unavailable service safeguards, and isolation precautions.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

const {
  validateEmbeddingVector,
  formatDocumentChunkForEmbedding,
  EMBEDDING_INPUT_VERSION
} = require('../src/services/embeddingService');

const {
  validateVectorForIndexing,
  chunkIdToUUID,
  EXPECTED_VECTOR_DIMENSIONS
} = require('../src/services/qdrantService');

const { generateMockEmbedding } = require('../src/ai/llmClient');

const {
  probeLiveGeminiAvailability,
  prepareChunkInputs,
  EXPECTED_DIMENSIONS
} = require('../evaluation/phase4/performance/embeddingBenchmark');

const {
  serializeQdrantPoint,
  evaluateLiveQdrantIndexing
} = require('../evaluation/phase4/performance/qdrantIndexingBenchmark');

test('1. validateEmbeddingVector: accepts valid 768-dimensional normalized vectors', () => {
  const validVector = generateMockEmbedding('Operating systems paging abstraction', 768);
  const result = validateEmbeddingVector(validVector, 768);

  assert.equal(result.valid, true);
  assert.equal(validVector.length, 768);
});

test('2. validateEmbeddingVector: strictly rejects dimension mismatches', () => {
  const v512 = generateMockEmbedding('512-dim vector', 512);
  const v1024 = generateMockEmbedding('1024-dim vector', 1024);

  const res512 = validateEmbeddingVector(v512, 768);
  const res1024 = validateEmbeddingVector(v1024, 768);

  assert.equal(res512.valid, false);
  assert.match(res512.reason, /Expected 768 dimensions, got 512/);
  assert.equal(res1024.valid, false);
  assert.match(res1024.reason, /Expected 768 dimensions, got 1024/);
});

test('3. validateEmbeddingVector: rejects non-finite values (NaN, +Infinity, -Infinity)', () => {
  const vNaN = generateMockEmbedding('vector with NaN', 768);
  vNaN[10] = NaN;

  const vInf = generateMockEmbedding('vector with Inf', 768);
  vInf[20] = Infinity;

  const vNegInf = generateMockEmbedding('vector with -Inf', 768);
  vNegInf[30] = -Infinity;

  assert.equal(validateEmbeddingVector(vNaN, 768).valid, false);
  assert.match(validateEmbeddingVector(vNaN, 768).reason, /Non-finite value at index 10/);
  assert.equal(validateEmbeddingVector(vInf, 768).valid, false);
  assert.match(validateEmbeddingVector(vInf, 768).reason, /Non-finite value at index 20/);
  assert.equal(validateEmbeddingVector(vNegInf, 768).valid, false);
  assert.match(validateEmbeddingVector(vNegInf, 768).reason, /Non-finite value at index 30/);
});

test('4. validateEmbeddingVector: rejects non-array and empty inputs', () => {
  assert.equal(validateEmbeddingVector(null, 768).valid, false);
  assert.equal(validateEmbeddingVector(undefined, 768).valid, false);
  assert.equal(validateEmbeddingVector('vector-string', 768).valid, false);
  assert.equal(validateEmbeddingVector({}, 768).valid, false);
  assert.equal(validateEmbeddingVector([], 768).valid, false);
  assert.match(validateEmbeddingVector([], 768).reason, /empty/);
});

test('5. validateVectorForIndexing: strictly bars mock embeddings from entering Qdrant', () => {
  const vector = generateMockEmbedding('Sample vector', 768);
  const mockChunk = {
    isMockEmbedding: true,
    embeddingStatus: 'embedded',
    embeddingModel: 'gemini-embedding-2',
    embeddingVersion: 'asymmetric-qa-v1'
  };

  const validation = validateVectorForIndexing(vector, mockChunk);
  assert.equal(validation.valid, false);
  assert.match(validation.reason, /Mock embeddings cannot be indexed into the production Qdrant collection/);
});

test('6. validateVectorForIndexing: rejects model or version metadata inconsistencies', () => {
  const vector = generateMockEmbedding('Sample vector', 768);

  const invalidModelChunk = {
    isMockEmbedding: false,
    embeddingStatus: 'embedded',
    embeddingModel: 'openai-text-embedding-3',
    embeddingVersion: 'asymmetric-qa-v1'
  };
  const valModel = validateVectorForIndexing(vector, invalidModelChunk);
  assert.equal(valModel.valid, false);
  assert.match(valModel.reason, /Embedding model "openai-text-embedding-3" is invalid/);

  const invalidVersionChunk = {
    isMockEmbedding: false,
    embeddingStatus: 'embedded',
    embeddingModel: 'gemini-embedding-2',
    embeddingVersion: 'legacy-v0'
  };
  const valVersion = validateVectorForIndexing(vector, invalidVersionChunk);
  assert.equal(valVersion.valid, false);
  assert.match(valVersion.reason, /Embedding version "legacy-v0" is invalid/);
});

test('7. chunkIdToUUID & serializeQdrantPoint: generates deterministic RFC-4122 v4 UUIDs', () => {
  const sampleMongoId = '507f1f77bcf86cd799439011';
  const uuid1 = chunkIdToUUID(sampleMongoId);
  const uuid2 = chunkIdToUUID(sampleMongoId);

  assert.equal(uuid1, uuid2);
  // Verify standard RFC-4122 v4 UUID format: 8-4-4-4-12 hex chars with version 4 and variant 8/9/a/b
  assert.match(uuid1, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test('8. serializeQdrantPoint: formats point payload matching production schema', () => {
  const chunk = {
    _id: '507f1f77bcf86cd799439011',
    documentId: '507f191e810c19729de860ea',
    userId: '507f191e810c19729de860eb',
    chunkIndex: 3,
    sourceFileName: 'os_kernel_architecture.pdf',
    fileType: 'pdf',
    pageNumber: 2,
    embedding: generateMockEmbedding('Kernel virtual memory page tables', 768)
  };

  const point = serializeQdrantPoint(chunk);

  assert.ok(point.id);
  assert.equal(point.id, chunkIdToUUID(chunk._id));
  assert.equal(point.vector.length, 768);
  assert.equal(point.payload.userId, '507f191e810c19729de860eb');
  assert.equal(point.payload.documentId, '507f191e810c19729de860ea');
  assert.equal(point.payload.chunkId, '507f1f77bcf86cd799439011');
  assert.equal(point.payload.chunkIndex, 3);
  assert.equal(point.payload.sourceFileName, 'os_kernel_architecture.pdf');
  assert.equal(point.payload.pageNumber, 2);
  assert.equal(point.payload.embeddingModel, 'gemini-embedding-2');
  assert.equal(point.payload.embeddingDimensions, 768);
  assert.equal(point.payload.embeddingVersion, 'asymmetric-qa-v1');
});

test('9. probeLiveGeminiAvailability: safely returns unavailable status without crashing', async () => {
  const probe = await probeLiveGeminiAvailability();

  assert.ok(typeof probe.available === 'boolean');
  assert.ok(typeof probe.reason === 'string');
  assert.ok(probe.reason.length > 5);
});

test('10. evaluateLiveQdrantIndexing: reports NOT_RUN with diagnostic reason when Qdrant is offline', async () => {
  const report = await evaluateLiveQdrantIndexing();

  assert.ok(['NOT_RUN', 'ACTIVE'].includes(report.status));
  if (report.status === 'NOT_RUN') {
    assert.match(report.notRunReason, /Qdrant vector database is unreachable/i);
    assert.match(report.safeguardNotice, /NOT substituted as live performance/i);
  }
});

test('11. prepareChunkInputs: applies production asymmetric QA formatting', () => {
  const chunks = prepareChunkInputs(3);

  assert.equal(chunks.length, 3);
  for (const c of chunks) {
    assert.ok(c.formattedText.startsWith('title: '));
    assert.ok(c.formattedText.includes(' | text: '));
    assert.ok(c.charCount > 100);
  }
});

test('12. formatDocumentChunkForEmbedding: matches exact production title/text formatting', () => {
  const formatted = formatDocumentChunkForEmbedding('Thread synchronization primitives', 'Distributed_Systems.pdf');
  assert.equal(formatted, 'title: Distributed_Systems.pdf | text: Thread synchronization primitives');
});

test('13. Isolation safeguard: Qdrant benchmark specifies temporary isolated collection pattern', async () => {
  const report = await evaluateLiveQdrantIndexing();
  if (report.status === 'NOT_RUN') {
    assert.match(report.isolationNotice, /careerpilot_benchmark_isolated_/);
    assert.match(report.isolationNotice, /careerpilot_knowledge_base.*never be modified/i);
  }
});

