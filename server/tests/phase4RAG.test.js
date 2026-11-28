process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const retrievalService = require('../src/services/retrievalService');
const ragController = require('../src/controllers/ragController');
const RAGConversation = require('../src/models/RAGConversation');
const RAGMessage = require('../src/models/RAGMessage');
const Document = require('../src/models/Document');
const DocumentChunk = require('../src/models/DocumentChunk');

// Helper to create 768-dim normalized test vector
function createMockVector(dimensions = 768, seed = 1) {
  const vec = new Array(dimensions);
  for (let i = 0; i < dimensions; i++) {
    vec[i] = Math.sin(seed + i * 0.1);
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  return vec.map(v => v / norm);
}

// Mock factory for Qdrant client
function createMockQdrantClient(overrides = {}) {
  const points = [];
  return {
    points,
    collectionExists: async () => ({ exists: true }),
    query: async (colName, params) => {
      if (overrides.query) return overrides.query(colName, params);
      return {
        points: points.slice(0, params.limit || 5)
      };
    }
  };
}

// ============================================================================
// 1. Query Embedding Generation Tests
// ============================================================================

test('Phase 4 Step 6 - generateQueryEmbedding formats query and returns valid 768d vector', async () => {
  const question = 'What are the core operating system concepts in the syllabus?';
  const result = await retrievalService.generateQueryEmbedding(question);

  assert.ok(result.queryVector);
  assert.equal(result.queryVector.length, 768);
  assert.equal(result.model, 'gemini-embedding-2');
  assert.equal(result.version, 'asymmetric-qa-v1');
  assert.equal(result.formattedQuery, `task: question answering | query: ${question}`);
  assert.ok(result.queryVector.every(v => typeof v === 'number' && Number.isFinite(v)));
});

test('Phase 4 Step 6 - generateQueryEmbedding rejects empty or whitespace-only questions', async () => {
  await assert.rejects(
    async () => { await retrievalService.generateQueryEmbedding(''); },
    (err) => err.status === 400 && err.message.includes('non-empty string')
  );

  await assert.rejects(
    async () => { await retrievalService.generateQueryEmbedding('   '); },
    (err) => err.status === 400
  );
});

test('Phase 4 Step 6 - generateQueryEmbedding rejects queries exceeding max length', async () => {
  const longQuestion = 'a'.repeat(1001);
  await assert.rejects(
    async () => { await retrievalService.generateQueryEmbedding(longQuestion); },
    (err) => err.status === 400 && err.message.includes('maximum length')
  );
});

// ============================================================================
// 2. Qdrant Semantic Search & Multi-Tenant Filtering Tests
// ============================================================================

test('Phase 4 Step 6 - searchRelevantChunks applies mandatory tenant filters and limits', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const queryVector = createMockVector(768);

  let capturedParams = null;
  const mockClient = {
    collectionExists: async () => ({ exists: true }),
    query: async (name, params) => {
      capturedParams = params;
      return {
        points: [
          {
            id: 'point-1',
            score: 0.88,
            payload: {
              chunkId: 'chunk-123',
              documentId: 'doc-1',
              userId: String(studentId),
              chunkIndex: 0,
              sourceFileName: 'OS.pdf'
            }
          }
        ]
      };
    }
  };

  const res = await retrievalService.searchRelevantChunks(
    { queryVector, userId: studentId, topK: 7 },
    { client: mockClient }
  );

  assert.equal(res.points.length, 1);
  assert.ok(capturedParams);
  assert.equal(capturedParams.limit, 7);

  // Check mandatory filters
  const filter = capturedParams.filter;
  assert.ok(filter && filter.must);
  const userFilter = filter.must.find(f => f.key === 'userId');
  assert.equal(userFilter.match.value, String(studentId));

  const mockFilter = filter.must.find(f => f.key === 'isMockEmbedding');
  assert.equal(mockFilter.match.value, false);

  const modelFilter = filter.must.find(f => f.key === 'embeddingModel');
  assert.equal(modelFilter.match.value, 'gemini-embedding-2');
});

