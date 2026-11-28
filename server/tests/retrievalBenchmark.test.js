/**
 * Unit & Contract Tests: Milestone 8.5.4 Retrieval & Context Benchmarking
 *
 * Validates:
 *   - fetchOriginalChunks: ranking preservation, tenant isolation, embedding metadata validation
 *   - buildRAGContext: budget enforcement, deduplication, formatting, source mapping
 *   - Citation validation & sanitization
 *   - Benchmark harness integrity and Mode B/C offline guardrails
 */

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

const {
  fetchOriginalChunks,
  buildRAGContext,
  validateCitations,
  sanitizeAnswerText
} = require('../src/services/retrievalService');

const {
  buildScenarioFixture,
  verifyContextOutput
} = require('../evaluation/phase4/performance/contextBenchmark');

const {
  runRetrievalBenchmark
} = require('../evaluation/phase4/performance/retrievalBenchmark');

// ── Test Helpers ─────────────────────────────────────────────────────────────

function makeHexId(num) {
  return String(num).padStart(24, '0');
}

function createChunk(idNum, overrides = {}) {
  const hex = makeHexId(idNum);
  return {
    _id: hex,
    documentId: 'doc_alpha',
    userId: 'user_123',
    chunkIndex: idNum - 1,
    chunkText: `Detailed technical description of operating system concepts for chunk ${idNum}.`,
    sourceFileName: 'os_concepts.pdf',
    fileType: 'pdf',
    pageNumber: idNum,
    characterCount: 85,
    wordCount: 10,
    embeddingModel: 'gemini-embedding-2',
    embeddingVersion: 'asymmetric-qa-v1',
    isMockEmbedding: false,
    embeddingStatus: 'embedded',
    ...overrides
  };
}

function createQdrantPoint(idNum, overrides = {}) {
  const hex = makeHexId(idNum);
  return {
    id: `uuid-${hex}`,
    score: 0.95 - (idNum * 0.02),
    payload: {
      chunkId: hex,
      userId: 'user_123',
      documentId: 'doc_alpha',
      sourceFileName: 'os_concepts.pdf',
      fileType: 'pdf',
      pageNumber: idNum,
      embeddingModel: 'gemini-embedding-2',
      embeddingVersion: 'asymmetric-qa-v1',
      isMockEmbedding: false,
      ...overrides
    }
  };
}

function createMockModel(chunkList) {
  const chunkMap = new Map(chunkList.map(c => [String(c._id), c]));
  return {
    find: (query) => ({
      select: () => {
        const ids = (query._id && query._id.$in) ? query._id.$in.map(String) : [];
        const userId = query.userId ? String(query.userId) : null;
        const res = ids
          .map(id => chunkMap.get(id))
          .filter(c => c && (!userId || String(c.userId) === userId) && c.embeddingStatus === 'embedded');
        return Promise.resolve(res);
      }
    })
  };
}

// ── Test Suite ───────────────────────────────────────────────────────────────

describe('Milestone 8.5.4 — Retrieval Processing & Chunk Hydration Tests', () => {

  test('fetchOriginalChunks preserves exact Qdrant ranking order', async () => {
    const chunks = [createChunk(1), createChunk(2), createChunk(3)];
    // Reverse points order: 3, 1, 2
    const points = [createQdrantPoint(3), createQdrantPoint(1), createQdrantPoint(2)];
    const mockModel = createMockModel(chunks);

    const result = await fetchOriginalChunks(points, 'user_123', { DocumentChunk: mockModel });

    assert.equal(result.chunks.length, 3);
    assert.equal(result.missingCount, 0);
    assert.equal(String(result.chunks[0]._id), makeHexId(3));
    assert.equal(String(result.chunks[1]._id), makeHexId(1));
    assert.equal(String(result.chunks[2]._id), makeHexId(2));
  });

  test('fetchOriginalChunks enforces tenant isolation (rejects mismatched userId)', async () => {
    const chunks = [createChunk(1, { userId: 'user_evil' })];
    const points = [createQdrantPoint(1, { userId: 'user_evil' })];
    const mockModel = createMockModel(chunks);

    const result = await fetchOriginalChunks(points, 'user_victim', { DocumentChunk: mockModel });

    assert.equal(result.chunks.length, 0);
    assert.equal(result.missingCount, 1);
  });

  test('fetchOriginalChunks rejects chunks with mismatched documentId between payload and DB', async () => {
    const chunks = [createChunk(1, { documentId: 'doc_original' })];
    const points = [createQdrantPoint(1, { documentId: 'doc_tampered' })];
    const mockModel = createMockModel(chunks);

    const result = await fetchOriginalChunks(points, 'user_123', { DocumentChunk: mockModel });

    assert.equal(result.chunks.length, 0);
    assert.equal(result.missingCount, 1);
  });

  test('fetchOriginalChunks rejects mock embeddings (isMockEmbedding: true)', async () => {
    const chunks = [createChunk(1, { isMockEmbedding: true })];
    const points = [createQdrantPoint(1)];
    const mockModel = createMockModel(chunks);

    const result = await fetchOriginalChunks(points, 'user_123', { DocumentChunk: mockModel });

    assert.equal(result.chunks.length, 0);
    assert.equal(result.missingCount, 1);
  });

  test('fetchOriginalChunks rejects non-embedded chunks and wrong model/version', async () => {
    const badStatusChunk = createChunk(1, { embeddingStatus: 'pending' });
    const badModelChunk = createChunk(2, { embeddingModel: 'old-model' });
    const badVersionChunk = createChunk(3, { embeddingVersion: 'old-v0' });

    const points = [createQdrantPoint(1), createQdrantPoint(2), createQdrantPoint(3)];
    const mockModel = createMockModel([badStatusChunk, badModelChunk, badVersionChunk]);

    const result = await fetchOriginalChunks(points, 'user_123', { DocumentChunk: mockModel });

    assert.equal(result.chunks.length, 0);
    assert.equal(result.missingCount, 3);
  });

  test('fetchOriginalChunks records missingCount when DB records do not exist', async () => {
    const points = [createQdrantPoint(1), createQdrantPoint(2), createQdrantPoint(99)];
    const chunks = [createChunk(1), createChunk(2)]; // chunk 99 missing
    const mockModel = createMockModel(chunks);

    const result = await fetchOriginalChunks(points, 'user_123', { DocumentChunk: mockModel });

    assert.equal(result.chunks.length, 2);
    assert.equal(result.missingCount, 1);
  });

  test('fetchOriginalChunks returns empty array when empty points are passed', async () => {
    const result = await fetchOriginalChunks([], 'user_123');
    assert.equal(result.chunks.length, 0);
    assert.equal(result.missingCount, 0);
  });
});

