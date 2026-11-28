/**
 * RAG Controller — Phase 4 Step 6
 * HTTP request handlers for question answering, conversation history,
 * and multi-tenant RAG pipeline execution.
 */

const mongoose = require('mongoose');
const RAGConversation = require('../models/RAGConversation');
const RAGMessage = require('../models/RAGMessage');
const Document = require('../models/Document');
const DocumentChunk = require('../models/DocumentChunk');
const retrievalService = require('../services/retrievalService');

/**
 * Ask a natural-language question against indexed documents
 * POST /api/rag/query
 */
const queryDocuments = async (req, res, next) => {
  try {
    const { question, conversationId, documentIds, topK } = req.body || {};

    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Question is required and must be a non-empty string.'
      });
    }

    if (question.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Question exceeds maximum length of 1000 characters.'
      });
    }

    if (conversationId && !mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversationId format.'
      });
    }

    if (Array.isArray(documentIds)) {
      for (const dId of documentIds) {
        if (!mongoose.Types.ObjectId.isValid(dId)) {
          return res.status(400).json({
            success: false,
            message: `Invalid documentId format: "${dId}".`
          });
        }
      }
    }

    const result = await retrievalService.executeRAGPipeline(
      {
        question,
        userId: req.user.userId,
        conversationId,
        documentIds,
        topK
      },
      {
        Document,
        DocumentChunk,
        RAGConversation,
        RAGMessage
      }
    );

    res.json(result);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }
    if (error.isGeminiError) {
      return res.status(error.status || 500).json({
        success: false,
        message: error.message,
        category: error.category
      });
    }
    next(error);
  }
};

/**
 * List all conversations for the authenticated user
 * GET /api/rag/conversations
 */
const getConversations = async (req, res, next) => {
  try {
    const conversations = await RAGConversation.find({ userId: req.user.userId })
      .populate('selectedDocumentIds', 'originalFileName fileType')
      .sort({ updatedAt: -1 })
      .limit(50);

    res.json({
      success: true,
      count: conversations.length,
      conversations
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a specific conversation and its message history
 * GET /api/rag/conversations/:id
 */
const getConversationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied.'
      });
    }

    const conversation = await RAGConversation.findOne({
      _id: id,
      userId: req.user.userId
    }).populate('selectedDocumentIds', 'originalFileName fileType');

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied.'
      });
    }

    const messages = await RAGMessage.find({
      conversationId: id,
      userId: req.user.userId
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      conversation,
      messages
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a conversation and cascade-delete its messages
 * DELETE /api/rag/conversations/:id
 */
const deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied.'
      });
    }

    const deleted = await RAGConversation.findOneAndDelete({
      _id: id,
      userId: req.user.userId
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied.'
      });
    }

    // Cascade delete associated messages
    await RAGMessage.deleteMany({
      conversationId: id,
      userId: req.user.userId
    });

    res.json({
      success: true,
      message: 'Conversation deleted successfully.',
      deletedId: id
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  queryDocuments,
  getConversations,
  getConversationById,
  deleteConversation
};