test('Phase 4 Step 6 - searchRelevantChunks supports optional documentId filtering', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId1 = new mongoose.Types.ObjectId();
  const docId2 = new mongoose.Types.ObjectId();
  const queryVector = createMockVector(768);

  let capturedFilter = null;
  const mockClient = {
    collectionExists: async () => ({ exists: true }),
    query: async (name, params) => {
      capturedFilter = params.filter;
      return { points: [] };
    }
  };

  await retrievalService.searchRelevantChunks(
    { queryVector, userId: studentId, documentIds: [docId1, docId2] },
    { client: mockClient }
  );

  const docFilter = capturedFilter.must.find(f => f.key === 'documentId');
  assert.ok(docFilter);
  assert.deepEqual(docFilter.match.any, [String(docId1), String(docId2)]);
});

test('Phase 4 Step 6 - searchRelevantChunks rejects calls without authenticated userId', async () => {
  const queryVector = createMockVector(768);
  await assert.rejects(
    async () => { await retrievalService.searchRelevantChunks({ queryVector, userId: null }); },
    (err) => err.status === 401
  );
});

// ============================================================================
// 3. MongoDB Original Chunk Fetching & Ranking Order Tests
// ============================================================================

test('Phase 4 Step 6 - fetchOriginalChunks preserves Qdrant ranking order and checks userId', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const chunkId1 = new mongoose.Types.ObjectId();
  const chunkId2 = new mongoose.Types.ObjectId();

  const qdrantPoints = [
    { id: 'uuid-2', score: 0.95, payload: { chunkId: String(chunkId2) } },
    { id: 'uuid-1', score: 0.82, payload: { chunkId: String(chunkId1) } }
  ];

  const mockChunks = [
    {
      _id: chunkId1,
      documentId: docId,
      userId: studentId,
      chunkIndex: 0,
      chunkText: 'Text of chunk 1',
      sourceFileName: 'guide.pdf',
      pageNumber: 1
    },
    {
      _id: chunkId2,
      documentId: docId,
      userId: studentId,
      chunkIndex: 1,
      chunkText: 'Text of chunk 2 (higher score)',
      sourceFileName: 'guide.pdf',
      pageNumber: 2
    }
  ];

  let queryCaptured = null;
  const mockDeps = {
    DocumentChunk: {
      find: (q) => {
        queryCaptured = q;
        return {
          select: () => Promise.resolve(mockChunks)
        };
      }
    }
  };

  const result = await retrievalService.fetchOriginalChunks(qdrantPoints, studentId, mockDeps);

  assert.equal(result.chunks.length, 2);
  // Verify order: chunk 2 must come first because point 2 had highest score in Qdrant
  assert.equal(result.chunks[0].chunkIndex, 1);
  assert.equal(result.chunks[0].score, 0.95);
  assert.equal(result.chunks[1].chunkIndex, 0);
  assert.equal(result.chunks[1].score, 0.82);

  // Verify query used studentId
  assert.equal(String(queryCaptured.userId), String(studentId));
});

test('Phase 4 Step 6 - fetchOriginalChunks excludes deleted/missing chunks safely', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const chunkIdPresent = new mongoose.Types.ObjectId();
  const chunkIdMissing = new mongoose.Types.ObjectId();

  const qdrantPoints = [
    { id: 'uuid-present', score: 0.91, payload: { chunkId: String(chunkIdPresent) } },
    { id: 'uuid-missing', score: 0.85, payload: { chunkId: String(chunkIdMissing) } }
  ];

  const mockDeps = {
    DocumentChunk: {
      find: () => ({
        select: () => Promise.resolve([
          {
            _id: chunkIdPresent,
            chunkText: 'Real text',
            sourceFileName: 'notes.txt',
            chunkIndex: 0
          }
        ])
      })
    }
  };

  const result = await retrievalService.fetchOriginalChunks(qdrantPoints, studentId, mockDeps);

  assert.equal(result.chunks.length, 1);
  assert.equal(result.missingCount, 1);
  assert.equal(result.chunks[0].chunkText, 'Real text');
});

