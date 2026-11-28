/**
 * Corpus Loader & Deterministic Chunk Generator for RAG Evaluation
 * Reads the 4 canonical evaluation documents from server/evaluation/corpus/
 * and generates deterministic Document and DocumentChunk objects using
 * the actual production textChunkingService.
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { generateDocumentChunks } = require('../src/services/textChunkingService');

const CORPUS_DIR = path.resolve(__dirname, 'corpus');

// Deterministic User ID for evaluation benchmark
const EVAL_USER_ID = new mongoose.Types.ObjectId('65f000000000000000000000');

// Canonical Document Manifest
const DOCUMENTS_MANIFEST = [
  {
    id: '65f000000000000000000001',
    fileName: 'os_kernel_architecture.txt',
    title: 'Operating System Kernel Architecture and Concurrency Management',
    fileType: 'txt',
    docTag: 'DOC-OS'
  },
  {
    id: '65f000000000000000000002',
    fileName: 'database_concurrency_control.txt',
    title: 'Relational Database Concurrency Control, Storage Engines, and Transaction Processing',
    fileType: 'txt',
    docTag: 'DOC-DB'
  },
  {
    id: '65f000000000000000000003',
    fileName: 'computer_networks_protocols.txt',
    title: 'Computer Networking Architecture, Transport Layer Mechanics, and Application Protocols',
    fileType: 'txt',
    docTag: 'DOC-NET'
  },
  {
    id: '65f000000000000000000004',
    fileName: 'distributed_systems_consensus.txt',
    title: 'Distributed Systems Fundamentals, Consensus Protocols, and Fault Tolerance',
    fileType: 'txt',
    docTag: 'DOC-DIST'
  }
];

/**
 * Loads the canonical evaluation corpus and chunks it using production chunking rules.
 * Returns { documents, chunks, chunkMap, documentMap }
 */
function loadEvaluationCorpus() {
  const documents = [];
  const chunks = [];
  const chunkMap = new Map();
  const documentMap = new Map();

  let globalChunkSeq = 1;

  for (const item of DOCUMENTS_MANIFEST) {
    const filePath = path.join(CORPUS_DIR, item.fileName);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Corpus file missing: ${filePath}`);
    }

    const rawText = fs.readFileSync(filePath, 'utf-8');
    const wordCount = rawText.trim().split(/\s+/).length;
    const charCount = rawText.length;

    const docId = new mongoose.Types.ObjectId(item.id);
    const docObj = {
      _id: docId,
      userId: EVAL_USER_ID,
      originalFileName: item.fileName,
      storedFileName: `eval-${item.fileName}`,
      mimeType: 'text/plain',
      fileSize: Buffer.byteLength(rawText, 'utf-8'),
      fileType: item.fileType,
      fileHash: `eval-hash-${item.docTag}`,
      extractedText: rawText,
      pageCount: null,
      wordCount,
      paragraphCount: rawText.split(/\n\s*\n/).length,
      processingStatus: 'indexed',
      indexedChunkCount: 0,
      embeddedChunkCount: 0,
      docTag: item.docTag
    };

    // Use production textChunkingService
    const rawChunks = generateDocumentChunks(docObj, rawText, {
      chunkSize: 1000,
      chunkOverlap: 150
    });

    const docChunks = rawChunks.map((rc, idx) => {
      // Create stable, deterministic chunk ObjectId
      const hexSeq = globalChunkSeq.toString(16).padStart(24, '0');
      const chunkId = new mongoose.Types.ObjectId(hexSeq);
      globalChunkSeq++;

      const chunkObj = {
        _id: chunkId,
        documentId: docId,
        userId: EVAL_USER_ID,
        chunkIndex: rc.chunkIndex,
        chunkText: rc.chunkText,
        characterCount: rc.characterCount,
        wordCount: rc.wordCount,
        sourceFileName: item.fileName,
        fileType: item.fileType,
        pageNumber: null,
        embeddingStatus: 'embedded',
        embeddingModel: 'gemini-embedding-2',
        embeddingDimensions: 768,
        embeddingVersion: 'asymmetric-qa-v1',
        indexingStatus: 'indexed',
        isMockEmbedding: false,
        docTag: item.docTag,
        chunkGlobalTag: `CHK-${item.docTag}-${idx + 1}`
      };

      chunkMap.set(String(chunkId), chunkObj);
      chunkMap.set(chunkObj.chunkGlobalTag, chunkObj);
      return chunkObj;
    });

    docObj.chunkCount = docChunks.length;
    docObj.embeddedChunkCount = docChunks.length;
    docObj.indexedChunkCount = docChunks.length;

    documents.push(docObj);
    documentMap.set(String(docId), docObj);
    documentMap.set(item.docTag, docObj);
    chunks.push(...docChunks);
  }

  return {
    documents,
    chunks,
    chunkMap,
    documentMap
  };
}

module.exports = {
  EVAL_USER_ID,
  DOCUMENTS_MANIFEST,
  loadEvaluationCorpus
};
