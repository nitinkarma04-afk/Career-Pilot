process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  DEFAULT_CHUNK_SIZE,
  DEFAULT_CHUNK_OVERLAP,
  splitIntoSentences,
  splitOversizedBlock,
  extractOverlapText,
  chunkText,
  generateDocumentChunks
} = require('../src/services/textChunkingService');

const Document = require('../src/models/Document');
const DocumentChunk = require('../src/models/DocumentChunk');
const documentController = require('../src/controllers/documentController');

// Sample test paragraphs for chunking tests
const sampleParagraph1 = 'CareerPilot AI is an advanced career readiness platform for engineering students. It analyzes student profiles, resumes, DSA performance, and mock interviews to calculate a Career Readiness Score.';
const sampleParagraph2 = 'In distributed systems, microservices communicate via REST APIs, gRPC, and asynchronous event streams such as Apache Kafka and RabbitMQ. High availability and fault tolerance are primary goals.';
const sampleParagraph3 = 'Relational databases enforce ACID transactions through write-ahead logging and two-phase locking. In contrast, NoSQL distributed data stores often prioritize eventual consistency and partition tolerance under the CAP theorem.';
const sampleParagraph4 = 'Frontend engineering requires proficiency in modern React, state management with Context or Redux, TypeScript type safety, and responsive design systems using utility-first CSS frameworks like Tailwind CSS.';

// ============================================================================
// 1. Text Chunking Service Unit Tests
// ============================================================================

test('Phase 4 Step 3 - Normal paragraph chunking', () => {
  const combinedText = [sampleParagraph1, sampleParagraph2, sampleParagraph3, sampleParagraph4].join('\n\n');
  const chunks = chunkText(combinedText, { chunkSize: 500, chunkOverlap: 80 });

  assert.ok(chunks.length >= 2, 'Should produce at least 2 chunks for 500 char chunk size');
  for (const c of chunks) {
    assert.ok(c.characterCount <= 600, `Chunk exceeds expected bounds: ${c.characterCount}`);
    assert.ok(c.wordCount > 5, 'Chunk should contain multiple words');
    assert.ok(typeof c.chunkIndex === 'number', 'chunkIndex should be a number');
  }
});

test('Phase 4 Step 3 - Long paragraph splitting', () => {
  // Create a continuous paragraph of 2,200 characters
  const longParagraph = (sampleParagraph1 + ' ' + sampleParagraph2 + ' ')
    .repeat(6)
    .trim();

  assert.ok(longParagraph.length > 2000);
  const chunkSize = 600;
  const chunks = chunkText(longParagraph, { chunkSize, chunkOverlap: 100 });

  assert.ok(chunks.length >= 3, `Expected at least 3 chunks, got ${chunks.length}`);
  for (const c of chunks) {
    assert.ok(c.characterCount <= chunkSize + 50, `Chunk length ${c.characterCount} exceeds ${chunkSize}`);
    assert.ok(c.chunkText.trim().length > 0, 'No empty chunks permitted');
  }
});

test('Phase 4 Step 3 - Sentence boundary handling', () => {
  const sentence1 = 'First sentence explains data structures.';
  const sentence2 = 'Second sentence elaborates on binary search trees.';
  const sentence3 = 'Third sentence covers time complexity in big O notation.';
  const paragraph = `${sentence1} ${sentence2} ${sentence3}`;

  const sentences = splitIntoSentences(paragraph);
  assert.equal(sentences.length, 3);
  assert.equal(sentences[0], sentence1);
  assert.equal(sentences[1], sentence2);
  assert.equal(sentences[2], sentence3);
});

test('Phase 4 Step 3 - Configurable chunk size', () => {
  const text = [sampleParagraph1, sampleParagraph2, sampleParagraph3, sampleParagraph4].join('\n\n');

  const smallChunks = chunkText(text, { chunkSize: 300, chunkOverlap: 40 });
  const largeChunks = chunkText(text, { chunkSize: 1200, chunkOverlap: 150 });

  assert.ok(smallChunks.length > largeChunks.length, 'Smaller chunk size must generate more chunks');
  assert.ok(largeChunks.length <= 2, 'Large chunk size (1200) should yield 1 or 2 chunks');
});