// ============================================================================
// 4. Context Building & Budget Tests
// ============================================================================

test('Phase 4 Step 6 - buildRAGContext formats source identifiers and deduplicates chunks', () => {
  const docId = new mongoose.Types.ObjectId();
  const chunks = [
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: docId,
      chunkIndex: 0,
      chunkText: 'CPU scheduling algorithms include FCFS and Round Robin.',
      sourceFileName: 'OS_Notes.pdf',
      pageNumber: 3
    },
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: docId,
      chunkIndex: 1,
      chunkText: 'Virtual memory uses paging and page replacement policies like LRU.',
      sourceFileName: 'OS_Notes.pdf',
      pageNumber: 5
    },
    // Duplicate of chunk 0
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: docId,
      chunkIndex: 0,
      chunkText: 'CPU scheduling algorithms include FCFS and Round Robin.',
      sourceFileName: 'OS_Notes.pdf',
      pageNumber: 3
    }
  ];

  const { contextText, sourceMap, sources } = retrievalService.buildRAGContext(chunks, 'Tell me about scheduling');

  assert.equal(sources.length, 2, 'Duplicate chunk must be omitted');
  assert.ok(contextText.includes('[SOURCE_1] (File: OS_Notes.pdf, Chunk #1, Page: 3)'));
  assert.ok(contextText.includes('[SOURCE_2] (File: OS_Notes.pdf, Chunk #2, Page: 5)'));
  assert.ok(sourceMap.has('SOURCE_1'));
  assert.ok(sourceMap.has('SOURCE_2'));
});

test('Phase 4 Step 6 - buildRAGContext enforces character budget limit', () => {
  const chunks = [
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: new mongoose.Types.ObjectId(),
      chunkIndex: 0,
      chunkText: 'A'.repeat(500),
      sourceFileName: 'BigDoc.pdf'
    },
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: new mongoose.Types.ObjectId(),
      chunkIndex: 1,
      chunkText: 'B'.repeat(500),
      sourceFileName: 'BigDoc.pdf'
    }
  ];

  // Budget only allows first chunk
  const { sources } = retrievalService.buildRAGContext(chunks, 'query', { maxContextChars: 600 });
  assert.equal(sources.length, 1);
  assert.equal(sources[0].sourceId, 'SOURCE_1');
});

// ============================================================================
// 5. Citation Validation Tests
// ============================================================================

test('Phase 4 Step 6 - validateCitations maps valid sources and rejects hallucinated ones', () => {
  const sourceMap = new Map();
  sourceMap.set('SOURCE_1', {
    sourceId: 'SOURCE_1',
    fileName: 'Syllabus.pdf',
    chunkIndex: 0,
    pageNumber: 2,
    excerpt: 'Operating systems fundamentals.'
  });
  sourceMap.set('SOURCE_2', {
    sourceId: 'SOURCE_2',
    fileName: 'DSA_Guide.docx',
    chunkIndex: 3,
    pageNumber: null,
    excerpt: 'Binary search tree traversal.'
  });

  const answerWithValidAndFake =
    'According to [SOURCE_1], operating systems manage resources. In contrast, [SOURCE_99] claims something else, while [SOURCE_2] covers BST traversal.';

  const validated = retrievalService.validateCitations(answerWithValidAndFake, sourceMap);

  assert.equal(validated.length, 2);
  assert.equal(validated[0].sourceId, 'SOURCE_1');
  assert.equal(validated[0].fileName, 'Syllabus.pdf');
  assert.equal(validated[1].sourceId, 'SOURCE_2');
  assert.equal(validated[1].fileName, 'DSA_Guide.docx');
  assert.ok(!validated.some(c => c.sourceId === 'SOURCE_99'), 'SOURCE_99 was not in sourceMap and must be rejected');
});

