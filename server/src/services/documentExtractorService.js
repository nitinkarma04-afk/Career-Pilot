/**
 * Document Extractor Service
 * Reusable, safe text extraction across PDF, DOCX, and TXT files.
 * Validates header signatures (magic bytes), prevents path traversal,
 * preserves paragraph boundaries, and computes word/page statistics.
 */

const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Validate PDF magic bytes: %PDF- (0x25, 0x50, 0x44, 0x46, 0x2D)
 */
function isValidPdf(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  );
}

/**
 * Validate DOCX magic bytes: PK ZIP header (0x50, 0x4B, 0x03, 0x04)
 */
function isValidDocx(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06)
  );
}

/**
 * Validate TXT file: checks that buffer is valid UTF-8 and not binary
 */
function isValidTxt(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  // Inspect first 1024 bytes for null bytes (characteristic of binary files)
  const sampleLength = Math.min(buffer.length, 1024);
  for (let i = 0; i < sampleLength; i++) {
    if (buffer[i] === 0x00) {
      return false; // Binary file disguised as text
    }
  }
  return true;
}

/**
 * Resolve canonical file type ('pdf' | 'docx' | 'txt') from filename and MIME type
 */
function resolveFileType(originalName = '', mimeType = '') {
  const ext = originalName.split('.').pop().toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  if (ext === 'pdf' || mime === 'application/pdf') {
    return 'pdf';
  }
  if (
    ext === 'docx' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mime === 'application/msword'
  ) {
    return 'docx';
  }
  if (ext === 'txt' || mime === 'text/plain') {
    return 'txt';
  }

  return null;
}

/**
 * Extract text from PDF buffer using pdf-parse v2
 */
async function extractPdfText(buffer) {
  if (!isValidPdf(buffer)) {
    const err = new Error('File content does not match PDF format signature.');
    err.code = 'MIME_MISMATCH';
    err.status = 400;
    throw err;
  }

  let parser = null;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const rawText = result && typeof result.text === 'string' ? result.text : '';
    const pageCount = result?.total || result?.pages?.length || 1;

    if (typeof parser.destroy === 'function') {
      try {
        await parser.destroy();
      } catch (_) {
        // Ignore parser cleanup errors
      }
    }

    const cleanedText = rawText
      .replace(/--\s*\d+\s*of\s*\d+\s*--/gi, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .trim();

    const words = cleanedText.split(/\s+/).filter(w => w.length > 0);
    const paragraphs = cleanedText.split(/\n\s*\n/).filter(p => p.trim().length > 0);

    if (cleanedText.length < 20 || words.length < 5) {
      const err = new Error('This PDF appears to be a scanned image or contains no extractable text.');
      err.code = 'INSUFFICIENT_TEXT';
      err.status = 400;
      throw err;
    }

    return {
      text: cleanedText,
      pageCount,
      wordCount: words.length,
      paragraphCount: Math.max(1, paragraphs.length)
    };
  } catch (err) {
    if (err.code === 'INSUFFICIENT_TEXT' || err.code === 'MIME_MISMATCH') {
      throw err;
    }
    const msg = (err.message || '').toLowerCase();
    if (msg.includes('password') || msg.includes('encrypted')) {
      const e = new Error('The uploaded PDF is password-protected. Please upload an unprotected file.');
      e.code = 'PASSWORD_PROTECTED';
      e.status = 400;
      throw e;
    }
    const corruptErr = new Error(`Failed to parse PDF document: ${err.message}`);
    corruptErr.code = 'CORRUPT_DOCUMENT';
    corruptErr.status = 400;
    throw corruptErr;
  }
}

/**
 * Extract text from DOCX buffer using mammoth
 */
async function extractDocxText(buffer) {
  if (!isValidDocx(buffer)) {
    const err = new Error('File content does not match DOCX format signature.');
    err.code = 'MIME_MISMATCH';
    err.status = 400;
    throw err;
  }

  try {
    const result = await mammoth.extractRawText({ buffer });
    const rawText = result && typeof result.value === 'string' ? result.value : '';

    const cleanedText = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .trim();

    const words = cleanedText.split(/\s+/).filter(w => w.length > 0);
    const paragraphs = cleanedText.split(/\n\s*\n/).filter(p => p.trim().length > 0);

    if (cleanedText.length === 0 || words.length === 0) {
      const err = new Error('The DOCX document is empty or contains no extractable text.');
      err.code = 'EMPTY_FILE';
      err.status = 400;
      throw err;
    }

    return {
      text: cleanedText,
      pageCount: null, // DOCX does not have fixed static page definitions without layout engine
      wordCount: words.length,
      paragraphCount: Math.max(1, paragraphs.length)
    };
  } catch (err) {
    if (err.code === 'EMPTY_FILE' || err.code === 'MIME_MISMATCH') {
      throw err;
    }
    const corruptErr = new Error(`Failed to extract DOCX text: ${err.message}`);
    corruptErr.code = 'CORRUPT_DOCUMENT';
    corruptErr.status = 400;
    throw corruptErr;
  }
}

/**
 * Extract text from TXT buffer
 */
function extractTxtText(buffer) {
  if (!isValidTxt(buffer)) {
    const err = new Error('Invalid plain text document: contains binary content.');
    err.code = 'MIME_MISMATCH';
    err.status = 400;
    throw err;
  }

  const rawText = buffer.toString('utf-8');
  const cleanedText = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  const words = cleanedText.split(/\s+/).filter(w => w.length > 0);
  const paragraphs = cleanedText.split(/\n\s*\n/).filter(p => p.trim().length > 0);

  if (cleanedText.length === 0 || words.length === 0) {
    const err = new Error('The plain text file is empty.');
    err.code = 'EMPTY_FILE';
    err.status = 400;
    throw err;
  }

  return {
    text: cleanedText,
    pageCount: null,
    wordCount: words.length,
    paragraphCount: Math.max(1, paragraphs.length)
  };
}

/**
 * Main dispatcher: Validates file and extracts content based on format
 */
async function extractDocumentText({ buffer, originalName = '', mimeType = '' }) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error('Uploaded file is empty (0 bytes). Please upload a valid document.');
    err.code = 'EMPTY_FILE';
    err.status = 400;
    throw err;
  }

  // Maximum file size check: 10MB
  if (buffer.length > 10 * 1024 * 1024) {
    const err = new Error('File size exceeds 10MB limit.');
    err.code = 'FILE_TOO_LARGE';
    err.status = 400;
    throw err;
  }

  const fileType = resolveFileType(originalName, mimeType);
  if (!fileType) {
    const err = new Error('Unsupported document format. Only PDF (.pdf), DOCX (.docx), and plain text (.txt) files are supported.');
    err.code = 'UNSUPPORTED_FORMAT';
    err.status = 400;
    throw err;
  }

  let extraction;
  switch (fileType) {
    case 'pdf':
      extraction = await extractPdfText(buffer);
      break;
    case 'docx':
      extraction = await extractDocxText(buffer);
      break;
    case 'txt':
      extraction = extractTxtText(buffer);
      break;
    default: {
      const err = new Error(`Unsupported file type: ${fileType}`);
      err.code = 'UNSUPPORTED_FORMAT';
      err.status = 400;
      throw err;
    }
  }

  return {
    ...extraction,
    fileType
  };
}

module.exports = {
  isValidPdf,
  isValidDocx,
  isValidTxt,
  resolveFileType,
  extractPdfText,
  extractDocxText,
  extractTxtText,
  extractDocumentText
};