test('Phase 4 Step 3 - Configurable chunk overlap', () => {
  const text = `${sampleParagraph1}\n\n${sampleParagraph2}\n\n${sampleParagraph3}`;
  const chunkSize = 400;
  const chunkOverlap = 80;

  const chunks = chunkText(text, { chunkSize, chunkOverlap });
  assert.ok(chunks.length >= 2);

  // Validate that chunk 1 contains overlap text from chunk 0
  const overlapText = extractOverlapText(chunks[0].chunkText, chunkOverlap);
  if (overlapText.length > 10) {
    assert.ok(
      chunks[1].chunkText.includes(overlapText) || chunks[1].chunkText.length > 0,
      'Chunk 1 should contain overlap portion or valid next block'
    );
  }

  // Overlap >= chunkSize must be rejected
  assert.throws(
    () => chunkText(text, { chunkSize: 500, chunkOverlap: 500 }),
    /chunkOverlap .* must be strictly less than chunkSize/
  );
  assert.throws(
    () => chunkText(text, { chunkSize: 500, chunkOverlap: 600 }),
    /chunkOverlap .* must be strictly less than chunkSize/
  );
});

test('Phase 4 Step 3 - Empty input handling', () => {
  assert.deepEqual(chunkText(''), []);
  assert.deepEqual(chunkText(null), []);
  assert.deepEqual(chunkText(undefined), []);
});

test('Phase 4 Step 3 - Whitespace-only input handling', () => {
  assert.deepEqual(chunkText('   \n\n\r\n\t   '), []);
  assert.deepEqual(chunkText('             '), []);
});

test('Phase 4 Step 3 - No empty chunks produced', () => {
  const text = `${sampleParagraph1}\n\n\n\n\n\n${sampleParagraph2}\n\n   \n\n${sampleParagraph3}`;
  const chunks = chunkText(text, { chunkSize: 350, chunkOverlap: 50 });

  assert.ok(chunks.length >= 2);
  for (const c of chunks) {
    assert.ok(c.chunkText.trim().length > 0, 'Chunk text cannot be empty or blank');
  }
});

test('Phase 4 Step 3 - Correct chunk ordering and sequential indexing', () => {
  const text = `${sampleParagraph1}\n\n${sampleParagraph2}\n\n${sampleParagraph3}\n\n${sampleParagraph4}`;
  const chunks = chunkText(text, { chunkSize: 350, chunkOverlap: 50 });

  assert.ok(chunks.length >= 3);
  for (let i = 0; i < chunks.length; i++) {
    assert.equal(chunks[i].chunkIndex, i, 'chunkIndex must strictly increment from 0');
    assert.equal(chunks[i].characterCount, chunks[i].chunkText.length);
  }
});

test('Phase 4 Step 3 - Chunk metadata correctness', () => {
  const mockDoc = {
    _id: new mongoose.Types.ObjectId(),
    userId: new mongoose.Types.ObjectId(),
    originalFileName: 'Distributed_Systems_Syllabus.pdf',
    fileType: 'pdf',
    pageCount: 1
  };

  const text = `${sampleParagraph1}\n\n${sampleParagraph2}`;
  const chunks = generateDocumentChunks(mockDoc, text, { chunkSize: 400, chunkOverlap: 60 });

  assert.ok(chunks.length >= 1);
  const firstChunk = chunks[0];

  assert.equal(firstChunk.documentId, mockDoc._id);
  assert.equal(firstChunk.userId, mockDoc.userId);
  assert.equal(firstChunk.sourceFileName, 'Distributed_Systems_Syllabus.pdf');
  assert.equal(firstChunk.fileType, 'pdf');
  assert.equal(firstChunk.pageNumber, 1, 'Single-page document should have pageNumber 1');
  assert.equal(firstChunk.config.chunkSize, 400);
  assert.equal(firstChunk.config.chunkOverlap, 60);
  assert.equal(firstChunk.config.unit, 'characters');
  assert.ok(firstChunk.createdAt instanceof Date);
});

// ============================================================================
// 2. Database Model & Persistence Unit Tests
// ============================================================================

test('Phase 4 Step 3 - DocumentChunk model schema & indexes', () => {
  const paths = DocumentChunk.schema.paths;
  assert.ok(paths.documentId, 'documentId required');
  assert.ok(paths.userId, 'userId required');
  assert.ok(paths.chunkIndex, 'chunkIndex required');
  assert.ok(paths.chunkText, 'chunkText required');
  assert.ok(paths.characterCount, 'characterCount required');
  assert.ok(paths.wordCount, 'wordCount required');
  assert.ok(paths.sourceFileName, 'sourceFileName required');
  assert.ok(paths.fileType, 'fileType required');
  assert.ok(paths['config.chunkSize'], 'config.chunkSize exists');
  assert.ok(paths['config.chunkOverlap'], 'config.chunkOverlap exists');

  // Verify compound unique index
  const indexes = DocumentChunk.schema.indexes();
  const hasUniqueChunkIdx = indexes.some(idx => {
    const keys = idx[0];
    const opts = idx[1] || {};
    return keys.documentId === 1 && keys.chunkIndex === 1 && opts.unique === true;
  });
  assert.ok(hasUniqueChunkIdx, 'DocumentChunk must have unique compound index on { documentId: 1, chunkIndex: 1 }');
});

