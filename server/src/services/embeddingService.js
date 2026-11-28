/**
 * Embedding Service — Phase 4 Step 4
 * Orchestrates embedding generation for document chunks using the centralized
 * Gemini client (llmClient.js). Handles batch processing, retry with exponential
 * backoff, status tracking, and vector validation.
 *
 * Does NOT implement Qdrant, vector search, or RAG retrieval — those are Step 5+.
 */

const { config } = require('../config/env');
const {
  generateEmbedding,
  generateEmbeddings,
  isMockMode,
  GeminiError,
  GeminiQuotaError,
  GeminiTimeoutError,
  GeminiNetworkError,
  GeminiServiceError
} = require('../ai/llmClient');

// ── Configuration ──────────────────────────────────────────────────────────
const DEFAULT_BATCH_SIZE = 50;
const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 1000;
const MAX_CHUNK_TEXT_LENGTH = 25000; // ~8192 tokens ≈ ~25K chars safety limit
const EMBEDDING_INPUT_VERSION = 'asymmetric-qa-v1';

/**
 * Formats a document chunk using asymmetric retrieval formatting for gemini-embedding-2.
 * Stores 'title: filename | text: chunk content' for document embeddings.
 * @param {string} chunkText - Raw chunk text
 * @param {string} [sourceFileName] - Source file name
 * @returns {string} Formatted text for embedding input
 */
function formatDocumentChunkForEmbedding(chunkText, sourceFileName) {
  const title = (sourceFileName || 'Document').trim();
  const text = (chunkText || '').trim();
  return `title: ${title} | text: ${text}`;
}

/**
 * Formats a search query using matching asymmetric retrieval formatting for gemini-embedding-2.
 * Used for future semantic retrieval in Phase 4 Step 5+.
 * @param {string} queryText - User search question
 * @returns {string} Formatted query text for embedding input
 */
function formatQueryForEmbedding(queryText) {
  return `task: question answering | query: ${(queryText || '').trim()}`;
}

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Sleep for a specified number of milliseconds.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Determine whether an error is retryable.
 */
function isRetryableError(err) {
  if (err instanceof GeminiQuotaError) return true;
  if (err instanceof GeminiTimeoutError) return true;
  if (err instanceof GeminiNetworkError) return true;
  if (err instanceof GeminiServiceError) return true;
  if (err instanceof GeminiError && err.isRetryable) return true;
  return false;
}

/**
 * Validate that a vector meets expected quality constraints.
 */
function validateEmbeddingVector(values, expectedDimensions) {
  if (!Array.isArray(values)) {
    return { valid: false, reason: 'Embedding is not an array.' };
  }
  if (values.length === 0) {
    return { valid: false, reason: 'Embedding vector is empty.' };
  }
  if (expectedDimensions && values.length !== expectedDimensions) {
    return { valid: false, reason: `Expected ${expectedDimensions} dimensions, got ${values.length}.` };
  }
  for (let i = 0; i < values.length; i++) {
    if (typeof values[i] !== 'number' || !Number.isFinite(values[i])) {
      return { valid: false, reason: `Non-finite value at index ${i}.` };
    }
  }
  return { valid: true };
}

// ── Core Functions ─────────────────────────────────────────────────────────

/**
 * Generate an embedding for a single text with retry logic.
 * @param {string} text
 * @param {Object} options
 * @returns {Promise<{values: number[], model: string, dimensions: number, isMock: boolean}>}
 */
async function embedSingleText(text, options = {}) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    throw new GeminiError('Cannot embed empty text.', {
      category: 'VALIDATION_ERROR',
      status: 400,
      agent: 'embedding'
    });
  }

  if (text.length > MAX_CHUNK_TEXT_LENGTH) {
    throw new GeminiError(
      `Text exceeds maximum embeddable length (${text.length} chars > ${MAX_CHUNK_TEXT_LENGTH} limit).`,
      { category: 'VALIDATION_ERROR', status: 400, agent: 'embedding' }
    );
  }

  const maxRetries = options.maxRetries || MAX_RETRIES;
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await generateEmbedding(text, options);
      const validation = validateEmbeddingVector(
        result.values,
        options.dimensions || config.GEMINI_EMBEDDING_DIMENSIONS || 768
      );
      if (!validation.valid) {
        throw new GeminiError(`Vector validation failed: ${validation.reason}`, {
          category: 'VALIDATION_ERROR',
          status: 502,
          agent: 'embedding'
        });
      }
      return result;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isRetryableError(err)) {
        const backoff = INITIAL_BACKOFF_MS * Math.pow(2, attempt);
        console.warn(`[Embedding Service] Retry ${attempt + 1}/${maxRetries} after ${backoff}ms: ${err.message}`);
        await sleep(backoff);
      } else {
        break;
      }
    }
  }

  throw lastError;
}

