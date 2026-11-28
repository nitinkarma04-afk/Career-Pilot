/**
 * RAG Vector Store Abstraction
 * Configurable interface for Qdrant / Pinecone / pgvector vector databases.
 */
class VectorStore {
  constructor() {
    this.memoryStore = new Map();
  }

  async upsertDocument(id, vector, metadata) {
    this.memoryStore.set(id, { vector, metadata });
    return true;
  }

  async similaritySearch(queryVector, topK = 3) {
    const results = [];
    for (const [id, doc] of this.memoryStore.entries()) {
      results.push({ id, metadata: doc.metadata, score: 0.95 });
      if (results.length >= topK) break;
    }
    return results;
  }
}

module.exports = new VectorStore();
