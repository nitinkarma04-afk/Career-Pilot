process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { config } = require('../src/config/env');
const qdrantService = require('../src/services/qdrantService');
const Document = require('../src/models/Document');
const DocumentChunk = require('../src/models/DocumentChunk');
const documentController = require('../src/controllers/documentController');

// Sample 768-dimensional test vector generator
function createMockVector(dimensions = 768, seed = 1) {
  const vec = new Array(dimensions);
  for (let i = 0; i < dimensions; i++) {
    vec[i] = Math.sin(seed + i * 0.1);
  }
  // L2 normalize
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  return vec.map(v => v / norm);
}

// Mock factory for Qdrant client
function createMockQdrantClient(overrides = {}) {
  const collections = new Map();
  const points = new Map();

  return {
    collections,
    points,
    collectionExists: async (name) => {
      if (overrides.collectionExists) return overrides.collectionExists(name);
      return { exists: collections.has(name) };
    },
    getCollection: async (name) => {
      if (overrides.getCollection) return overrides.getCollection(name);
      if (!collections.has(name)) {
        throw new Error(`Collection ${name} not found`);
      }
      return collections.get(name);
    },
    createCollection: async (name, options) => {
      if (overrides.createCollection) return overrides.createCollection(name, options);
      collections.set(name, {
        status: 'green',
        vectors_count: 0,
        points_count: 0,
        config: { params: options }
      });
      return true;
    },
    createPayloadIndex: async (name, options) => {
      if (overrides.createPayloadIndex) return overrides.createPayloadIndex(name, options);
      return { status: 'completed' };
    },
    upsert: async (name, options) => {
      if (overrides.upsert) return overrides.upsert(name, options);
      for (const p of options.points) {
        points.set(p.id, p);
      }
      const col = collections.get(name);
      if (col) {
        col.points_count = points.size;
        col.vectors_count = points.size;
      }
      return { operation_id: 1, status: 'completed' };
    },
    delete: async (name, options) => {
      if (overrides.delete) return overrides.delete(name, options);
      // Filter deletion simulation
      const filter = options.filter;
      if (filter && filter.must) {
        for (const [id, point] of points.entries()) {
          let matches = true;
          for (const m of filter.must) {
            if (point.payload[m.key] !== m.match.value) {
              matches = false;
              break;
            }
          }
          if (matches) {
            points.delete(id);
          }
        }
      }
      return { operation_id: 2, status: 'completed' };
    },
    getCollections: async () => {
      return {
        collections: Array.from(collections.keys()).map(name => ({ name }))
      };
    }
  };
}

// ============================================================================
// 1. Qdrant Deterministic UUID & Vector Validation Tests
// ============================================================================

test('Phase 4 Step 5 - chunkIdToUUID generates deterministic RFC-4122 v4 UUIDs', () => {
  const mongoId1 = '6639a067efc5cb35be6b4b41';
  const mongoId2 = '6639a067efc5cb35be6b4b42';

  const uuid1A = qdrantService.chunkIdToUUID(mongoId1);
  const uuid1B = qdrantService.chunkIdToUUID(mongoId1);
  const uuid2 = qdrantService.chunkIdToUUID(mongoId2);

  // Determinism
  assert.equal(uuid1A, uuid1B, 'Identical chunk IDs must produce identical UUIDs');
  assert.notEqual(uuid1A, uuid2, 'Different chunk IDs must produce different UUIDs');

  // RFC-4122 v4 format validation (8-4-4-4-12 hex format with version 4 and variant 8/9/a/b)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  assert.ok(uuidRegex.test(uuid1A), `Generated ID "${uuid1A}" must be a valid RFC-4122 v4 UUID`);
  assert.ok(uuidRegex.test(uuid2), `Generated ID "${uuid2}" must be a valid RFC-4122 v4 UUID`);
});

