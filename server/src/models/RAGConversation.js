const mongoose = require('mongoose');

const ragConversationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    default: 'New Document Query'
  },
  selectedDocumentIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  }]
}, { timestamps: true });

ragConversationSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('RAGConversation', ragConversationSchema);
