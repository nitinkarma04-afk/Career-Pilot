/**
 * Qdrant Vector Database Integration Service — Phase 4 Step 5
 * Centralized service managing Qdrant collection initialization, payload indexing,
 * batch point upserts, document vector deletion, health checking, and status retrieval.
 *
 * Vectors: 768-dimensional dense vectors (gemini-embedding-2, Cosine distance).
 * Point IDs: Deterministic RFC-4122 v4 UUIDs generated from MongoDB chunk IDs.
 * Tenant Isolation: Strict userId payload tracking and mandatory user-filtered deletions.
 */

const crypto = require('crypto');
const { QdrantClient } = require('@qdrant/js-client-rest');
const { config } = require('../config/env');

const DEFAULT_UPSERT_BATCH_SIZE = 50;
const MAX_UPSERT_RETRIES = 3;
const INITIAL_BACKOFF_MS = 800;
const EXPECTED_VECTOR_DIMENSIONS = 768;
const EXPECTED_DISTANCE_METRIC = 'Cosine';

// Frequently filtered payload fields indexed for multi-tenant query acceleration
const DEFAULT_PAYLOAD_INDEXES = [
  { field_name: 'userId', field_schema: 'keyword' },
  { field_name: 'documentId', field_schema: 'keyword' },
  { field_name: 'chunkId', field_schema: 'keyword' },
  { field_name: 'embeddingModel', field_schema: 'keyword' },
  { field_name: 'embeddingVersion', field_schema: 'keyword' },
  { field_name: 'isMockEmbedding', field_schema: 'bool' }
];

/**
 * Safely creates payload indexes without failing if they already exist.
 */
async function ensurePayloadIndexes(client, collectionName) {
  if (typeof client.createPayloadIndex !== 'function') return;
  for (const { field_name, field_schema } of DEFAULT_PAYLOAD_INDEXES) {
    try {
      await client.createPayloadIndex(collectionName, {
        field_name,
        field_schema
      });
    } catch (idxErr) {
      // Some Qdrant versions throw if index already exists; safely ignore
    }
  }
}

// In-flight concurrency lock to prevent race conditions during simultaneous indexing requests
const activeIndexingLocks = new Set();

// ── Client Singleton ────────────────────────────────────────────────────────
let qdrantClientInstance = null;

/**
 * Returns the singleton QdrantClient instance.
 */
function getQdrantClient() {
  if (!qdrantClientInstance) {
    const clientOptions = {
      url: config.QDRANT_URL || 'http://localhost:6333',
      checkCompatibility: false
    };

    if (config.QDRANT_API_KEY && config.QDRANT_API_KEY.trim()) {
      clientOptions.apiKey = config.QDRANT_API_KEY.trim();
    }

    qdrantClientInstance = new QdrantClient(clientOptions);
  }
  return qdrantClientInstance;
}

/**
 * Utility to convert any MongoDB ObjectId or string into a deterministic RFC-4122 v4 UUID.
 * Guarantees idempotent point IDs without Qdrant rejecting invalid non-UUID formats.
 * @param {string|Object} mongoId
 * @returns {string} RFC-4122 v4 formatted UUID
 */
function chunkIdToUUID(mongoId) {
  const str = String(mongoId || '');
  const hash = crypto.createHash('md5').update(str).digest('hex');
  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    '4' + hash.substring(13, 16),
    '8' + hash.substring(17, 20),
    hash.substring(20, 32)
  ].join('-');
}

/**
 * Sleep helper for retry backoff.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Checks if an error is transient and retryable.
 */
function isTransientQdrantError(err) {
  const msg = (err && err.message ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound') ||
    msg.includes('fetch failed') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504')
  );
}

// ── Collection Management ───────────────────────────────────────────────────

/**
 * Ensures the Qdrant vector collection exists with exact 768-dim Cosine configuration.
 * Creates keyword payload indexes on userId, documentId, and chunkId for efficient filtering.
 * Safe to call repeatedly without recreating existing collections.
 *
 * @param {Object} options
 * @param {Object} [deps] - Injected QdrantClient for testing
 * @returns {Promise<{initialized: boolean, collectionName: string, message: string}>}
 */
