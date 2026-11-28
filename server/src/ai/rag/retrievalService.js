const embeddingService = require('./embeddingService');
const vectorStore = require('./vectorStore');

/**
 * RAG Context Retrieval Service
 */
class RetrievalService {
  async getRelevantStudentContext(query, userId) {
    const queryVector = await embeddingService.generateEmbedding(query);
    const matches = await vectorStore.similaritySearch(queryVector);
    return matches.map(m => m.metadata);
  }
}

module.exports = new RetrievalService();
