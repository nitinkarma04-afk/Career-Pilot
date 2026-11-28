const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  originalFileName: {
    type: String,
    required: true,
    trim: true
  },
  storedFileName: {
    type: String,
    required: true,
    trim: true
  },
  mimeType: {
    type: String,
    required: true,
    trim: true
  },
  fileSize: {
    type: Number,
    required: true,
    default: 0
  },
  fileType: {
    type: String,
    required: true,
    enum: ['pdf', 'docx', 'txt'],
    lowercase: true
  },
  fileHash: {
    type: String,
    default: ''
  },
  extractedText: {
    type: String,
    default: ''
  },
  pageCount: {
    type: Number,
    default: null
  },
  wordCount: {
    type: Number,
    default: 0
  },
  paragraphCount: {
    type: Number,
    default: 0
  },
  chunkCount: {
    type: Number,
    default: 0
  },
  embeddedChunkCount: {
    type: Number,
    default: 0
  },
  indexedChunkCount: {
    type: Number,
    default: 0
  },
  embeddingModel: {
    type: String,
    default: null
  },
  indexedAt: {
    type: Date,
    default: null
  },
  indexingError: {
    type: String,
    default: ''
  },
  processingStatus: {
    type: String,
    enum: ['uploaded', 'extracted', 'chunked', 'embedded', 'indexed', 'failed'],
    default: 'extracted'
  },
  processingError: {
    type: String,
    default: ''
  }
}, { timestamps: true });

// Compound index for fast user-isolated document listing and sorting
documentSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Document', documentSchema);