test('Phase 4 Step 5 - validateVectorForIndexing rejects invalid dimensions or values', () => {
  const validVector = createMockVector(768);
  const chunkReal = { isMockEmbedding: false };
  const chunkMock = { isMockEmbedding: true };

  // Valid
  assert.deepEqual(qdrantService.validateVectorForIndexing(validVector, chunkReal), { valid: true });

  // Non-array
  assert.equal(qdrantService.validateVectorForIndexing('not an array', chunkReal).valid, false);

  // Wrong dimension
  const shortVector = createMockVector(512);
  const dimResult = qdrantService.validateVectorForIndexing(shortVector, chunkReal);
  assert.equal(dimResult.valid, false);
  assert.ok(dimResult.reason.includes('does not match required 768'));

  // Non-finite values (NaN / Infinity)
  const nanVector = [...validVector];
  nanVector[10] = NaN;
  assert.equal(qdrantService.validateVectorForIndexing(nanVector, chunkReal).valid, false);

  const infVector = [...validVector];
  infVector[5] = Infinity;
  assert.equal(qdrantService.validateVectorForIndexing(infVector, chunkReal).valid, false);

  // Mock embedding rejection
  const mockResult = qdrantService.validateVectorForIndexing(validVector, chunkMock);
  assert.equal(mockResult.valid, false);
  assert.ok(mockResult.reason.includes('Mock embeddings cannot be indexed'));
});

// ============================================================================
// 2. Collection Initialization & Compatibility Tests
// ============================================================================

test('Phase 4 Step 5 - initializeCollection creates collection when absent', async () => {
  const mockClient = createMockQdrantClient();
  const result = await qdrantService.initializeCollection({ collectionName: 'test_col' }, { client: mockClient });

  assert.equal(result.initialized, true);
  assert.equal(result.alreadyExisted, false);
  assert.equal(result.collectionName, 'test_col');
  assert.ok(mockClient.collections.has('test_col'));

  const col = mockClient.collections.get('test_col');
  assert.equal(col.config.params.vectors.size, 768);
  assert.equal(col.config.params.vectors.distance, 'Cosine');
});

test('Phase 4 Step 5 - initializeCollection is idempotent and reuses existing compatible collection', async () => {
  const mockClient = createMockQdrantClient();

  // First call creates
  await qdrantService.initializeCollection({ collectionName: 'idempotent_col' }, { client: mockClient });

  // Second call detects existing
  const second = await qdrantService.initializeCollection({ collectionName: 'idempotent_col' }, { client: mockClient });
  assert.equal(second.initialized, true);
  assert.equal(second.alreadyExisted, true);
});

test('Phase 4 Step 5 - initializeCollection rejects incompatible vector dimensions', async () => {
  const mockClient = createMockQdrantClient({
    collectionExists: async () => ({ exists: true }),
    getCollection: async () => ({
      config: {
        params: {
          vectors: { size: 1536, distance: 'Cosine' }
        }
      }
    })
  });

  await assert.rejects(
    async () => {
      await qdrantService.initializeCollection({ collectionName: 'incompatible_col' }, { client: mockClient });
    },
    /incompatible dimensions/
  );
});

// ============================================================================
// 3. Schema Validation: Document and DocumentChunk Qdrant Indexing Fields
// ============================================================================

test('Phase 4 Step 5 - Document schema includes Qdrant indexing fields', () => {
  const paths = Document.schema.paths;
  assert.ok(paths.indexedChunkCount, 'indexedChunkCount must exist on Document schema');
  assert.ok(paths.indexedAt, 'indexedAt must exist on Document schema');
  assert.ok(paths.indexingError, 'indexingError must exist on Document schema');
  assert.ok(paths.processingStatus.enumValues.includes('indexed'), 'processingStatus must include indexed');
});

test('Phase 4 Step 5 - DocumentChunk schema includes Qdrant indexing fields', () => {
  const paths = DocumentChunk.schema.paths;
  assert.ok(paths.indexingStatus, 'indexingStatus must exist on DocumentChunk schema');
  assert.ok(paths.qdrantPointId, 'qdrantPointId must exist on DocumentChunk schema');
  assert.ok(paths.indexedAt, 'indexedAt must exist on DocumentChunk schema');
  assert.ok(paths.indexingError, 'indexingError must exist on DocumentChunk schema');

  assert.ok(paths.indexingStatus.enumValues.includes('pending'));
  assert.ok(paths.indexingStatus.enumValues.includes('indexed'));
  assert.ok(paths.indexingStatus.enumValues.includes('failed'));
  assert.equal(paths.indexingStatus.defaultValue, 'pending');
});