async function initializeCollection(options = {}, deps = {}) {
  const client = deps.client || getQdrantClient();
  const collectionName = options.collectionName || config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';

  try {
    const exists = await client.collectionExists(collectionName);

    if (exists && (exists.exists || exists === true)) {
      // Validate collection configuration
      const info = await client.getCollection(collectionName);
      const vectorsConfig = info && info.config && info.config.params && info.config.params.vectors;

      let actualSize = null;
      let actualDistance = null;

      if (vectorsConfig && typeof vectorsConfig === 'object') {
        if (typeof vectorsConfig.size === 'number') {
          actualSize = vectorsConfig.size;
          actualDistance = vectorsConfig.distance;
        } else if (vectorsConfig[''] && typeof vectorsConfig[''].size === 'number') {
          // Default unnamed vector config
          actualSize = vectorsConfig[''].size;
          actualDistance = vectorsConfig[''].distance;
        }
      }

      if (actualSize !== null && actualSize !== EXPECTED_VECTOR_DIMENSIONS) {
        throw new Error(
          `Qdrant collection "${collectionName}" has incompatible dimensions (${actualSize} != expected ${EXPECTED_VECTOR_DIMENSIONS}).`
        );
      }

      // Safely ensure all required payload indexes exist on existing collection
      await ensurePayloadIndexes(client, collectionName);

      return {
        initialized: true,
        collectionName,
        alreadyExisted: true,
        message: `Qdrant collection "${collectionName}" already exists and is compatible.`
      };
    }

    // Create collection
    await client.createCollection(collectionName, {
      vectors: {
        size: EXPECTED_VECTOR_DIMENSIONS,
        distance: EXPECTED_DISTANCE_METRIC
      }
    });

    // Create keyword/boolean payload indexes for low-latency multi-tenant filtering
    await ensurePayloadIndexes(client, collectionName);

    return {
      initialized: true,
      collectionName,
      alreadyExisted: false,
      message: `Qdrant collection "${collectionName}" created successfully with 768-dim Cosine vectors.`
    };
  } catch (error) {
    console.error(`[Qdrant Error] Collection initialization failed for "${collectionName}":`, error.message);
    throw error;
  }
}

/**
 * Validates vector integrity before upserting into Qdrant.
 * Confirms exact 768 dimensions, finite values, real embedding flag,
 * model identifier, asymmetric QA version, and 'embedded' status.
 */
function validateVectorForIndexing(vector, chunk) {
  if (!Array.isArray(vector)) {
    return { valid: false, reason: 'Vector must be an array.' };
  }
  if (vector.length !== EXPECTED_VECTOR_DIMENSIONS) {
    return { valid: false, reason: `Vector length (${vector.length}) does not match required ${EXPECTED_VECTOR_DIMENSIONS} dimensions.` };
  }
  if (!vector.every(v => typeof v === 'number' && Number.isFinite(v))) {
    return { valid: false, reason: 'Vector contains non-finite values (NaN or Infinity).' };
  }
  if (chunk) {
    if (chunk.isMockEmbedding === true) {
      return { valid: false, reason: 'Mock embeddings cannot be indexed into the production Qdrant collection.' };
    }
    if (chunk.embeddingStatus && chunk.embeddingStatus !== 'embedded') {
      return { valid: false, reason: `Chunk embedding status is "${chunk.embeddingStatus}". Expected "embedded".` };
    }
    if (chunk.embeddingModel && chunk.embeddingModel !== 'gemini-embedding-2') {
      return { valid: false, reason: `Embedding model "${chunk.embeddingModel}" is invalid. Expected "gemini-embedding-2".` };
    }
    if (chunk.embeddingVersion && chunk.embeddingVersion !== 'asymmetric-qa-v1') {
      return { valid: false, reason: `Embedding version "${chunk.embeddingVersion}" is invalid. Expected "asymmetric-qa-v1".` };
    }
  }
  return { valid: true };
}

// ── Point Upserting ─────────────────────────────────────────────────────────

/**
 * Batch upserts point structures into Qdrant with wait=true and exponential backoff.
 * @param {Array<Object>} points - Array of { id, vector, payload }
 * @param {Object} options
 * @param {Object} deps
 * @returns {Promise<{upsertedCount: number}>}
 */
async function upsertChunkVectors(points, options = {}, deps = {}) {
  if (!Array.isArray(points) || points.length === 0) {
    return { upsertedCount: 0 };
  }

  const client = deps.client || getQdrantClient();
  const collectionName = options.collectionName || config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';
  const maxRetries = options.maxRetries || MAX_UPSERT_RETRIES;

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await client.upsert(collectionName, {
        wait: true,
        points
      });
      return { upsertedCount: points.length };
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isTransientQdrantError(err)) {
        const backoff = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
        console.warn(`[Qdrant Service] Upsert retry ${attempt + 1}/${maxRetries} after ${backoff}ms: ${err.message}`);
        await sleep(backoff);
      } else {
        break;
      }
    }
  }

  throw lastError;
}