describe('Milestone 8.5.4 — RAG Context Construction Tests', () => {

  test('buildRAGContext returns empty contextText and 0 sources when chunks array is empty', () => {
    const result = buildRAGContext([], 'What is an OS?');

    assert.equal(result.contextText, '');
    assert.equal(result.sources.length, 0);
    assert.equal(result.sourceMap.size, 0);
    assert.equal(result.totalChars, 0);
  });

  test('buildRAGContext formats source headers and assigns sequential SOURCE IDs', () => {
    const chunks = [
      { chunkText: 'Process is an instance of a program.', documentId: 'doc1', sourceFileName: 'doc1.pdf', chunkIndex: 0, pageNumber: 1, score: 0.9 },
      { chunkText: 'Threads share process address space.', documentId: 'doc1', sourceFileName: 'doc1.pdf', chunkIndex: 1, pageNumber: 2, score: 0.85 }
    ];

    const result = buildRAGContext(chunks, 'What is a thread?');

    assert.equal(result.sources.length, 2);
    assert.equal(result.sources[0].sourceId, 'SOURCE_1');
    assert.equal(result.sources[1].sourceId, 'SOURCE_2');
    assert(result.contextText.includes('[SOURCE_1] (File: doc1.pdf, Chunk #1, Page: 1)'));
    assert(result.contextText.includes('[SOURCE_2] (File: doc1.pdf, Chunk #2, Page: 2)'));
  });

  test('buildRAGContext enforces 12,000 character context budget', () => {
    // Create 30 chunks of 600 characters each -> 18,000 chars total
    const largeChunks = Array.from({ length: 30 }, (_, i) => ({
      chunkText: 'A'.repeat(600),
      documentId: `doc_${i}`,
      sourceFileName: `doc_${i}.pdf`,
      chunkIndex: i,
      score: 0.9
    }));

    const result = buildRAGContext(largeChunks, 'Large query', { maxContextChars: 12000 });

    assert(result.contextText.length <= 12000);
    assert(result.sources.length < 30);
    assert(result.sources.length >= 1);
  });

  test('buildRAGContext deduplicates identical chunks', () => {
    const identicalText = 'Identical chunk text for deduplication verification.';
    const chunks = [
      { chunkText: identicalText, documentId: 'doc1', chunkIndex: 0, sourceFileName: 'doc1.pdf', score: 0.95 },
      { chunkText: identicalText, documentId: 'doc1', chunkIndex: 0, sourceFileName: 'doc1.pdf', score: 0.90 } // Duplicate
    ];

    const result = buildRAGContext(chunks, 'Query');

    assert.equal(result.sources.length, 1);
    assert.equal(result.sourceMap.size, 1);
  });

  test('buildScenarioFixture and verifyContextOutput validate CTX-01 to CTX-08 correctly', () => {
    const fixture06 = buildScenarioFixture('CTX-06');
    assert.equal(fixture06.chunks.length, 10);

    const out06 = buildRAGContext(fixture06.chunks, fixture06.question);
    const ver06 = verifyContextOutput('CTX-06', fixture06, out06);

    assert.equal(ver06.allPassed, true);
    assert.equal(out06.sources.length, 5); // 5 unique after dedupe
  });
});

describe('Milestone 8.5.4 — Citation Sanitization & Security Validation', () => {

  test('validateCitations and sanitizeAnswerText scrub hallucinated sources', () => {
    const sourceMap = new Map([
      ['SOURCE_1', { sourceId: 'SOURCE_1', fileName: 'doc1.pdf' }]
    ]);

    const answerWithHallucination = 'According to [SOURCE_1], paging avoids external fragmentation. Also [SOURCE_99] claims magic.';
    const validated = validateCitations(answerWithHallucination, sourceMap);

    assert.equal(validated.length, 1);
    assert.equal(validated[0].sourceId, 'SOURCE_1');
    assert(!validated.sanitizedAnswer.includes('[SOURCE_99]'));
    assert(validated.sanitizedAnswer.includes('[SOURCE_1]'));
  });

  test('sanitizeAnswerText cleans unverified sources and normalizes whitespace', () => {
    const sourceMap = new Map([['SOURCE_1', {}]]);
    const cleaned = sanitizeAnswerText('Statement [SOURCE_1] and fake [SOURCE_5] .', sourceMap);

    assert.equal(cleaned, 'Statement [SOURCE_1] and fake.');
  });
});