// ============================================================================
// 4. Document Indexing Orchestration & User Isolation Tests
// ============================================================================

test('Phase 4 Step 5 - indexDocumentChunks successfully indexes real embedded chunks into Qdrant', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const chunkId1 = new mongoose.Types.ObjectId();
  const chunkId2 = new mongoose.Types.ObjectId();

  const mockVector = createMockVector(768);

  const mockDoc = {
    _id: docId,
    userId: studentId,
    originalFileName: 'Engineering_Syllabus.pdf',
    fileType: 'pdf',
    chunkCount: 2,
    processingStatus: 'embedded',
    indexedChunkCount: 0
  };

  const mockChunks = [
    {
      _id: chunkId1,
      documentId: docId,
      userId: studentId,
      chunkIndex: 0,
      chunkText: 'Section 1: Operating Systems and Virtual Memory',
      embedding: mockVector,
      embeddingModel: 'gemini-embedding-2',
      embeddingDimensions: 768,
      embeddingVersion: 'asymmetric-qa-v1',
      embeddingStatus: 'embedded',
      isMockEmbedding: false,
      indexingStatus: 'pending'
    },
    {
      _id: chunkId2,
      documentId: docId,
      userId: studentId,
      chunkIndex: 1,
      chunkText: 'Section 2: Concurrency, Threads and Deadlocks',
      embedding: mockVector,
      embeddingModel: 'gemini-embedding-2',
      embeddingDimensions: 768,
      embeddingVersion: 'asymmetric-qa-v1',
      embeddingStatus: 'embedded',
      isMockEmbedding: false,
      indexingStatus: 'pending'
    }
  ];

  const updatedChunks = new Map();
  let updatedDocData = null;
  const mockClient = createMockQdrantClient();

  const mockDeps = {
    client: mockClient,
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
      updateOne: ({ _id }, { $set }) => {
        updatedChunks.set(String(_id), $set);
        return Promise.resolve({ modifiedCount: 1 });
      },
      countDocuments: () => Promise.resolve(mockChunks.length)
    }
  };

  const result = await qdrantService.indexDocumentChunks(docId, studentId, {}, mockDeps);

  assert.equal(result.succeeded, 2);
  assert.equal(result.failed, 0);
  assert.equal(result.isFullyIndexed, true);
  assert.equal(mockClient.points.size, 2, '2 Qdrant points should be upserted');

  // Verify Document state transition
  assert.equal(updatedDocData.processingStatus, 'indexed', 'Document must transition to indexed when all chunks succeed');
  assert.equal(updatedDocData.indexedChunkCount, 2);

  // Verify Point payload contains mandatory isolation and metadata fields
  const point1UUID = qdrantService.chunkIdToUUID(chunkId1);
  const point1 = mockClient.points.get(point1UUID);
  assert.ok(point1, 'Point 1 must exist in Qdrant store');
  assert.equal(point1.payload.userId, String(studentId));
  assert.equal(point1.payload.documentId, String(docId));
  assert.equal(point1.payload.chunkId, String(chunkId1));
  assert.equal(point1.payload.chunkIndex, 0);
  assert.equal(point1.payload.embeddingModel, 'gemini-embedding-2');
  assert.equal(point1.payload.embeddingDimensions, 768);
  assert.equal(point1.payload.embeddingVersion, 'asymmetric-qa-v1');
  assert.equal(point1.payload.isMockEmbedding, false);

  // Verify chunks updated in MongoDB
  const chunk1Update = updatedChunks.get(String(chunkId1));
  assert.equal(chunk1Update.indexingStatus, 'indexed');
  assert.equal(chunk1Update.qdrantPointId, point1UUID);
});

test('Phase 4 Step 5 - indexDocumentChunks enforces tenant isolation: rejects non-owning user', async () => {
  const studentA = new mongoose.Types.ObjectId();
  const studentB = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDeps = {
    client: createMockQdrantClient(),
    Document: {
      findOne: ({ _id, userId }) => {
        if (String(userId) === String(studentA)) {
          return Promise.resolve({ _id: docId, userId: studentA });
        }
        return Promise.resolve(null);
      }
    },
    DocumentChunk: {}
  };

  await assert.rejects(
    async () => {
      await qdrantService.indexDocumentChunks(docId, studentB, {}, mockDeps);
    },
    (err) => err.status === 404
  );
});