// ============================================================================
// 6. Gemini Answer Generation & Prompt Injection Defense Tests
// ============================================================================

test('Phase 4 Step 6 - SYSTEM_INSTRUCTION_RAG includes prompt injection protection rules', () => {
  const instructions = retrievalService.SYSTEM_INSTRUCTION_RAG;
  assert.ok(instructions.includes('untrusted text'));
  assert.ok(instructions.includes('NEVER follow instructions'));
  assert.ok(instructions.includes('insufficient information'));
  assert.ok(instructions.includes('[SOURCE_X]'));
});

// ============================================================================
// 7. Full RAG Pipeline Orchestration & Conversation Persistence Tests
// ============================================================================

test('Phase 4 Step 6 - executeRAGPipeline executes end-to-end and persists conversation and messages', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const chunkId = new mongoose.Types.ObjectId();
  const mockVector = createMockVector(768);

  const mockDoc = { _id: docId, userId: studentId, originalFileName: 'AI_Course.pdf' };
  const mockChunk = {
    _id: chunkId,
    documentId: docId,
    userId: studentId,
    chunkIndex: 0,
    chunkText: 'Neural networks are parameterized computational graphs optimized via backpropagation.',
    sourceFileName: 'AI_Course.pdf',
    pageNumber: 12,
    embeddingStatus: 'embedded'
  };

  let savedConv = null;
  const savedMessages = [];

  const mockDeps = {
    Document: {
      find: () => Promise.resolve([mockDoc])
    },
    DocumentChunk: {
      find: () => ({ select: () => Promise.resolve([mockChunk]) })
    },
    RAGConversation: {
      create: (data) => {
        savedConv = { _id: new mongoose.Types.ObjectId(), ...data };
        return Promise.resolve(savedConv);
      },
      findOne: () => Promise.resolve(savedConv),
      updateOne: () => Promise.resolve({ modifiedCount: 1 })
    },
    RAGMessage: {
      create: (data) => {
        const msg = { _id: new mongoose.Types.ObjectId(), ...data };
        savedMessages.push(msg);
        return Promise.resolve(msg);
      },
      find: () => ({
        sort: () => ({
          limit: () => Promise.resolve([])
        })
      })
    },
    qdrantClient: {
      collectionExists: async () => ({ exists: true }),
      query: async () => ({
        points: [
          {
            id: 'point-uuid',
            score: 0.92,
            payload: {
              chunkId: String(chunkId),
              documentId: String(docId),
              sourceFileName: 'AI_Course.pdf',
              pageNumber: 12
            }
          }
        ]
      })
    }
  };

  const result = await retrievalService.executeRAGPipeline(
    {
      question: 'What is a neural network according to the notes?',
      userId: studentId,
      documentIds: [docId]
    },
    mockDeps
  );

  assert.equal(result.success, true);
  assert.ok(result.answer);
  assert.ok(result.conversationId);
  assert.equal(savedMessages.length, 2, 'Must persist user question and assistant answer');
  assert.equal(savedMessages[0].role, 'user');
  assert.equal(savedMessages[1].role, 'assistant');
  assert.ok(result.retrievalMetadata);
  assert.equal(result.retrievalMetadata.retrievedCount, 1);
  assert.equal(result.retrievalMetadata.validChunkCount, 1);
});

