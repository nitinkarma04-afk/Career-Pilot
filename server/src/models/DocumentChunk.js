const mongoose = require('mongoose');

const documentChunkSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  chunkIndex: {
    type: Number,
    required: true,
    min: 0
  },
  chunkText: {
    type: String,
    required: true,
    trim: true
  },
  characterCount: {
    type: Number,
    required: true
  },
  wordCount: {
    type: Number,
    required: true
  },
  sourceFileName: {
    type: String,
    required: true,
    trim: true
  },
  fileType: {
    type: String,
    required: true,
    enum: ['pdf', 'docx', 'txt'],
    lowercase: true
  },
  pageNumber: {
    type: Number,
    default: null
  },
  config: {
    chunkSize: {
      type: Number,
      default: 1000
    },
    chunkOverlap: {
      type: Number,
      default: 150
    },
    unit: {
      type: String,
      default: 'characters'
    }
  },

  // ── Embedding Fields (Phase 4 Step 4) ──
  embedding: {
    type: [Number],
    default: undefined
  },
  embeddingModel: {
    type: String,
    default: null
  },
  embeddingDimensions: {
    type: Number,
    default: null
  },
  embeddingInputFormat: {
    type: String,
    default: null
  },
  embeddingVersion: {
    type: String,
    default: null
  },
  embeddingStatus: {
    type: String,
    enum: ['pending', 'processing', 'embedded', 'failed'],
    default: 'pending'
  },
  embeddingError: {
    type: String,
    default: null
  },
  embeddedAt: {
    type: Date,
    default: null
  },
  isMockEmbedding: {
    type: Boolean,
    default: false
  },

  // ── Qdrant Vector Indexing Fields (Phase 4 Step 5) ──
  indexingStatus: {
    type: String,
    enum: ['pending', 'indexed', 'failed'],
    default: 'pending'
  },
  qdrantPointId: {
    type: String,
    default: null
  },
  indexedAt: {
    type: Date,
    default: null
  },
  indexingError: {
    type: String,
    default: null
  }
}, { timestamps: true });

// Compound index to guarantee uniqueness of chunkIndex within a parent document
documentChunkSchema.index({ documentId: 1, chunkIndex: 1 }, { unique: true });

// Compound index for user-isolated queries and fast deletion
documentChunkSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('DocumentChunk', documentChunkSchema);