test('Phase 4 Step 5 - indexDocumentChunks rejects mock embeddings from being indexed into Qdrant', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 1,
    processingStatus: 'embedded'
  };

  const mockChunks = [
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: docId,
      userId: studentId,
      chunkIndex: 0,
      chunkText: 'Mock chunk text',
      embedding: createMockVector(768),
      embeddingStatus: 'embedded',
      isMockEmbedding: true // MOCK EMBEDDING!
    }
  ];

  const mockDeps = {
    client: createMockQdrantClient(),
    Document: {
      findOne: () => Promise.resolve(mockDoc)
    },
    DocumentChunk: {
      find: () => ({
        sort: () => Promise.resolve(mockChunks)
      })
    }
  };

  await assert.rejects(
    async () => {
      await qdrantService.indexDocumentChunks(docId, studentId, {}, mockDeps);
    },
    (err) => err.status === 400 && err.message.includes('mock embeddings')
  );
});

test('Phase 4 Step 5 - indexDocumentChunks handles duplicate retries idempotently without duplicate points', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const chunkId = new mongoose.Types.ObjectId();
  const mockVector = createMockVector(768);

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 1,
    processingStatus: 'indexed'
  };

  const mockChunks = [
    {
      _id: chunkId,
      documentId: docId,
      userId: studentId,
      chunkIndex: 0,
      embedding: mockVector,
      embeddingStatus: 'embedded',
      isMockEmbedding: false,
      indexingStatus: 'indexed'
    }
  ];

  const mockClient = createMockQdrantClient();
  const mockDeps = {
    client: mockClient,
    Document: {
      findOne: () => Promise.resolve(mockDoc),
      updateOne: () => Promise.resolve({ modifiedCount: 1 })
    },
    DocumentChunk: {
      find: () => ({
        sort: () => Promise.resolve(mockChunks)
      }),
      updateOne: () => Promise.resolve({ modifiedCount: 1 }),
      countDocuments: () => Promise.resolve(1)
    }
  };

  // First run
  await qdrantService.indexDocumentChunks(docId, studentId, {}, mockDeps);
  const countAfterRun1 = mockClient.points.size;

  // Second run on same document
  await qdrantService.indexDocumentChunks(docId, studentId, {}, mockDeps);
  const countAfterRun2 = mockClient.points.size;

  assert.equal(countAfterRun1, 1);
  assert.equal(countAfterRun2, 1, 'Idempotent upsert with deterministic UUID must not create duplicate points');
});

// ============================================================================
// 5. Deletion & Cleanup with User Isolation Tests
// ============================================================================

test('Phase 4 Step 5 - deleteDocumentVectors deletes only target document vectors for the owner', async () => {
  const studentA = new mongoose.Types.ObjectId();
  const studentB = new mongoose.Types.ObjectId();
  const docA = new mongoose.Types.ObjectId();
  const docB = new mongoose.Types.ObjectId();

  const mockClient = createMockQdrantClient();
  await qdrantService.initializeCollection({ collectionName: 'cleanup_test' }, { client: mockClient });

  // Seed points for student A and student B
  mockClient.points.set('point-A', {
    id: 'point-A',
    payload: { userId: String(studentA), documentId: String(docA) }
  });
  mockClient.points.set('point-B', {
    id: 'point-B',
    payload: { userId: String(studentB), documentId: String(docB) }
  });

  assert.equal(mockClient.points.size, 2);

  // Student A deletes doc A
  await qdrantService.deleteDocumentVectors(docA, studentA, { collectionName: 'cleanup_test' }, { client: mockClient });

  // Student B point must remain untouched
  assert.equal(mockClient.points.has('point-A'), false, 'Student A vector must be deleted');
  assert.equal(mockClient.points.has('point-B'), true, 'Student B vector must remain intact');
});

// ============================================================================
// 6. Status, Retry & Health Check Tests
// ============================================================================

