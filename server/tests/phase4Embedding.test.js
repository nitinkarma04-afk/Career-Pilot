process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { config } = require('../src/config/env');
const {
  generateEmbedding,
  generateEmbeddings,
  generateMockEmbedding,
  classifyGeminiError,
  GeminiError,
  GeminiQuotaError,
  GeminiTimeoutError,
  GeminiNetworkError,
  GeminiServiceError
} = require('../src/ai/llmClient');

const {
  embedSingleText,
  embedDocumentChunks,
  getEmbeddingStatus,
  retryFailedEmbeddings,
  validateEmbeddingVector,
  isRetryableError,
  formatDocumentChunkForEmbedding,
  formatQueryForEmbedding,
  EMBEDDING_INPUT_VERSION,
  DEFAULT_BATCH_SIZE,
  MAX_RETRIES,
  MAX_CHUNK_TEXT_LENGTH
} = require('../src/services/embeddingService');

const Document = require('../src/models/Document');
const DocumentChunk = require('../src/models/DocumentChunk');
const documentController = require('../src/controllers/documentController');

// Sample test strings
const sampleText1 = 'CareerPilot AI is an advanced career readiness platform for engineering students.';
const sampleText2 = 'In distributed systems, microservices communicate via REST APIs, gRPC, and asynchronous event streams.';
const sampleText3 = 'Relational databases enforce ACID transactions through write-ahead logging and two-phase locking.';

// ============================================================================
// 1. LLM Client Embedding Generation Unit Tests
// ============================================================================

