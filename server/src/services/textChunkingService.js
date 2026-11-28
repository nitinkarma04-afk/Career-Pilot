/**
 * Text Chunking Service
 * Transforms extracted document text into smaller, meaningful, overlapping
 * text chunks suitable for embedding generation and semantic retrieval.
 *
 * Implements paragraph-aware and sentence-aware chunking with configurable
 * character-based chunk size and overlap.
 *
 * Units: Character count (not tokens).
 */

const DEFAULT_CHUNK_SIZE = 1000;    // Target chunk size in characters (~150-200 words)
const DEFAULT_CHUNK_OVERLAP = 150;  // Overlap between adjacent chunks in characters (~25-30 words)

/**
 * Split text into individual sentences while preserving ending punctuation.
 * Handles periods, question marks, and exclamation marks followed by whitespace or line breaks.
 */
function splitIntoSentences(text) {
  if (!text || typeof text !== 'string') return [];
  
  // Match sentences ending in ., !, ?, or newlines
  const rawSentences = text.match(/[^.!?\n]+(?:[.!?]+(?=\s|$)|(?=\n|$))/g);
  if (!rawSentences || rawSentences.length === 0) {
    return [text.trim()];
  }

  return rawSentences
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

/**
 * Split a single oversized paragraph or sentence into chunks bounded by chunkSize.
 * Prefers word boundaries (spaces) over mid-word cuts.
 */
function splitOversizedBlock(block, chunkSize) {
  if (block.length <= chunkSize) {
    return [block];
  }

  const chunks = [];
  let remaining = block.trim();

  while (remaining.length > 0) {
    if (remaining.length <= chunkSize) {
      chunks.push(remaining);
      break;
    }

    // Try to cut at nearest space before chunkSize
    let cutIdx = remaining.lastIndexOf(' ', chunkSize);
    if (cutIdx === -1 || cutIdx < Math.floor(chunkSize * 0.4)) {
      // No sensible word boundary in window; perform hard boundary cut
      cutIdx = chunkSize;
    }

    const chunk = remaining.slice(0, cutIdx).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }
    remaining = remaining.slice(cutIdx).trim();
  }

  return chunks;
}

/**
 * Calculate boundary-safe overlap text from the end of a chunk.
 * Avoids cutting words in half by seeking the nearest word boundary.
 */
function extractOverlapText(chunkText, maxOverlap) {
  if (!chunkText || maxOverlap <= 0) return '';
  if (chunkText.length <= maxOverlap) return chunkText;

  // Take the tail of the chunkText
  const tail = chunkText.slice(-maxOverlap);
  // Find first space in the tail to start on a clean word boundary
  const firstSpaceIdx = tail.indexOf(' ');
  if (firstSpaceIdx !== -1 && firstSpaceIdx < tail.length - 1) {
    return tail.slice(firstSpaceIdx + 1).trim();
  }
  return tail.trim();
}

/**
 * Split extracted document text into structured, overlapping chunks.
 *
 * @param {string} text - Raw extracted text from document.
 * @param {Object} [options] - Configuration options.
 * @param {number} [options.chunkSize=1000] - Target chunk size in characters.
 * @param {number} [options.chunkOverlap=150] - Overlap length in characters.
 * @returns {Array<Object>} Array of raw chunk objects with text, counts, and indices.
 */