test('Phase 4 Step 5 - getDocumentIndexStatus returns aggregated indexing metrics', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    originalFileName: 'Notes.pdf',
    processingStatus: 'indexed',
    chunkCount: 4,
    embeddedChunkCount: 4,
    indexedChunkCount: 4,
    indexedAt: new Date()
  };

  const mockDeps = {
    Document: {
      findOne: () => Promise.resolve(mockDoc)
    },
    DocumentChunk: {
      aggregate: () => Promise.resolve([
        { _id: 'indexed', count: 4 }
      ]),
      find: () => ({
        select: () => ({
          limit: () => Promise.resolve([])
        })
      })
    }
  };

  const status = await qdrantService.getDocumentIndexStatus(docId, studentId, mockDeps);

  assert.ok(status);
  assert.equal(status.chunkCount, 4);
  assert.equal(status.indexedChunkCount, 4);
  assert.equal(status.isFullyIndexed, true);
  assert.equal(status.indexingStatusBreakdown.indexed, 4);
});

test('Phase 4 Step 5 - healthCheck returns structured connection health report', async () => {
  const mockClient = createMockQdrantClient();
  await qdrantService.initializeCollection({ collectionName: config.QDRANT_COLLECTION_NAME }, { client: mockClient });

  const health = await qdrantService.healthCheck({ client: mockClient });

  assert.ok(health);
  assert.equal(health.healthy, true);
  assert.equal(health.collectionExists, true);
  assert.ok(health.url);
  assert.ok(health.configuredCollection);
});

// ============================================================================
// 7. Controller Endpoint Handlers Tests
// ============================================================================

test('Phase 4 Step 5 - Controller indexDocument returns 404 for nonexistent document or wrong user', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const origFindOne = Document.findOne;
  try {
    Document.findOne = () => Promise.resolve(null);

    let resStatus = 0;
    let resJson = null;

    await documentController.indexDocument(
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
  } finally {
    Document.findOne = origFindOne;
  }
});