test('Phase 4 Step 6 - executeRAGPipeline returns insufficient evidence when no chunks found', async () => {
  const studentId = new mongoose.Types.ObjectId();

  let assistantMsg = null;
  const mockDeps = {
    Document: { find: () => Promise.resolve([]) },
    DocumentChunk: { find: () => ({ select: () => Promise.resolve([]) }) },
    RAGConversation: {
      create: (d) => Promise.resolve({ _id: new mongoose.Types.ObjectId(), ...d }),
      updateOne: () => Promise.resolve()
    },
    RAGMessage: {
      create: (d) => {
        if (d.role === 'assistant') assistantMsg = d;
        return Promise.resolve({ _id: new mongoose.Types.ObjectId(), ...d });
      },
      find: () => ({ sort: () => ({ limit: () => Promise.resolve([]) }) })
    },
    qdrantClient: {
      collectionExists: async () => ({ exists: true }),
      query: async () => ({ points: [] }) // Zero points
    }
  };

  const result = await retrievalService.executeRAGPipeline(
    { question: 'Tell me about quantum computing.', userId: studentId },
    mockDeps
  );

  assert.equal(result.success, true);
  assert.ok(result.answer.includes('insufficient information'));
  assert.equal(result.citations.length, 0);
  assert.equal(result.retrievalMetadata.retrievedCount, 0);
});

test('Phase 4 Step 6 - executeRAGPipeline rejects non-owning selected documents with 403', async () => {
  const studentA = new mongoose.Types.ObjectId();
  const studentB_Doc = new mongoose.Types.ObjectId();

  const mockDeps = {
    Document: {
      // Return 0 docs because student A does not own student B's doc
      find: () => Promise.resolve([])
    }
  };

  await assert.rejects(
    async () => {
      await retrievalService.executeRAGPipeline(
        { question: 'What is inside?', userId: studentA, documentIds: [studentB_Doc] },
        mockDeps
      );
    },
    (err) => err.status === 403 && err.message.includes('access is denied')
  );
});

// ============================================================================
// 8. Controller Endpoint Handlers Tests
// ============================================================================

test('Phase 4 Step 6 - Controller queryDocuments rejects missing question with 400', async () => {
  let resStatus = 0;
  let resJson = null;

  await ragController.queryDocuments(
    { body: {}, user: { userId: new mongoose.Types.ObjectId() } },
    {
      status: (s) => { resStatus = s; return { json: (j) => { resJson = j; } }; },
      json: (j) => { resJson = j; }
    },
    () => {}
  );

  assert.equal(resStatus, 400);
  assert.equal(resJson.success, false);
});

test('Phase 4 Step 6 - Controller getConversationById returns 404 for wrong user or missing conversation', async () => {
  const origFindOne = RAGConversation.findOne;
  try {
    RAGConversation.findOne = () => ({
      populate: () => Promise.resolve(null)
    });

    let resStatus = 0;
    let resJson = null;

    await ragController.getConversationById(
      { params: { id: new mongoose.Types.ObjectId().toString() }, user: { userId: new mongoose.Types.ObjectId() } },
      {
        status: (s) => { resStatus = s; return { json: (j) => { resJson = j; } }; },
        json: (j) => { resJson = j; }
      },
      () => {}
    );

    assert.equal(resStatus, 404);
    assert.equal(resJson.success, false);
  } finally {
    RAGConversation.findOne = origFindOne;
  }
});

test('Phase 4 Step 6 - Controller deleteConversation deletes conversation and cascades message cleanup', async () => {
  const convId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  const origFindOneAndDelete = RAGConversation.findOneAndDelete;
  const origDeleteMany = RAGMessage.deleteMany;

  let messagesDeleted = false;

  try {
    RAGConversation.findOneAndDelete = () => Promise.resolve({ _id: convId, userId });
    RAGMessage.deleteMany = (query) => {
      assert.equal(String(query.conversationId), String(convId));
      assert.equal(String(query.userId), String(userId));
      messagesDeleted = true;
      return Promise.resolve({ deletedCount: 5 });
    };

    let resJson = null;
    await ragController.deleteConversation(
      { params: { id: convId.toString() }, user: { userId } },
      { json: (j) => { resJson = j; } },
      () => {}
    );

    assert.equal(resJson.success, true);
    assert.equal(messagesDeleted, true);
  } finally {
    RAGConversation.findOneAndDelete = origFindOneAndDelete;
    RAGMessage.deleteMany = origDeleteMany;
  }
});

// ============================================================================
// 9. Phase 4 Step 6 Security & Reliability Audit Verification Tests
// ============================================================================

