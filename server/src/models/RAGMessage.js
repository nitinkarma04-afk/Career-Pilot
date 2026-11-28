const mongoose = require('mongoose');

const citationSchema = new mongoose.Schema({
  sourceId: {
    type: String,
    required: true
  },
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  chunkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DocumentChunk',
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  chunkIndex: {
    type: Number,
    required: true
  },
  pageNumber: {
    type: Number,
    default: null
  },
  excerpt: {
    type: String,
    required: true
  }
}, { _id: false });

const ragMessageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RAGConversation',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  citations: {
    type: [citationSchema],
    default: []
  },
  retrievalMetadata: {
    queryEmbeddingMs: Number,
    qdrantSearchMs: Number,
    mongoFetchMs: Number,
    generationMs: Number,
    totalMs: Number,
    retrievedCount: Number,
    validChunkCount: Number
  }
}, { timestamps: true });

ragMessageSchema.index({ conversationId: 1, createdAt: 1 });
ragMessageSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('RAGMessage', ragMessageSchema);
