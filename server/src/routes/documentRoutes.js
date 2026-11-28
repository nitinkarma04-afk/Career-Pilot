/**
 * Document Routes
 * Endpoints for PDF, DOCX, and TXT document ingestion, retrieval, chunking, and deletion.
 */

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { uploadSingleDocument } = require('../middleware/documentUploadMiddleware');
const {
  uploadDocument,
  getDocuments,
  getDocumentById,
  getDocumentChunks,
  reprocessDocumentChunks,
  deleteDocument,
  embedDocument,
  getDocumentEmbeddingStatus,
  retryDocumentEmbeddings,
  indexDocument,
  getDocumentIndexStatus,
  retryDocumentIndexing,
  getVectorHealth
} = require('../controllers/documentController');

// All document endpoints require authentication
router.use(authMiddleware);

// Upload and extract document, then generate chunks
router.post('/upload', uploadSingleDocument('document'), uploadDocument);

// Get list of documents for authenticated user
router.get('/', getDocuments);

// Safe vector database health check (Phase 4 Step 5)
router.get('/vector-health', getVectorHealth);

// Get specific document by ID
router.get('/:id', getDocumentById);

// Get chunks for specific document
router.get('/:id/chunks', getDocumentChunks);

// Reprocess chunks for a document
router.post('/:id/chunk', reprocessDocumentChunks);

// Generate embeddings for document chunks (Phase 4 Step 4)
router.post('/:id/embed', embedDocument);

// Get embedding status for a document (Phase 4 Step 4)
router.get('/:id/embedding-status', getDocumentEmbeddingStatus);

// Retry failed embeddings for a document (Phase 4 Step 4)
router.post('/:id/embed/retry', retryDocumentEmbeddings);

// Index document into Qdrant vector database (Phase 4 Step 5)
router.post('/:id/index', indexDocument);

// Get Qdrant index status for a document (Phase 4 Step 5)
router.get('/:id/index-status', getDocumentIndexStatus);

// Retry failed Qdrant indexing for a document (Phase 4 Step 5)
router.post('/:id/index/retry', retryDocumentIndexing);

// Delete document and its associated chunks and Qdrant points by ID
router.delete('/:id', deleteDocument);

module.exports = router;