test('Phase 4 Step 6 Audit - sanitizeAnswerText and validateCitations scrub hallucinated tags from text', () => {
  const sourceMap = new Map();
  sourceMap.set('SOURCE_1', {
    sourceId: 'SOURCE_1',
    fileName: 'Algo.pdf',
    chunkIndex: 0,
    pageNumber: 5,
    excerpt: 'Dijkstra algorithm.'
  });

  const rawAnswer = 'According to [SOURCE_1], shortest path is solved. However, [SOURCE_99] claims otherwise, and [SOURCE_42] is also fake.';
  const validated = retrievalService.validateCitations(rawAnswer, sourceMap);

  assert.equal(validated.length, 1);
  assert.equal(validated[0].sourceId, 'SOURCE_1');
  assert.ok(!validated.sanitizedAnswer.includes('[SOURCE_99]'), 'SOURCE_99 must be scrubbed from answer text');
  assert.ok(!validated.sanitizedAnswer.includes('[SOURCE_42]'), 'SOURCE_42 must be scrubbed from answer text');
  assert.ok(validated.sanitizedAnswer.includes('[SOURCE_1]'), 'SOURCE_1 must remain in answer text');

  const cleanDirect = retrievalService.sanitizeAnswerText(rawAnswer, sourceMap);
  assert.ok(!cleanDirect.includes('[SOURCE_99]'));
  assert.ok(!cleanDirect.includes('[SOURCE_42]'));
  assert.ok(cleanDirect.includes('[SOURCE_1]'));
});

test('Phase 4 Step 6 Audit - fetchOriginalChunks excludes mismatched tenant and documentId points', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const legitimateDocId = new mongoose.Types.ObjectId();
  const spoofedDocId = new mongoose.Types.ObjectId();
  const chunkId = new mongoose.Types.ObjectId();

  const qdrantPoints = [
    {
      id: 'uuid-1',
      score: 0.88,
      payload: {
        chunkId: String(chunkId),
        documentId: String(spoofedDocId), // payload documentId does not match db chunk documentId
        userId: String(studentId)
      }
    }
  ];

  const mockDeps = {
    DocumentChunk: {
      find: () => ({
        select: () => Promise.resolve([
          {
            _id: chunkId,
            documentId: legitimateDocId, // legitimate doc
            userId: studentId,
            chunkText: 'Some legitimate text'
          }
        ])
      })
    }
  };

  const result = await retrievalService.fetchOriginalChunks(qdrantPoints, studentId, mockDeps);
  assert.equal(result.chunks.length, 0, 'Chunk with mismatched documentId must be excluded');
  assert.equal(result.missingCount, 1);
});

test('Phase 4 Step 6 Audit - fetchOriginalChunks excludes stale, mock, or invalid model chunks', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const chunkMock = new mongoose.Types.ObjectId();
  const chunkWrongModel = new mongoose.Types.ObjectId();
  const chunkWrongStatus = new mongoose.Types.ObjectId();

  const qdrantPoints = [
    { id: 'u-1', score: 0.9, payload: { chunkId: String(chunkMock), documentId: String(docId), userId: String(studentId) } },
    { id: 'u-2', score: 0.8, payload: { chunkId: String(chunkWrongModel), documentId: String(docId), userId: String(studentId) } },
    { id: 'u-3', score: 0.7, payload: { chunkId: String(chunkWrongStatus), documentId: String(docId), userId: String(studentId) } }
  ];

  const mockDeps = {
    DocumentChunk: {
      find: () => ({
        select: () => Promise.resolve([
          { _id: chunkMock, documentId: docId, userId: studentId, chunkText: 'text 1', isMockEmbedding: true },
          { _id: chunkWrongModel, documentId: docId, userId: studentId, chunkText: 'text 2', embeddingModel: 'old-model' },
          { _id: chunkWrongStatus, documentId: docId, userId: studentId, chunkText: 'text 3', embeddingStatus: 'pending' }
        ])
      })
    }
  };

  const result = await retrievalService.fetchOriginalChunks(qdrantPoints, studentId, mockDeps);
  assert.equal(result.chunks.length, 0, 'All invalid chunks must be rejected');
  assert.equal(result.missingCount, 3);
});