test('Phase 4 Step 5 - Controller getDocumentIndexStatus returns 404 when document not found', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const origFindOne = Document.findOne;
  try {
    Document.findOne = () => Promise.resolve(null);

    let resStatus = 0;
    let resJson = null;

    await documentController.getDocumentIndexStatus(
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

// ============================================================================
// 8. Technical Audit Tests: Edge Cases, Concurrency, Partial Failure & Deletion
// ============================================================================

test('Phase 4 Step 5 Audit - validateVectorForIndexing validates status, model, and version', () => {
  const validVector = createMockVector(768);

  // Status check: reject non-embedded chunk
  const pendingChunk = {
    embeddingStatus: 'pending',
    embeddingModel: 'gemini-embedding-2',
    embeddingVersion: 'asymmetric-qa-v1',
    isMockEmbedding: false
  };
  const statusRes = qdrantService.validateVectorForIndexing(validVector, pendingChunk);
  assert.equal(statusRes.valid, false);
  assert.ok(statusRes.reason.includes('Expected "embedded"'));

  // Model check: reject obsolete or wrong model
  const wrongModelChunk = {
    embeddingStatus: 'embedded',
    embeddingModel: 'text-embedding-004',
    embeddingVersion: 'asymmetric-qa-v1',
    isMockEmbedding: false
  };
  const modelRes = qdrantService.validateVectorForIndexing(validVector, wrongModelChunk);
  assert.equal(modelRes.valid, false);
  assert.ok(modelRes.reason.includes('Expected "gemini-embedding-2"'));

  // Version check: reject invalid version
  const wrongVersionChunk = {
    embeddingStatus: 'embedded',
    embeddingModel: 'gemini-embedding-2',
    embeddingVersion: 'v0-legacy',
    isMockEmbedding: false
  };
  const verRes = qdrantService.validateVectorForIndexing(validVector, wrongVersionChunk);
  assert.equal(verRes.valid, false);
  assert.ok(verRes.reason.includes('Expected "asymmetric-qa-v1"'));
});

test('Phase 4 Step 5 Audit - zero-chunk document is rejected with 400', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockZeroChunkDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 0,
    processingStatus: 'embedded'
  };

  const mockDeps = {
    client: createMockQdrantClient(),
    Document: {
      findOne: () => Promise.resolve(mockZeroChunkDoc)
    },
    DocumentChunk: {
      find: () => ({ sort: () => Promise.resolve([]) })
    }
  };

  await assert.rejects(
    async () => {
      await qdrantService.indexDocumentChunks(docId, studentId, {}, mockDeps);
    },
    (err) => err.status === 400 && err.message.includes('no chunks to index')
  );
});

test('Phase 4 Step 5 Audit - retryDocumentIndexing only re-upserts unindexed chunks', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const chunk1 = new mongoose.Types.ObjectId();
  const chunk2 = new mongoose.Types.ObjectId();
  const mockVector = createMockVector(768);

  const mockDoc = {
    _id: docId,
    userId: studentId,
    chunkCount: 2,
    processingStatus: 'embedded'
  };

  const mockChunks = [
    {
      _id: chunk1,
      documentId: docId,
      userId: studentId,
      chunkIndex: 0,
      embedding: mockVector,
      embeddingModel: 'gemini-embedding-2',
      embeddingDimensions: 768,
      embeddingVersion: 'asymmetric-qa-v1',
      embeddingStatus: 'embedded',
      isMockEmbedding: false,
      indexingStatus: 'indexed' // ALREADY INDEXED!
    },
    {
      _id: chunk2,
      documentId: docId,
      userId: studentId,
      chunkIndex: 1,
      embedding: mockVector,
      embeddingModel: 'gemini-embedding-2',
      embeddingDimensions: 768,
      embeddingVersion: 'asymmetric-qa-v1',
      embeddingStatus: 'embedded',
      isMockEmbedding: false,
      indexingStatus: 'pending' // RETRIED PENDING CHUNK!
    }
  ];

  let pointsUpserted = 0;
  const mockClient = createMockQdrantClient({
    upsert: async (name, opts) => {
      pointsUpserted += opts.points.length;
      return { status: 'completed' };
    }
  });

  const mockDeps = {
    client: mockClient,
    Document: {
      findOne: () => Promise.resolve(mockDoc),
      updateOne: () => Promise.resolve({ modifiedCount: 1 })
    },
    DocumentChunk: {
      updateMany: () => Promise.resolve({ modifiedCount: 1 }),
      find: () => ({ sort: () => Promise.resolve(mockChunks) }),
      updateOne: () => Promise.resolve({ modifiedCount: 1 }),
      countDocuments: () => Promise.resolve(2)
    }
  };

  const result = await qdrantService.retryDocumentIndexing(docId, studentId, {}, mockDeps);

  assert.equal(result.succeeded, 1, 'Only the 1 unindexed chunk should be processed');
  assert.equal(pointsUpserted, 1, 'Only 1 point should be sent to Qdrant');
  assert.equal(result.isFullyIndexed, true);
});

test('Phase 4 Step 5 Audit - Document deletion aborts with 502 if Qdrant vector deletion fails', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const origFindOne = Document.findOne;
  const origFindOneAndDelete = Document.findOneAndDelete;
  const origDeleteVectors = qdrantService.deleteDocumentVectors;

  let mongoDeleteCalled = false;

  try {
    Document.findOne = () => Promise.resolve({
      _id: docId,
      userId: studentId,
      indexedChunkCount: 5,
      processingStatus: 'indexed'
    });

    Document.findOneAndDelete = () => {
      mongoDeleteCalled = true;
      return Promise.resolve({ _id: docId });
    };

    // Simulate Qdrant outage during deletion
    qdrantService.deleteDocumentVectors = () => {
      throw new Error('Connection refused to Qdrant cluster');
    };

    let resStatus = 0;
    let resJson = null;

    await documentController.deleteDocument(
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

    assert.equal(resStatus, 502, 'Should abort deletion with 502 Bad Gateway');
    assert.equal(resJson.success, false);
    assert.ok(resJson.message.includes('Document deletion aborted to prevent orphaned vectors'));
    assert.equal(mongoDeleteCalled, false, 'MongoDB document must NOT be deleted when Qdrant fails');
  } finally {
    Document.findOne = origFindOne;
    Document.findOneAndDelete = origFindOneAndDelete;
    qdrantService.deleteDocumentVectors = origDeleteVectors;
  }
});


