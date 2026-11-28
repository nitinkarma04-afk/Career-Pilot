# CareerPilot AI — AI Architecture & Future RAG Integration

This document outlines the AI abstraction layer in `server/src/ai/`, agent routing patterns, and the integration blueprint for RAG (Retrieval-Augmented Generation), vector databases, LangChain, and LangGraph.

## AI Layer Directory Structure

```
server/src/ai/
├── agents/
│   ├── resumeAgent.js        # ATS scoring & keyword analysis agent
│   ├── dsaAgent.js           # DSA topic accuracy & feedback agent
│   ├── interviewAgent.js     # Technical question generation & answer grading agent
│   └── orchestrator.js       # Master domain router
├── prompts/                  # Standardized prompt templates
├── rag/
│   ├── embeddingService.js   # Vector embedding generator contract
│   ├── retrievalService.js   # Similarity search & retrieval contract
│   └── vectorStore.js        # In-memory / Qdrant vector database interface
└── llmClient.js              # Configurable LLM client with MOCK_AI=true fallback
```

## Mock Mode Isolation

When `MOCK_AI=true` or no `LLM_API_KEY` is configured:
- `llmClient.js` automatically returns realistic JSON mock responses for resume ATS scoring, interview evaluations, and mentor chats.
- No network calls fail, allowing full application flow testing offline.

---

## Future RAG & Specialized Agent Blueprint

```
Student Context (Resume, Skills, Projects, DSA, Interviews)
                          │
                          ▼
            Embedding Model (OpenAI / Cohere)
                          │
                          ▼
          Vector Database (Qdrant / pgvector)
                          │
                          ▼
        Retrieval Service (Top-K Similarity Match)
                          │
                          ▼
            LangChain / LangGraph Agent Router
     ┌────────────────────┼────────────────────┐
     ▼                    ▼                    ▼
Resume Agent          DSA Agent          Interview Agent
     └────────────────────┬────────────────────┘
                          ▼
                     LLM Model
                          │
                          ▼
             Personalized Student Growth Loop
```

### Document Ingestion, Chunking, Embedding & Complete RAG Pipeline (Phase 4 Steps 2–6)
1. **Multi-Format Ingestion (`server/src/services/documentExtractorService.js`)**:
   - Supports PDF (`pdf-parse` v2), DOCX (`mammoth`), and TXT with header signature (magic byte) verification (`%PDF-`, `PK\x03\x04`).
   - Normalizes newlines and verifies selectable text (rejects image-only/scanned documents).
2. **Text Chunking Engine (`server/src/services/textChunkingService.js`)**:
   - Splits extracted text using structural paragraph cuts (`\n\n`), sentence boundaries (`. `, `! `, `? `), and word-safe slices.
   - Enforces configurable parameters: `chunkSize` (1,000 characters) and `chunkOverlap` (150 characters) with zero word mutilation.
   - Persists individual chunks in `DocumentChunk` with sequential `chunkIndex` (0, 1, 2, ...).
3. **Embedding Generation Engine (`server/src/services/embeddingService.js`, `server/src/ai/llmClient.js`)**:
   - Uses Google's `gemini-embedding-2` model via `@google/genai` with configurable output dimensions via Matryoshka Representation Learning (default: 768 dimensions for storage and retrieval efficiency).
   - Batch chunk processing (50 chunks/batch) with exponential backoff retry for transient errors (429 quota, 503 high demand, timeouts).
   - Generates deterministic, L2-normalized embeddings via Mulberry32 PRNG in mock mode (`MOCK_AI=true`).
   - Validates vector integrity (dimensions, finite values, non-empty) before updating `DocumentChunk`.
   - Transitions document status to `embedded` upon complete chunk processing.
4. **Vector Store Integration (`server/src/services/qdrantService.js`)**:
   - Production Qdrant integration using `@qdrant/js-client-rest` with singleton client management.
   - Deterministic RFC-4122 v4 UUID point generation (`chunkIdToUUID`) from MongoDB chunk ObjectIds via MD5 hashing for idempotent upserts.
   - Collection (`careerpilot_knowledge_base`) initialized with 768 dimensions and Cosine distance metric.
   - Auto-creates keyword payload indexes on `userId`, `documentId`, and `chunkId` for sub-millisecond multi-tenant filtering.
   - Strict tenant isolation: all queries, indexing, and vector deletions filter by authenticated `userId`.
   - Rejects mock embeddings (`isMockEmbedding: true`) from being stored in Qdrant.
   - Transitions document status to `indexed` only when 100% of eligible chunks are successfully indexed.
   - Cascading cleanup: deletes associated Qdrant vector points when a document is deleted.
5. **Semantic Retrieval & Complete RAG Pipeline (`server/src/services/retrievalService.js`)**:
   - **Query Embedding**: Converts natural-language questions to 768-dim dense vectors using `formatQueryForEmbedding(question)` (`task: question answering | query: ...`) and `gemini-embedding-2`.
   - **Qdrant Vector Search**: Cosine similarity retrieval strictly filtered by `{ userId, isMockEmbedding: false, embeddingModel, embeddingVersion }` and optional user-verified `documentIds`.
   - **MongoDB Source-of-Truth Fetching**: Resolves chunk IDs against `DocumentChunk`, strictly matching `userId` and `documentId`, validating status (`embedded`), model (`gemini-embedding-2`), version (`asymmetric-qa-v1`), non-mock flag, and preserving Qdrant similarity ranking order.
   - **Context Construction**: Formats source blocks with stable identifiers (`[SOURCE_1]`, `[SOURCE_2]`), performs deduplication, and enforces a 12,000-character context budget (~3,000-4,000 tokens). Missing page numbers remain null (never invented).
   - **Gemini Grounded Generation**: Invokes Gemini with strict anti-hallucination rules and prompt injection defenses (treating document text strictly as untrusted passive reference data).
   - **Deterministic Citation Validation & Answer Text Scrubbing**: Scans output text for `[SOURCE_X]` tokens, validates them against the active MongoDB source map, and **cleanses hallucinated citation tokens (such as `[SOURCE_99]`) directly from the displayed answer text**.
   - **Atomic Conversation & Message Persistence**: Dedicated `RAGConversation` and `RAGMessage` Mongoose models storing conversation history, verified citations, and observability metrics (latencies and chunk counts). New conversations and messages are persisted only after generation succeeds to prevent orphaned records.
6. **Frontend Integration & Document Assistant UX (`client/src/pages/DocumentAssistantPage.tsx`, `client/src/pages/DocumentsPage.tsx`)**:
   - **Knowledge Base Lifecycle UI**: Visualizes the complete document lifecycle with explicit badges (`uploaded`, `extracted`, `chunked`, `embedded`, `indexed`, `failed`) and real-time processing feedback.
   - **Document Scoping Control**: Allows natural-language queries across the full library or isolated to specific documents. Unindexed documents are visibly disabled with tooltips to prevent query failures.
   - **Verified Citation Cards & Inspector**: Inline clickable citations linked to verified MongoDB excerpts without exposing raw database IDs.
   - **Responsive RAG Workspace**: Desktop split-pane layout and mobile-optimized slide-over conversation drawer with message-loading skeletons.

### Document Status Lifecycle
`uploaded` → `extracted` → `chunked` → `embedded` → `indexed` (or `failed` at any stage with retry support).