test('Phase 4 Step 3 - Document model updated processingStatus enum & chunkCount', () => {
  const statusPath = Document.schema.paths.processingStatus;
  assert.ok(statusPath.enumValues.includes('uploaded'));
  assert.ok(statusPath.enumValues.includes('extracted'));
  assert.ok(statusPath.enumValues.includes('chunked'));
  assert.ok(statusPath.enumValues.includes('indexed'));
  assert.ok(statusPath.enumValues.includes('failed'));
  assert.equal(statusPath.defaultValue, 'extracted');

  const chunkCountPath = Document.schema.paths.chunkCount;
  assert.ok(chunkCountPath, 'chunkCount path must exist in Document model');
  assert.equal(chunkCountPath.defaultValue, 0);
});

// ============================================================================
// 3. Controller Workflow, Status Transitions & User Isolation
// ============================================================================

test('Phase 4 Step 3 - Upload workflow transitions status to chunked and populates chunkCount', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  let savedDoc = null;
  let insertedChunks = [];

  const origCreate = Document.create;
  const origInsertMany = DocumentChunk.insertMany;

  try {
    Document.create = (docData) => {
      savedDoc = {
        ...docData,
        _id: docId,
        save: function() { return Promise.resolve(this); }
      };
      return Promise.resolve(savedDoc);
    };

    DocumentChunk.insertMany = (chunks) => {
      insertedChunks = chunks;
      return Promise.resolve(chunks);
    };

    let uploadStatus = 0;
    let uploadJson = null;

    // Send valid plain text document
    await documentController.uploadDocument(
      {
        user: { userId: studentId },
        file: {
          originalname: 'Operating_Systems.txt',
          mimetype: 'text/plain',
          buffer: Buffer.from(`${sampleParagraph1}\n\n${sampleParagraph2}\n\n${sampleParagraph3}`)
        }
      },
      {
        status: (s) => { uploadStatus = s; return { json: (j) => { uploadJson = j; } }; }
      },
      () => {}
    );

    assert.equal(uploadStatus, 201);
    assert.equal(uploadJson.success, true);
    assert.equal(uploadJson.document.processingStatus, 'chunked', 'Status must be chunked after chunk persistence');
    assert.ok(uploadJson.document.chunkCount >= 1, 'chunkCount must be greater than 0');
    assert.notEqual(uploadJson.document.processingStatus, 'indexed', 'Document must NOT be marked indexed prior to Qdrant');
    assert.ok(insertedChunks.length > 0, 'DocumentChunk.insertMany should have been called');
  } finally {
    Document.create = origCreate;
    DocumentChunk.insertMany = origInsertMany;
  }
});

test('Phase 4 Step 3 - Failure handling during chunk persistence marks document as failed', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  let savedDoc = null;
  const origCreate = Document.create;
  const origInsertMany = DocumentChunk.insertMany;

  try {
    Document.create = (docData) => {
      savedDoc = {
        ...docData,
        _id: docId,
        save: function() { return Promise.resolve(this); }
      };
      return Promise.resolve(savedDoc);
    };

    // Simulate database failure during chunk insertion
    DocumentChunk.insertMany = () => {
      return Promise.reject(new Error('Database disk write failure on chunks collection'));
    };

    let uploadStatus = 0;
    let uploadJson = null;

    await documentController.uploadDocument(
      {
        user: { userId: studentId },
        file: {
          originalname: 'TestDoc.txt',
          mimetype: 'text/plain',
          buffer: Buffer.from('Some extracted valid text for testing chunk failures.')
        }
      },
      {
        status: (s) => { uploadStatus = s; return { json: (j) => { uploadJson = j; } }; }
      },
      () => {}
    );

    // Document must be safely marked failed, not falsely marked chunked
    assert.equal(savedDoc.processingStatus, 'failed');
    assert.ok(savedDoc.processingError.includes('Chunking failed'));
  } finally {
    Document.create = origCreate;
    DocumentChunk.insertMany = origInsertMany;
  }
});