test('Phase 4 Step 4 - LLM Client generateEmbedding generates normalized vector with default 768 dimensions', async () => {
  const result = await generateEmbedding(sampleText1);

  assert.ok(result);
  assert.equal(result.isMock, true);
  assert.equal(result.dimensions, 768);
  assert.equal(result.values.length, 768);
  assert.equal(result.model, config.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2');

  // Verify L2 normalization: norm should be approximately 1.0
  let normSq = 0;
  for (const v of result.values) {
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq);
  assert.ok(Math.abs(norm - 1.0) < 0.01, `Vector norm ${norm} should be approximately 1.0`);
});

test('Phase 4 Step 4 - LLM Client generateEmbedding supports custom output dimensionality', async () => {
  const customDims = [256, 512, 1024];

  for (const dims of customDims) {
    const result = await generateEmbedding(sampleText1, { dimensions: dims });
    assert.equal(result.dimensions, dims);
    assert.equal(result.values.length, dims);
  }
});

test('Phase 4 Step 4 - LLM Client generateEmbeddings batch generation produces independent vectors', async () => {
  const texts = [sampleText1, sampleText2, sampleText3];
  const result = await generateEmbeddings(texts, { dimensions: 768 });

  assert.ok(result);
  assert.equal(result.isMock, true);
  assert.equal(result.values.length, 3);
  for (const vec of result.values) {
    assert.equal(vec.length, 768);
    assert.ok(vec.every(v => typeof v === 'number' && Number.isFinite(v)));
  }

  // Vectors for different text must not be identical
  assert.notDeepEqual(result.values[0], result.values[1]);
  assert.notDeepEqual(result.values[1], result.values[2]);
});

test('Phase 4 Step 4 - LLM Client mock embedding determinism: identical text yields identical vectors', () => {
  const vecA = generateMockEmbedding(sampleText1, 768);
  const vecB = generateMockEmbedding(sampleText1, 768);

  assert.deepEqual(vecA, vecB, 'Identical text must generate deterministic, identical mock embeddings');
});

test('Phase 4 Step 4 - LLM Client mock embedding differentiation: distinct text yields distinct vectors', () => {
  const vecA = generateMockEmbedding(sampleText1, 768);
  const vecB = generateMockEmbedding(sampleText2, 768);

  assert.notDeepEqual(vecA, vecB, 'Different texts must produce different mock vectors');
});

// ============================================================================
// 2. Input Validation and Boundary Tests
// ============================================================================

test('Phase 4 Step 4 - generateEmbedding rejects empty or whitespace-only text', async () => {
  await assert.rejects(
    async () => { await generateEmbedding(''); },
    (err) => err instanceof GeminiError && err.category === 'VALIDATION_ERROR'
  );

  await assert.rejects(
    async () => { await generateEmbedding('   \n\t  '); },
    (err) => err instanceof GeminiError && err.category === 'VALIDATION_ERROR'
  );

  await assert.rejects(
    async () => { await generateEmbedding(null); },
    (err) => err instanceof GeminiError && err.category === 'VALIDATION_ERROR'
  );
});

test('Phase 4 Step 4 - generateEmbeddings rejects empty array or non-string items', async () => {
  await assert.rejects(
    async () => { await generateEmbeddings([]); },
    (err) => err instanceof GeminiError && err.category === 'VALIDATION_ERROR'
  );

  await assert.rejects(
    async () => { await generateEmbeddings([sampleText1, '']); },
    (err) => err instanceof GeminiError && err.category === 'VALIDATION_ERROR'
  );

  await assert.rejects(
    async () => { await generateEmbeddings([sampleText1, null]); },
    (err) => err instanceof GeminiError && err.category === 'VALIDATION_ERROR'
  );
});

test('Phase 4 Step 4 - embedSingleText enforces maximum text length limit', async () => {
  const oversizedText = 'A'.repeat(MAX_CHUNK_TEXT_LENGTH + 500);

  await assert.rejects(
    async () => { await embedSingleText(oversizedText); },
    (err) => err instanceof GeminiError && err.message.includes('exceeds maximum embeddable length')
  );
});

// ============================================================================
// 3. Vector Validation Utility Tests
// ============================================================================

test('Phase 4 Step 4 - validateEmbeddingVector correctly validates dimensions and finite values', () => {
  // Valid vector
  const validVec = [0.1, -0.5, 0.8, 0.0];
  assert.deepEqual(validateEmbeddingVector(validVec, 4), { valid: true });

  // Mismatched dimensions
  const dimMismatch = validateEmbeddingVector(validVec, 5);
  assert.equal(dimMismatch.valid, false);
  assert.ok(dimMismatch.reason.includes('Expected 5 dimensions'));

  // Non-array
  assert.equal(validateEmbeddingVector('not an array', 4).valid, false);

  // Empty array
  assert.equal(validateEmbeddingVector([], 0).valid, false);

  // Non-finite values (NaN, Infinity)
  assert.equal(validateEmbeddingVector([0.1, NaN, 0.3], 3).valid, false);
  assert.equal(validateEmbeddingVector([0.1, Infinity, 0.3], 3).valid, false);
  assert.equal(validateEmbeddingVector([0.1, -Infinity, 0.3], 3).valid, false);
});

// ============================================================================
// 4. Retry Logic & Error Classification Tests
// ============================================================================

test('Phase 4 Step 4 - isRetryableError classifies transient errors appropriately', () => {
  assert.equal(isRetryableError(new GeminiQuotaError('Rate limited')), true);
  assert.equal(isRetryableError(new GeminiTimeoutError('Timeout')), true);
  assert.equal(isRetryableError(new GeminiNetworkError('Network failure')), true);
  assert.equal(isRetryableError(new GeminiServiceError('503 high demand')), true);

  // Non-retryable
  assert.equal(isRetryableError(new GeminiError('Validation error', { category: 'VALIDATION_ERROR' })), false);
  assert.equal(isRetryableError(new Error('Generic JS error')), false);
});

test('Phase 4 Step 4 - Asymmetric retrieval formatting for gemini-embedding-2', () => {
  const docChunkFormatted = formatDocumentChunkForEmbedding(
    'React components use hooks for local state management.',
    'Frontend_Guide.pdf'
  );
  assert.equal(
    docChunkFormatted,
    'title: Frontend_Guide.pdf | text: React components use hooks for local state management.'
  );

  const queryFormatted = formatQueryForEmbedding('How does state management work in React?');
  assert.equal(
    queryFormatted,
    'task: question answering | query: How does state management work in React?'
  );

  assert.equal(EMBEDDING_INPUT_VERSION, 'asymmetric-qa-v1');
});

// ============================================================================
// 5. Schema Validation: Document and DocumentChunk Embedding Fields
// ============================================================================

test('Phase 4 Step 4 - DocumentChunk schema includes all required embedding fields', () => {
  const paths = DocumentChunk.schema.paths;

  assert.ok(paths.embedding, 'embedding path must exist');
  assert.ok(paths.embeddingModel, 'embeddingModel path must exist');
  assert.ok(paths.embeddingDimensions, 'embeddingDimensions path must exist');
  assert.ok(paths.embeddingInputFormat, 'embeddingInputFormat path must exist');
  assert.ok(paths.embeddingVersion, 'embeddingVersion path must exist');
  assert.ok(paths.embeddingStatus, 'embeddingStatus path must exist');
  assert.ok(paths.embeddingError, 'embeddingError path must exist');
  assert.ok(paths.embeddedAt, 'embeddedAt path must exist');
  assert.ok(paths.isMockEmbedding, 'isMockEmbedding path must exist');

  // Verify status enum
  const statusEnum = paths.embeddingStatus.enumValues;
  assert.ok(statusEnum.includes('pending'));
  assert.ok(statusEnum.includes('processing'));
  assert.ok(statusEnum.includes('embedded'));
  assert.ok(statusEnum.includes('failed'));
  assert.equal(paths.embeddingStatus.defaultValue, 'pending');
});

test('Phase 4 Step 4 - Document schema includes embedded status and embeddedChunkCount', () => {
  const paths = Document.schema.paths;

  assert.ok(paths.processingStatus.enumValues.includes('embedded'), 'Document status enum must include "embedded"');
  assert.ok(paths.processingStatus.enumValues.includes('chunked'), 'Document status enum must include "chunked"');
  assert.ok(paths.processingStatus.enumValues.includes('indexed'), 'Document status enum must include "indexed"');
  assert.ok(paths.embeddedChunkCount, 'embeddedChunkCount path must exist');
  assert.ok(paths.embeddingModel, 'embeddingModel path must exist');
});

// ============================================================================
// 6. Document Chunk Embedding Orchestrator Service Tests
// ============================================================================

test('Phase 4 Step 4 - embedDocumentChunks successfully embeds chunks and updates document status', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 3,
    processingStatus: 'chunked',
    embeddedChunkCount: 0
  };

  const mockChunks = [
    { _id: new mongoose.Types.ObjectId(), documentId: docId, userId: studentId, chunkIndex: 0, chunkText: sampleText1, embeddingStatus: 'pending' },
    { _id: new mongoose.Types.ObjectId(), documentId: docId, userId: studentId, chunkIndex: 1, chunkText: sampleText2, embeddingStatus: 'pending' },
    { _id: new mongoose.Types.ObjectId(), documentId: docId, userId: studentId, chunkIndex: 2, chunkText: sampleText3, embeddingStatus: 'pending' }
  ];

  const updatedChunks = new Map();
  let updatedDocData = null;

  const mockDeps = {
    Document: {
      findOne: ({ _id, userId }) => {
        if (String(_id) === String(docId) && String(userId) === String(studentId)) {
          return Promise.resolve(mockDoc);
        }
        return Promise.resolve(null);
      },
      updateOne: ({ _id }, { $set }) => {
        updatedDocData = $set;
        return Promise.resolve({ modifiedCount: 1 });
      }
    },
    DocumentChunk: {
      find: () => ({
        sort: () => Promise.resolve(mockChunks)
      }),
      updateMany: () => Promise.resolve({ modifiedCount: mockChunks.length }),
      updateOne: ({ _id }, { $set }) => {
        updatedChunks.set(String(_id), $set);
        return Promise.resolve({ modifiedCount: 1 });
      },
      countDocuments: () => Promise.resolve(mockChunks.length)
    }
  };

  const result = await embedDocumentChunks(docId, studentId, { dimensions: 768 }, mockDeps);

  assert.equal(result.succeeded, 3);
  assert.equal(result.failed, 0);
  assert.equal(result.totalChunks, 3);
  assert.equal(result.isMock, true);
  assert.equal(updatedDocData.processingStatus, 'embedded', 'Document must transition to embedded when all chunks succeed');
  assert.equal(updatedDocData.embeddedChunkCount, 3);

  // Verify chunk updates
  for (const chunk of mockChunks) {
    const update = updatedChunks.get(String(chunk._id));
    assert.ok(update, 'Chunk should be updated');
    assert.equal(update.embeddingStatus, 'embedded');
    assert.equal(update.embeddingDimensions, 768);
    assert.equal(update.embedding.length, 768);
    assert.equal(update.isMockEmbedding, true);
    assert.equal(update.embeddingInputFormat, 'title: {sourceFileName} | text: {chunkText}');
    assert.equal(update.embeddingVersion, EMBEDDING_INPUT_VERSION);
  }
  // Original chunkText must remain preserved
  assert.equal(mockChunks[0].chunkText, sampleText1);
});