function chunkText(text, options = {}) {
  const chunkSize = typeof options.chunkSize === 'number' && options.chunkSize >= 50
    ? Math.floor(options.chunkSize)
    : DEFAULT_CHUNK_SIZE;

  let chunkOverlap = typeof options.chunkOverlap === 'number' && options.chunkOverlap >= 0
    ? Math.floor(options.chunkOverlap)
    : DEFAULT_CHUNK_OVERLAP;

  if (chunkOverlap >= chunkSize) {
    throw new Error(
      `chunkOverlap (${chunkOverlap}) must be strictly less than chunkSize (${chunkSize}).`
    );
  }

  if (!text || typeof text !== 'string') {
    return [];
  }

  // Normalize newlines and whitespace
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (normalized.length === 0) {
    return [];
  }

  // If entire text fits within a single chunk, return immediately
  if (normalized.length <= chunkSize) {
    const words = normalized.split(/\s+/).filter(Boolean);
    return [{
      chunkIndex: 0,
      chunkText: normalized,
      characterCount: normalized.length,
      wordCount: words.length
    }];
  }

  // 1. Break text into semantic building blocks (paragraphs)
  const rawParagraphs = normalized.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const blocks = [];

  for (const para of rawParagraphs) {
    if (para.length <= chunkSize) {
      blocks.push(para);
    } else {
      // Paragraph exceeds chunkSize: break into sentences
      const sentences = splitIntoSentences(para);
      for (const sentence of sentences) {
        if (sentence.length <= chunkSize) {
          blocks.push(sentence);
        } else {
          // Single sentence exceeds chunkSize: break into sub-blocks at word boundaries
          const subBlocks = splitOversizedBlock(sentence, chunkSize);
          blocks.push(...subBlocks);
        }
      }
    }
  }

  if (blocks.length === 0) {
    return [];
  }

  // 2. Greedily aggregate blocks into chunks with overlap
  const chunks = [];
  let currentBuffer = '';

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];

    if (!currentBuffer) {
      currentBuffer = block;
      continue;
    }

    const testBuffer = currentBuffer + '\n\n' + block;

    if (testBuffer.length <= chunkSize) {
      currentBuffer = testBuffer;
    } else {
      // Finalize current chunk
      const finalizedChunk = currentBuffer.trim();
      if (finalizedChunk.length > 0) {
        chunks.push(finalizedChunk);
      }

      // Compute overlap text from finalized chunk
      const overlap = extractOverlapText(finalizedChunk, chunkOverlap);

      // Start new buffer with overlap + current block
      if (overlap && (overlap.length + 2 + block.length) <= chunkSize) {
        currentBuffer = overlap + '\n\n' + block;
      } else {
        currentBuffer = block;
      }
    }
  }

  // Final remaining buffer
  if (currentBuffer.trim().length > 0) {
    const lastChunk = currentBuffer.trim();
    // Prevent pushing a duplicate chunk if it's identical to the previous chunk
    if (chunks.length === 0 || chunks[chunks.length - 1] !== lastChunk) {
      chunks.push(lastChunk);
    }
  }

  // 3. Format and enrich chunks with metadata
  return chunks.map((chunkStr, index) => {
    const words = chunkStr.split(/\s+/).filter(Boolean);
    return {
      chunkIndex: index,
      chunkText: chunkStr,
      characterCount: chunkStr.length,
      wordCount: words.length
    };
  });
}

/**
 * Generate fully enriched chunk objects ready for persistence in MongoDB.
 *
 * @param {Object} document - Parent Document record or metadata object.
 * @param {string} extractedText - Extracted text content.
 * @param {Object} [options] - Chunking configuration options.
 * @returns {Array<Object>} Enriched chunk records.
 */
function generateDocumentChunks(document, extractedText, options = {}) {
  if (!document || !document._id || !document.userId) {
    throw new Error('Valid document object with _id and userId is required to generate chunks.');
  }

  const rawChunks = chunkText(extractedText, options);

  const chunkSize = typeof options.chunkSize === 'number' && options.chunkSize >= 50
    ? Math.floor(options.chunkSize)
    : DEFAULT_CHUNK_SIZE;

  const chunkOverlap = typeof options.chunkOverlap === 'number' && options.chunkOverlap >= 0
    ? Math.floor(options.chunkOverlap)
    : DEFAULT_CHUNK_OVERLAP;

  // Page number attribution: reliably available if document has exactly 1 page
  const defaultPageNumber = document.pageCount === 1 ? 1 : null;

  return rawChunks.map(chunk => ({
    documentId: document._id,
    userId: document.userId,
    chunkIndex: chunk.chunkIndex,
    chunkText: chunk.chunkText,
    characterCount: chunk.characterCount,
    wordCount: chunk.wordCount,
    sourceFileName: document.originalFileName || 'document',
    fileType: document.fileType || 'pdf',
    pageNumber: defaultPageNumber,
    config: {
      chunkSize,
      chunkOverlap,
      unit: 'characters'
    },
    createdAt: new Date()
  }));
}

module.exports = {
  DEFAULT_CHUNK_SIZE,
  DEFAULT_CHUNK_OVERLAP,
  splitIntoSentences,
  splitOversizedBlock,
  extractOverlapText,
  chunkText,
  generateDocumentChunks
};