/**
 * Generate embeddings for all chunks of a document.
 * Processes in batches, updates chunk statuses in-place, and returns a summary.
 *
 * @param {string} documentId - MongoDB Document _id
 * @param {string} userId - Owner userId for isolation
 * @param {Object} options
 * @param {number} options.batchSize - Chunks per batch (default: 50)
 * @param {Object} deps - Injected dependencies for testability
 * @param {Object} deps.DocumentChunk - Mongoose model
 * @param {Object} deps.Document - Mongoose model
 * @returns {Promise<Object>} Embedding summary
 */
async function embedDocumentChunks(documentId, userId, options = {}, deps = {}) {
  const DocumentChunk = deps.DocumentChunk || require('../models/DocumentChunk');
  const Document = deps.Document || require('../models/Document');

  const batchSize = options.batchSize || DEFAULT_BATCH_SIZE;
  const embeddingModel = options.model || config.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2';
  const dimensions = options.dimensions || config.GEMINI_EMBEDDING_DIMENSIONS || 768;

  // 1. Verify document ownership
  const document = await Document.findOne({ _id: documentId, userId });
  if (!document) {
    throw new GeminiError('Document not found or access denied.', {
      category: 'VALIDATION_ERROR',
      status: 404,
      agent: 'embedding'
    });
  }

  if (!document.chunkCount || document.chunkCount === 0) {
    throw new GeminiError('Document has no chunks to embed. Run chunking first.', {
      category: 'VALIDATION_ERROR',
      status: 400,
      agent: 'embedding'
    });
  }

  // 2. Fetch chunks that need embedding (pending or failed)
  const chunks = await DocumentChunk.find({
    documentId,
    userId,
    embeddingStatus: { $in: ['pending', 'failed'] }
  }).sort({ chunkIndex: 1 });

  if (chunks.length === 0) {
    // Check if all are already embedded
    const embeddedCount = await DocumentChunk.countDocuments({
      documentId,
      userId,
      embeddingStatus: 'embedded'
    });
    return {
      documentId,
      totalChunks: document.chunkCount,
      processed: 0,
      succeeded: 0,
      failed: 0,
      alreadyEmbedded: embeddedCount,
      embeddingModel,
      dimensions,
      isMock: isMockMode(options),
      message: 'All chunks already have embeddings.'
    };
  }

  // 3. Process in batches
  let succeeded = 0;
  let failed = 0;
  const failedDetails = [];

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);

    // Mark batch as processing
    const chunkIds = batch.map(c => c._id);
    await DocumentChunk.updateMany(
      { _id: { $in: chunkIds } },
      { $set: { embeddingStatus: 'processing', embeddingError: null } }
    );

    // Attempt batch embedding with asymmetric retrieval formatting
    try {
      const formattedTexts = batch.map(c =>
        formatDocumentChunkForEmbedding(c.chunkText, c.sourceFileName || document.originalFileName)
      );
      const result = await generateEmbeddings(formattedTexts, {
        ...options,
        model: embeddingModel,
        dimensions
      });

      // Update each chunk with its embedding
      for (let j = 0; j < batch.length; j++) {
        const chunk = batch[j];
        try {
          const vecValues = result.values[j];
          const validation = validateEmbeddingVector(vecValues, dimensions);
          if (!validation.valid) {
            throw new Error(`Vector validation failed: ${validation.reason}`);
          }

          await DocumentChunk.updateOne(
            { _id: chunk._id },
            {
              $set: {
                embedding: vecValues,
                embeddingModel: result.model,
                embeddingDimensions: result.dimensions,
                embeddingInputFormat: 'title: {sourceFileName} | text: {chunkText}',
                embeddingVersion: EMBEDDING_INPUT_VERSION,
                embeddingStatus: 'embedded',
                embeddedAt: new Date(),
                isMockEmbedding: result.isMock,
                embeddingError: null
              }
            }
          );
          succeeded++;
        } catch (chunkErr) {
          await DocumentChunk.updateOne(
            { _id: chunk._id },
            {
              $set: {
                embeddingStatus: 'failed',
                embeddingError: chunkErr.message
              }
            }
          );
          failed++;
          failedDetails.push({ chunkIndex: chunk.chunkIndex, error: chunkErr.message });
        }
      }
    } catch (batchErr) {
      // If the whole batch call fails, fall back to sequential with retries
      console.warn(`[Embedding Service] Batch failed, falling back to sequential: ${batchErr.message}`);

      for (const chunk of batch) {
        try {
          const formatted = formatDocumentChunkForEmbedding(
            chunk.chunkText,
            chunk.sourceFileName || document.originalFileName
          );
          const result = await embedSingleText(formatted, {
            ...options,
            model: embeddingModel,
            dimensions
          });

          await DocumentChunk.updateOne(
            { _id: chunk._id },
            {
              $set: {
                embedding: result.values,
                embeddingModel: result.model,
                embeddingDimensions: result.dimensions,
                embeddingInputFormat: 'title: {sourceFileName} | text: {chunkText}',
                embeddingVersion: EMBEDDING_INPUT_VERSION,
                embeddingStatus: 'embedded',
                embeddedAt: new Date(),
                isMockEmbedding: result.isMock,
                embeddingError: null
              }
            }
          );
          succeeded++;
        } catch (singleErr) {
          await DocumentChunk.updateOne(
            { _id: chunk._id },
            {
              $set: {
                embeddingStatus: 'failed',
                embeddingError: singleErr.message
              }
            }
          );
          failed++;
          failedDetails.push({ chunkIndex: chunk.chunkIndex, error: singleErr.message });
        }
      }
    }
  }

  // 4. Update document-level status
  const embeddedCount = await DocumentChunk.countDocuments({
    documentId,
    userId,
    embeddingStatus: 'embedded'
  });

  const updateData = {
    embeddedChunkCount: embeddedCount,
    embeddingModel
  };

  // Set document status to 'embedded' only if ALL chunks succeeded
  if (embeddedCount === document.chunkCount) {
    updateData.processingStatus = 'embedded';
  }

  await Document.updateOne({ _id: documentId, userId }, { $set: updateData });

  return {
    documentId,
    totalChunks: document.chunkCount,
    processed: succeeded + failed,
    succeeded,
    failed,
    alreadyEmbedded: 0,
    embeddedChunkCount: embeddedCount,
    embeddingModel,
    dimensions,
    isMock: isMockMode(options),
    failedDetails: failedDetails.length > 0 ? failedDetails : undefined,
    message: failed > 0
      ? `Embedding partially completed: ${succeeded} succeeded, ${failed} failed.`
      : `All ${succeeded} chunks embedded successfully.`
  };
}

