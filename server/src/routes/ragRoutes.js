/**
 * RAG API Router — Phase 4 Step 6
 * Endpoints for natural language document QA, conversation retrieval,
 * and chat history persistence with strict JWT authentication.
 */

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  queryDocuments,
  getConversations,
  getConversationById,
  deleteConversation
} = require('../controllers/ragController');

// All RAG routes strictly require authenticated JWT user context
router.use(authMiddleware);

// Question answering query endpoint
router.post('/query', queryDocuments);

// Conversation management endpoints
router.get('/conversations', getConversations);
router.get('/conversations/:id', getConversationById);
router.delete('/conversations/:id', deleteConversation);

module.exports = router;