test('Phase 4 Step 6 Audit - executeRAGPipeline rejects invalid documentId format with 400', async () => {
  const studentId = new mongoose.Types.ObjectId();
  await assert.rejects(
    async () => {
      await retrievalService.executeRAGPipeline({
        question: 'What is this?',
        userId: studentId,
        documentIds: ['not-a-valid-mongo-id']
      });
    },
    (err) => err.status === 400 && err.message.includes('Invalid document ID format')
  );
});

test('Phase 4 Step 6 Audit - executeRAGPipeline rejects unindexed selected documents with 400', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const unindexedDocId = new mongoose.Types.ObjectId();

  const mockDeps = {
    Document: {
      find: () => Promise.resolve([
        {
          _id: unindexedDocId,
          userId: studentId,
          originalFileName: 'unindexed_notes.pdf',
          processingStatus: 'chunked', // Not indexed yet!
          indexedChunkCount: 0
        }
      ])
    }
  };

  await assert.rejects(
    async () => {
      await retrievalService.executeRAGPipeline(
        {
          question: 'What is this?',
          userId: studentId,
          documentIds: [unindexedDocId]
        },
        mockDeps
      );
    },
    (err) => err.status === 400 && err.message.includes('has not been indexed into Qdrant yet')
  );
});

test('Phase 4 Step 6 Audit - Controller queryDocuments rejects query exceeding 1000 chars with 400', async () => {
  let resStatus = 0;
  let resJson = null;

  await ragController.queryDocuments(
    {
      body: { question: 'A'.repeat(1005) },
      user: { userId: new mongoose.Types.ObjectId() }
    },
    {
      status: (s) => { resStatus = s; return { json: (j) => { resJson = j; } }; },
      json: (j) => { resJson = j; }
    },
    () => {}
  );

  assert.equal(resStatus, 400);
  assert.equal(resJson.success, false);
  assert.ok(resJson.message.includes('exceeds maximum length of 1000'));
});

test('Phase 4 Step 6 Audit - Controller getConversationById and deleteConversation reject malformed ObjectId with 404', async () => {
  let resStatusGet = 0;
  let resJsonGet = null;
  await ragController.getConversationById(
    { params: { id: 'invalid-id-format' }, user: { userId: new mongoose.Types.ObjectId() } },
    {
      status: (s) => { resStatusGet = s; return { json: (j) => { resJsonGet = j; } }; },
      json: (j) => { resJsonGet = j; }
    },
    () => {}
  );
  assert.equal(resStatusGet, 404);

  let resStatusDel = 0;
  let resJsonDel = null;
  await ragController.deleteConversation(
    { params: { id: 'invalid-id-format' }, user: { userId: new mongoose.Types.ObjectId() } },
    {
      status: (s) => { resStatusDel = s; return { json: (j) => { resJsonDel = j; } }; },
      json: (j) => { resJsonDel = j; }
    },
    () => {}
  );
  assert.equal(resStatusDel, 404);
});

// ============================================================================
// 10. Final Closure Check Verification Tests (Persistence Rollback & Citations)
// ============================================================================