test('Phase 4 Step 4 - embedDocumentChunks enforces user tenant isolation', async () => {
  const studentA = new mongoose.Types.ObjectId();
  const studentB = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDeps = {
    Document: {
      findOne: ({ _id, userId }) => {
        // Document belongs to studentA; studentB query returns null
        if (String(userId) === String(studentA)) {
          return Promise.resolve({ _id: docId, userId: studentA, chunkCount: 2 });
        }
        return Promise.resolve(null);
      }
    },
    DocumentChunk: {}
  };

  await assert.rejects(
    async () => {
      await embedDocumentChunks(docId, studentB, {}, mockDeps);
    },
    (err) => err instanceof GeminiError && err.status === 404
  );
});

test('Phase 4 Step 4 - embedDocumentChunks is idempotent: handles already embedded chunks', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 2,
    processingStatus: 'embedded',
    embeddedChunkCount: 2
  };

  const mockDeps = {
    Document: {
      findOne: () => Promise.resolve(mockDoc)
    },
    DocumentChunk: {
      find: () => ({
        sort: () => Promise.resolve([]) // No pending or failed chunks
      }),
      countDocuments: () => Promise.resolve(2)
    }
  };

  const result = await embedDocumentChunks(docId, studentId, {}, mockDeps);

  assert.equal(result.processed, 0);
  assert.equal(result.alreadyEmbedded, 2);
  assert.ok(result.message.includes('already have embeddings'));
});