// ── Document Indexing Orchestration ─────────────────────────────────────────

/**
 * Indexes eligible embedded chunks of a document into Qdrant.
 * Updates MongoDB chunk and parent document statuses accordingly.
 *
 * @param {string} documentId
 * @param {string} userId - Authenticated user ID for strict isolation
 * @param {Object} options
 * @param {Object} deps - Injected models and client
 * @returns {Promise<Object>} Indexing summary
 */
async function indexDocumentChunks(documentId, userId, options = {}, deps = {}) {
  const Document = deps.Document || require('../models/Document');
  const DocumentChunk = deps.DocumentChunk || require('../models/DocumentChunk');
  const client = deps.client || getQdrantClient();
  const collectionName = options.collectionName || config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';
  const batchSize = options.batchSize || DEFAULT_UPSERT_BATCH_SIZE;

  // Race condition protection: block concurrent indexing for the same document
  const lockKey = `${userId}:${documentId}`;
  if (activeIndexingLocks.has(lockKey)) {
    const err = new Error('Indexing is already in progress for this document.');
    err.status = 409;
    throw err;
  }
  activeIndexingLocks.add(lockKey);

  try {
    // 1. Verify document ownership
    const document = await Document.findOne({ _id: documentId, userId });
    if (!document) {
      const err = new Error('Document not found or access denied.');
      err.status = 404;
      throw err;
    }

    if (!document.chunkCount || document.chunkCount === 0) {
      const err = new Error('Document has no chunks to index.');
      err.status = 400;
      throw err;
    }

    // Document must be embedded or already chunked
    if (!['embedded', 'chunked', 'indexed'].includes(document.processingStatus) && document.processingStatus !== 'failed') {
      const err = new Error(`Document status "${document.processingStatus}" is not eligible for indexing. Embed chunks first.`);
      err.status = 400;
      throw err;
    }

    // 2. Ensure collection is initialized
    await initializeCollection({ collectionName }, { client });

    // 3. Find eligible embedded chunks that need indexing (or retrying)
    // Strict rule: Only chunks with embeddingStatus === 'embedded' and isMockEmbedding === false
    const chunks = await DocumentChunk.find({
      documentId: document._id,
      userId: document.userId,
      embeddingStatus: 'embedded'
    }).sort({ chunkIndex: 1 });

    if (chunks.length === 0) {
      const err = new Error('Document has no successfully embedded chunks to index. Run embedding first.');
      err.status = 400;
      throw err;
    }

    // Separate eligible real chunks from mock chunks
    const eligibleChunks = chunks.filter(c => c.isMockEmbedding !== true);
    if (eligibleChunks.length === 0) {
      const err = new Error('All document chunks carry mock embeddings. Generate real embeddings before indexing to Qdrant.');
      err.status = 400;
      throw err;
    }

    // If onlyUnindexed requested (e.g. during retry recovery), only process chunks not yet indexed
    const chunksToProcess = options.onlyUnindexed
      ? eligibleChunks.filter(c => c.indexingStatus !== 'indexed')
      : eligibleChunks;

    if (chunksToProcess.length === 0) {
      const indexedCount = await DocumentChunk.countDocuments({
        documentId: document._id,
        userId: document.userId,
        indexingStatus: 'indexed'
      });
      return {
        documentId,
        totalChunks: document.chunkCount,
        eligibleChunks: eligibleChunks.length,
        processed: 0,
        succeeded: 0,
        failed: 0,
        indexedChunkCount: indexedCount,
        collectionName,
        isFullyIndexed: indexedCount === eligibleChunks.length && eligibleChunks.length > 0,
        message: 'All eligible chunks are already indexed in Qdrant.'
      };
    }

    let succeeded = 0;
    let failed = 0;
    const failedDetails = [];
    const now = new Date();

    // 4. Batch process
    for (let i = 0; i < chunksToProcess.length; i += batchSize) {
      const batch = chunksToProcess.slice(i, i + batchSize);
      const validPoints = [];
      const validChunks = [];

      for (const chunk of batch) {
        const validation = validateVectorForIndexing(chunk.embedding, chunk);
        if (!validation.valid) {
          failed++;
          failedDetails.push({ chunkIndex: chunk.chunkIndex, error: validation.reason });
          await DocumentChunk.updateOne(
            { _id: chunk._id },
            { $set: { indexingStatus: 'failed', indexingError: validation.reason } }
          );
          continue;
        }

        const pointId = chunkIdToUUID(chunk._id);

        const payload = {
          userId: String(document.userId),
          documentId: String(document._id),
          chunkId: String(chunk._id),
          chunkIndex: chunk.chunkIndex,
          sourceFileName: chunk.sourceFileName || document.originalFileName,
          fileType: chunk.fileType || document.fileType,
          embeddingModel: chunk.embeddingModel || 'gemini-embedding-2',
          embeddingDimensions: chunk.embeddingDimensions || EXPECTED_VECTOR_DIMENSIONS,
          embeddingVersion: chunk.embeddingVersion || 'asymmetric-qa-v1',
          isMockEmbedding: false,
          indexedAt: now.toISOString()
        };

        if (typeof chunk.pageNumber === 'number') {
          payload.pageNumber = chunk.pageNumber;
        }

        validPoints.push({
          id: pointId,
          vector: chunk.embedding,
          payload
        });
        validChunks.push({ chunk, pointId });
      }

      if (validPoints.length > 0) {
        try {
          await upsertChunkVectors(validPoints, { collectionName }, { client });

          // Update MongoDB chunk records
          for (const item of validChunks) {
            await DocumentChunk.updateOne(
              { _id: item.chunk._id },
              {
                $set: {
                  indexingStatus: 'indexed',
                  qdrantPointId: item.pointId,
                  indexedAt: now,
                  indexingError: null
                }
              }
            );
            succeeded++;
          }
        } catch (upsertErr) {
          console.error(`[Qdrant Service] Batch upsert failure:`, upsertErr.message);
          for (const item of validChunks) {
            await DocumentChunk.updateOne(
              { _id: item.chunk._id },
              {
                $set: {
                  indexingStatus: 'failed',
                  indexingError: upsertErr.message
                }
              }
            );
            failed++;
            failedDetails.push({ chunkIndex: item.chunk.chunkIndex, error: upsertErr.message });
          }
        }
      }
    }

    // 5. Update parent document indexing status
    const indexedCount = await DocumentChunk.countDocuments({
      documentId: document._id,
      userId: document.userId,
      indexingStatus: 'indexed'
    });

    const updateDoc = {
      indexedChunkCount: indexedCount
    };

    // Only transition to 'indexed' when all eligible chunks have been indexed
    if (indexedCount === eligibleChunks.length && eligibleChunks.length > 0) {
      updateDoc.processingStatus = 'indexed';
      updateDoc.indexedAt = now;
      updateDoc.indexingError = '';
    } else if (failed > 0) {
      updateDoc.indexingError = `Indexing partially failed: ${failed} chunk(s) failed.`;
    }

    await Document.updateOne({ _id: documentId, userId }, { $set: updateDoc });

    return {
      documentId,
      totalChunks: document.chunkCount,
      eligibleChunks: eligibleChunks.length,
      processed: succeeded + failed,
      succeeded,
      failed,
      indexedChunkCount: indexedCount,
      collectionName,
      failedDetails: failedDetails.length > 0 ? failedDetails : undefined,
      isFullyIndexed: indexedCount === eligibleChunks.length && eligibleChunks.length > 0,
      message: failed > 0
        ? `Indexing partially completed: ${succeeded} succeeded, ${failed} failed.`
        : `All ${succeeded} chunk vectors indexed successfully into Qdrant.`
    };
  } finally {
    activeIndexingLocks.delete(lockKey);
  }
}