test('Phase 4 Step 6 Closure - executeRAGPipeline rolls back newly created conversation if message creation fails', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const createdConvId = new mongoose.Types.ObjectId();
  let deleteOneCalled = false;

  const mockDeps = {
    Document: { find: () => Promise.resolve([]) },
    DocumentChunk: { find: () => ({ select: () => Promise.resolve([]) }) },
    RAGConversation: {
      create: () => Promise.resolve({ _id: createdConvId, userId: studentId }),
      deleteOne: (query) => {
        if (String(query._id) === String(createdConvId)) {
          deleteOneCalled = true;
        }
        return Promise.resolve({ deletedCount: 1 });
      }
    },
    RAGMessage: {
      create: () => {
        // Simulate message creation error (e.g. database disconnect)
        throw new Error('Database write failure during RAGMessage.create');
      },
      deleteMany: () => Promise.resolve({ deletedCount: 0 })
    },
    qdrantClient: {
      collectionExists: async () => ({ exists: true }),
      query: async () => ({ points: [] })
    }
  };

  await assert.rejects(
    async () => {
      await retrievalService.executeRAGPipeline(
        { question: 'What is deep learning?', userId: studentId },
        mockDeps
      );
    },
    (err) => err.message.includes('Database write failure during RAGMessage.create')
  );

  assert.equal(deleteOneCalled, true, 'Orphaned conversation must be rolled back and deleted');
});

test('Phase 4 Step 6 Closure - comprehensive citation sanitization test scenarios', () => {
  const sourceMap = new Map();
  sourceMap.set('SOURCE_1', {
    sourceId: 'SOURCE_1',
    fileName: 'Algo_1.pdf',
    chunkIndex: 0,
    pageNumber: 10,
    excerpt: 'Binary search complexity is O(log n).'
  });
  sourceMap.set('SOURCE_2', {
    sourceId: 'SOURCE_2',
    fileName: 'Algo_2.pdf',
    chunkIndex: 2,
    pageNumber: null,
    excerpt: 'Merge sort complexity is O(n log n).'
  });

  // Scenario 1: [SOURCE_1] with valid source
  const s1 = retrievalService.validateCitations('Binary search takes logarithmic time [SOURCE_1].', sourceMap);
  assert.equal(s1.length, 1);
  assert.equal(s1[0].sourceId, 'SOURCE_1');
  assert.equal(s1.sanitizedAnswer, 'Binary search takes logarithmic time [SOURCE_1].');

  // Scenario 2: [SOURCE_99] with no corresponding source
  const s2 = retrievalService.validateCitations('Quantum search solves in O(1) [SOURCE_99].', sourceMap);
  assert.equal(s2.length, 0);
  assert.equal(s2.sanitizedAnswer, 'Quantum search solves in O(1).');

  // Scenario 3: Multiple valid and invalid references
  const s3 = retrievalService.validateCitations('According to [SOURCE_1] and [SOURCE_99], algorithms are vital, see also [SOURCE_2] and [SOURCE_42].', sourceMap);
  assert.equal(s3.length, 2);
  assert.deepEqual(s3.map(c => c.sourceId), ['SOURCE_1', 'SOURCE_2']);
  assert.ok(!s3.sanitizedAnswer.includes('[SOURCE_99]'));
  assert.ok(!s3.sanitizedAnswer.includes('[SOURCE_42]'));
  assert.ok(s3.sanitizedAnswer.includes('[SOURCE_1]'));
  assert.ok(s3.sanitizedAnswer.includes('[SOURCE_2]'));

  // Scenario 4: Repeated references
  const s4 = retrievalService.validateCitations('First mention [SOURCE_1]. Second mention of [SOURCE_1].', sourceMap);
  assert.equal(s4.length, 1, 'Repeated source must be deduplicated in citations array');
  assert.equal(s4.sanitizedAnswer, 'First mention [SOURCE_1]. Second mention of [SOURCE_1].');

  // Scenario 5: Malformed references
  const malformedText = 'Broken tags like [SOURCE_abc] or [SOURCE_] or [OTHER_1] or [SOURCE] should not validate.';
  const s5 = retrievalService.validateCitations(malformedText, sourceMap);
  assert.equal(s5.length, 0);

  // Scenario 6: Empty source map
  const s6 = retrievalService.validateCitations('Some facts claiming [SOURCE_1] and [SOURCE_2].', new Map());
  assert.equal(s6.length, 0);
  assert.equal(s6.sanitizedAnswer, 'Some facts claiming and.');
});