test('Phase 4 Step 4 - embedDocumentChunks rejects document with 0 chunks', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 0,
    processingStatus: 'extracted'
  };

  const mockDeps = {
    Document: {
      findOne: () => Promise.resolve(mockDoc)
    },
    DocumentChunk: {}
  };

  await assert.rejects(
    async () => {
      await embedDocumentChunks(docId, studentId, {}, mockDeps);
    },
    (err) => err instanceof GeminiError && err.status === 400 && err.message.includes('no chunks')
  );
});

// ============================================================================
// 7. Status and Retry Functionality Tests
// ============================================================================

test('Phase 4 Step 4 - getEmbeddingStatus returns aggregated chunk counts and failed samples', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    originalFileName: 'Notes.pdf',
    processingStatus: 'chunked',
    chunkCount: 10,
    embeddedChunkCount: 7,
    embeddingModel: 'gemini-embedding-2'
  };

  const mockDeps = {
    Document: {
      findOne: () => Promise.resolve(mockDoc)
    },
    DocumentChunk: {
      aggregate: () => Promise.resolve([
        { _id: 'embedded', count: 7 },
        { _id: 'failed', count: 2 },
        { _id: 'pending', count: 1 }
      ]),
      find: () => ({
        select: () => ({
          limit: () => Promise.resolve([
            { chunkIndex: 8, embeddingError: 'Quota exceeded' }
          ])
        })
      })
    }
  };

  const status = await getEmbeddingStatus(docId, studentId, mockDeps);

  assert.ok(status);
  assert.equal(status.totalChunks, 10);
  assert.equal(status.statusBreakdown.embedded, 7);
  assert.equal(status.statusBreakdown.failed, 2);
  assert.equal(status.statusBreakdown.pending, 1);
  assert.equal(status.isFullyEmbedded, false);
  assert.equal(status.failedChunks.length, 1);
  assert.equal(status.failedChunks[0].chunkIndex, 8);
});