// ── Deletion & Cleanup ──────────────────────────────────────────────────────

/**
 * Deletes all Qdrant vectors associated with a document, strictly filtered by userId.
 * @param {string} documentId
 * @param {string} userId - Mandatory ownership filter
 * @param {Object} options
 * @param {Object} deps
 * @returns {Promise<{deleted: boolean, documentId: string}>}
 */
async function deleteDocumentVectors(documentId, userId, options = {}, deps = {}) {
  const client = deps.client || getQdrantClient();
  const collectionName = options.collectionName || config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';

  try {
    const exists = await client.collectionExists(collectionName);
    if (!exists || (exists.exists !== true && exists !== true)) {
      return { deleted: true, documentId, skipped: true, reason: 'Collection does not exist.' };
    }

    // Mandatory dual filter on both userId and documentId to guarantee tenant isolation
    await client.delete(collectionName, {
      wait: true,
      filter: {
        must: [
          { key: 'userId', match: { value: String(userId) } },
          { key: 'documentId', match: { value: String(documentId) } }
        ]
      }
    });

    return { deleted: true, documentId };
  } catch (error) {
    console.error(`[Qdrant Error] Deleting vectors for doc ${documentId} failed:`, error.message);
    throw error;
  }
}

// ── Status & Health ─────────────────────────────────────────────────────────

/**
 * Gets indexing status summary for a document.
 */