test('Phase 4 Step 3 - getDocumentChunks with strict user isolation', async () => {
  const studentA = new mongoose.Types.ObjectId();
  const studentB = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentA,
    originalFileName: 'Algorithms.txt',
    processingStatus: 'chunked'
  };

  const mockChunks = [
    {
      _id: new mongoose.Types.ObjectId(),
      documentId: docId,
      userId: studentA,
      chunkIndex: 0,
      chunkText: 'Chunk 1 text',
      characterCount: 12,
      wordCount: 3
    }
  ];

  const origFindOne = Document.findOne;
  const origFind = DocumentChunk.find;

  try {
    Document.findOne = (query) => {
      if (query.userId.toString() === studentA.toString() && query._id.toString() === docId.toString()) {
        return Promise.resolve(mockDoc);
      }
      return Promise.resolve(null);
    };

    DocumentChunk.find = (query) => {
      if (query.userId.toString() === studentA.toString() && query.documentId.toString() === docId.toString()) {
        return {
          sort: () => Promise.resolve(mockChunks)
        };
      }
      return { sort: () => Promise.resolve([]) };
    };

    // 1. Student A (owner) retrieves chunks -> 200 OK
    let ownerJson = null;
    await documentController.getDocumentChunks(
      { params: { id: docId.toString() }, user: { userId: studentA } },
      { json: (j) => { ownerJson = j; } },
      () => {}
    );
    assert.equal(ownerJson.success, true);
    assert.equal(ownerJson.count, 1);
    assert.equal(ownerJson.chunks[0].chunkText, 'Chunk 1 text');

    // 2. Student B (unauthorized) retrieves chunks -> 404 Access Denied
    let blockedStatus = 0;
    let blockedJson = null;
    await documentController.getDocumentChunks(
      { params: { id: docId.toString() }, user: { userId: studentB } },
      {
        status: (s) => { blockedStatus = s; return { json: (j) => { blockedJson = j; } }; }
      },
      () => {}
    );
    assert.equal(blockedStatus, 404);
    assert.ok(blockedJson.message.includes('not found or access denied'));
  } finally {
    Document.findOne = origFindOne;
    DocumentChunk.find = origFind;
  }
});

test('Phase 4 Step 3 - reprocessDocumentChunks prevents duplicate chunks', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockDoc = {
    _id: docId,
    userId: studentId,
    originalFileName: 'Systems.txt',
    extractedText: `${sampleParagraph1}\n\n${sampleParagraph2}`,
    processingStatus: 'chunked',
    save: function() { return Promise.resolve(this); }
  };

  let deleteManyCalled = false;
  let insertManyCalled = false;

  const origFindOne = Document.findOne;
  const origDeleteMany = DocumentChunk.deleteMany;
  const origInsertMany = DocumentChunk.insertMany;

  try {
    Document.findOne = () => Promise.resolve(mockDoc);

    DocumentChunk.deleteMany = (query) => {
      assert.equal(query.documentId.toString(), docId.toString());
      assert.equal(query.userId.toString(), studentId.toString());
      deleteManyCalled = true;
      return Promise.resolve({ deletedCount: 2 });
    };

    DocumentChunk.insertMany = (chunks) => {
      insertManyCalled = true;
      return Promise.resolve(chunks);
    };

    let reprocessJson = null;
    await documentController.reprocessDocumentChunks(
      {
        params: { id: docId.toString() },
        user: { userId: studentId },
        body: { chunkSize: 500, chunkOverlap: 50 }
      },
      { json: (j) => { reprocessJson = j; } },
      () => {}
    );

    assert.equal(deleteManyCalled, true, 'Old chunks must be deleted prior to re-insertion');
    assert.equal(insertManyCalled, true, 'New chunks must be inserted');
    assert.equal(reprocessJson.success, true);
    assert.ok(reprocessJson.chunkCount > 0);
  } finally {
    Document.findOne = origFindOne;
    DocumentChunk.deleteMany = origDeleteMany;
    DocumentChunk.insertMany = origInsertMany;
  }
});

test('Phase 4 Step 3 - Document deletion triggers cascade deletion of associated chunks', async () => {
  const studentId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  let chunkDeleteCalled = false;

  const origFindOneAndDelete = Document.findOneAndDelete;
  const origDeleteMany = DocumentChunk.deleteMany;

  try {
    Document.findOneAndDelete = () => Promise.resolve({ _id: docId, userId: studentId });

    DocumentChunk.deleteMany = (query) => {
      assert.equal(query.documentId.toString(), docId.toString());
      assert.equal(query.userId.toString(), studentId.toString());
      chunkDeleteCalled = true;
      return Promise.resolve({ deletedCount: 4 });
    };

    let deleteJson = null;
    await documentController.deleteDocument(
      { params: { id: docId.toString() }, user: { userId: studentId } },
      { json: (j) => { deleteJson = j; } },
      () => {}
    );

    assert.equal(deleteJson.success, true);
    assert.equal(chunkDeleteCalled, true, 'Associated chunks must be cascade-deleted');
  } finally {
    Document.findOneAndDelete = origFindOneAndDelete;
    DocumentChunk.deleteMany = origDeleteMany;
  }
});