test('Phase 4 Step 4 - retryFailedEmbeddings resets failed chunks to pending and re-embeds', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const updateManyCalls = [];

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 1,
    processingStatus: 'chunked'
  };

  const mockFailedChunk = {
    _id: new mongoose.Types.ObjectId(),
    documentId: docId,
    userId: studentId,
    chunkIndex: 0,
    chunkText: sampleText1,
    embeddingStatus: 'failed'
  };

  const mockDeps = {
    Document: {
      findOne: () => Promise.resolve(mockDoc),
      updateOne: () => Promise.resolve({ modifiedCount: 1 })
    },
    DocumentChunk: {
      updateMany: (filter, update) => {
        updateManyCalls.push({ filter, update });
        return Promise.resolve({ modifiedCount: 1 });
      },
      find: () => ({
        sort: () => Promise.resolve([mockFailedChunk])
      }),
      updateOne: () => Promise.resolve({ modifiedCount: 1 }),
      countDocuments: () => Promise.resolve(1)
    }
  };

  const result = await retryFailedEmbeddings(docId, studentId, {}, mockDeps);

  assert.ok(result);
  assert.equal(result.retriedCount, 1);
  assert.ok(updateManyCalls.length >= 1);
  // The first call to updateMany is the reset of failed chunks to pending
  const resetCall = updateManyCalls[0];
  assert.equal(resetCall.filter.embeddingStatus, 'failed');
  assert.equal(resetCall.update.$set.embeddingStatus, 'pending');
});

// ============================================================================
// 8. Controller HTTP Handler Tests
// ============================================================================

test('Phase 4 Step 4 - Controller embedDocument rejects unchunked document with 400', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const origFindOne = Document.findOne;

  try {
    Document.findOne = () => Promise.resolve({
      _id: docId,
      userId: studentId,
      processingStatus: 'uploaded' // Not yet extracted or chunked
    });

    let resStatus = 0;
    let resJson = null;

    await documentController.embedDocument(
      {
        params: { id: docId.toString() },
        user: { userId: studentId },
        body: {}
      },
      {
        status: (s) => { resStatus = s; return { json: (j) => { resJson = j; } }; },
        json: (j) => { resJson = j; }
      },
      () => {}
    );

    assert.equal(resStatus, 400);
    assert.equal(resJson.success, false);
    assert.ok(resJson.message.includes('must be in "chunked" status'));
  } finally {
    Document.findOne = origFindOne;
  }
});

test('Phase 4 Step 4 - Controller embedDocument returns 404 for nonexistent document or wrong user', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const origFindOne = Document.findOne;

  try {
    Document.findOne = () => Promise.resolve(null);

    let resStatus = 0;
    let resJson = null;

    await documentController.embedDocument(
      {
        params: { id: docId.toString() },
        user: { userId: studentId },
        body: {}
      },
      {
        status: (s) => { resStatus = s; return { json: (j) => { resJson = j; } }; },
        json: (j) => { resJson = j; }
      },
      () => {}
    );

    assert.equal(resStatus, 404);
    assert.equal(resJson.success, false);
    assert.ok(resJson.message.includes('not found or access denied'));
  } finally {
    Document.findOne = origFindOne;
  }
});

test('Phase 4 Step 4 - Controller getDocumentEmbeddingStatus returns 404 when document not found', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const origFindOne = Document.findOne;

  try {
    Document.findOne = () => Promise.resolve(null);

    let resStatus = 0;
    let resJson = null;

    await documentController.getDocumentEmbeddingStatus(
      {
        params: { id: docId.toString() },
        user: { userId: studentId }
      },
      {
        status: (s) => { resStatus = s; return { json: (j) => { resJson = j; } }; },
        json: (j) => { resJson = j; }
      },
      () => {}
    );

    assert.equal(resStatus, 404);
    assert.equal(resJson.success, false);
  } finally {
    Document.findOne = origFindOne;
  }
});