async function getDocumentIndexStatus(documentId, userId, deps = {}) {
  const Document = deps.Document || require('../models/Document');
  const DocumentChunk = deps.DocumentChunk || require('../models/DocumentChunk');

  const document = await Document.findOne({ _id: documentId, userId });
  if (!document) return null;

  const statusCounts = await DocumentChunk.aggregate([
    { $match: { documentId: document._id, userId: document.userId } },
    { $group: { _id: '$indexingStatus', count: { $sum: 1 } } }
  ]);

  const counts = { pending: 0, indexed: 0, failed: 0 };
  for (const item of statusCounts) {
    if (counts.hasOwnProperty(item._id)) {
      counts[item._id] = item.count;
    }
  }

  const failedChunks = await DocumentChunk.find({
    documentId: document._id,
    userId: document.userId,
    indexingStatus: 'failed'
  }).select('chunkIndex indexingError').limit(5);

  return {
    documentId,
    originalFileName: document.originalFileName,
    processingStatus: document.processingStatus,
    chunkCount: document.chunkCount,
    embeddedChunkCount: document.embeddedChunkCount || 0,
    indexedChunkCount: document.indexedChunkCount || 0,
    indexingStatusBreakdown: counts,
    isFullyIndexed: document.processingStatus === 'indexed',
    indexedAt: document.indexedAt || null,
    indexingError: document.indexingError || null,
    failedChunks: failedChunks.map(c => ({
      chunkIndex: c.chunkIndex,
      error: c.indexingError
    }))
  };
}

/**
 * Retries failed indexing chunks for a document.
 * Only pending/failed chunks are sent to Qdrant to avoid re-upserting already-indexed points.
 */
async function retryDocumentIndexing(documentId, userId, options = {}, deps = {}) {
  const DocumentChunk = deps.DocumentChunk || require('../models/DocumentChunk');

  // Reset failed chunks to pending
  const resetResult = await DocumentChunk.updateMany(
    { documentId, userId, indexingStatus: 'failed' },
    { $set: { indexingStatus: 'pending', indexingError: null } }
  );

  // Re-run indexing for unindexed chunks
  const result = await indexDocumentChunks(
    documentId,
    userId,
    { ...options, onlyUnindexed: true },
    deps
  );
  return {
    ...result,
    retriedCount: resetResult.modifiedCount
  };
}

/**
 * Returns safe collection metadata without exposing secrets.
 */
async function getCollectionInfo(options = {}, deps = {}) {
  const client = deps.client || getQdrantClient();
  const collectionName = options.collectionName || config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';

  try {
    const exists = await client.collectionExists(collectionName);
    if (!exists || (exists.exists !== true && exists !== true)) {
      return { exists: false, collectionName };
    }

    const info = await client.getCollection(collectionName);
    return {
      exists: true,
      collectionName,
      status: info.status,
      vectorsCount: info.vectors_count || info.points_count || 0,
      indexedVectorsCount: info.indexed_vectors_count || 0,
      pointsCount: info.points_count || 0,
      vectorSize: EXPECTED_VECTOR_DIMENSIONS,
      distance: EXPECTED_DISTANCE_METRIC
    };
  } catch (error) {
    return {
      exists: false,
      collectionName,
      error: error.message
    };
  }
}

/**
 * Safe Qdrant health check.
 */
async function healthCheck(deps = {}) {
  const client = deps.client || getQdrantClient();
  const collectionName = config.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base';

  try {
    const collections = await client.getCollections();
    const info = await getCollectionInfo({ collectionName }, { client });

    return {
      healthy: true,
      url: config.QDRANT_URL,
      configuredCollection: collectionName,
      collectionExists: info.exists,
      totalCollections: (collections.collections || []).length,
      collectionDetails: info.exists ? {
        status: info.status,
        pointsCount: info.pointsCount
      } : null
    };
  } catch (error) {
    return {
      healthy: false,
      url: config.QDRANT_URL,
      configuredCollection: collectionName,
      error: error.message
    };
  }
}

module.exports = {
  getQdrantClient,
  chunkIdToUUID,
  initializeCollection,
  validateVectorForIndexing,
  upsertChunkVectors,
  indexDocumentChunks,
  deleteDocumentVectors,
  getDocumentIndexStatus,
  retryDocumentIndexing,
  getCollectionInfo,
  healthCheck,
  EXPECTED_VECTOR_DIMENSIONS,
  EXPECTED_DISTANCE_METRIC,
  DEFAULT_UPSERT_BATCH_SIZE,
  MAX_UPSERT_RETRIES
};