/**
 * Get embedding status summary for a document.
 */
async function getEmbeddingStatus(documentId, userId, deps = {}) {
  const DocumentChunk = deps.DocumentChunk || require('../models/DocumentChunk');
  const Document = deps.Document || require('../models/Document');

  const document = await Document.findOne({ _id: documentId, userId });
  if (!document) {
    return null;
  }

  const statusCounts = await DocumentChunk.aggregate([
    { $match: { documentId: document._id, userId: document.userId } },
    { $group: { _id: '$embeddingStatus', count: { $sum: 1 } } }
  ]);

  const counts = { pending: 0, processing: 0, embedded: 0, failed: 0 };
  for (const item of statusCounts) {
    if (counts.hasOwnProperty(item._id)) {
      counts[item._id] = item.count;
    }
  }

  // Get sample of failed chunk errors
  const failedChunks = await DocumentChunk.find({
    documentId: document._id,
    userId: document.userId,
    embeddingStatus: 'failed'
  }).select('chunkIndex embeddingError').limit(5);

  return {
    documentId,
    originalFileName: document.originalFileName,
    processingStatus: document.processingStatus,
    totalChunks: document.chunkCount,
    embeddedChunkCount: document.embeddedChunkCount || 0,
    embeddingModel: document.embeddingModel || null,
    statusBreakdown: counts,
    isFullyEmbedded: counts.embedded === document.chunkCount && document.chunkCount > 0,
    failedChunks: failedChunks.length > 0 ? failedChunks.map(c => ({
      chunkIndex: c.chunkIndex,
      error: c.embeddingError
    })) : []
  };
}

/**
 * Retry failed embeddings for a document.
 */
async function retryFailedEmbeddings(documentId, userId, options = {}, deps = {}) {
  const DocumentChunk = deps.DocumentChunk || require('../models/DocumentChunk');

  // Reset failed chunks to pending
  const resetResult = await DocumentChunk.updateMany(
    { documentId, userId, embeddingStatus: 'failed' },
    { $set: { embeddingStatus: 'pending', embeddingError: null } }
  );

  if (resetResult.modifiedCount === 0) {
    return {
      documentId,
      resetCount: 0,
      message: 'No failed chunks found to retry.'
    };
  }

  // Re-run embedding
  const result = await embedDocumentChunks(documentId, userId, options, deps);
  return {
    ...result,
    retriedCount: resetResult.modifiedCount
  };
}

module.exports = {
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
};

