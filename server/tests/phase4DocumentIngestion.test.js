process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const zlib = require('zlib');

const {
  isValidPdf,
  isValidDocx,
  isValidTxt,
  resolveFileType,
  extractPdfText,
  extractDocxText,
  extractTxtText,
  extractDocumentText
} = require('../src/services/documentExtractorService');
const Document = require('../src/models/Document');
const documentController = require('../src/controllers/documentController');

// ============================================================================
// Test In-Memory Buffer Generators
// ============================================================================

/**
 * Creates a valid PDF buffer in-memory
 */
function createTestPdf(textLines) {
  const contentStream = textLines
    .map((line, idx) => `${idx === 0 ? '50 750 Td' : '0 -24 Td'} (${line.replace(/[()\\]/g, '')}) Tj`)
    .join('\n');
  const streamBody = `BT\n/F1 12 Tf\n${contentStream}\nET`;
  const streamLen = Buffer.byteLength(streamBody);

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length ${streamLen} >>
stream
${streamBody}
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000261 00000 n 
trailer
<< /Size 5 /Root 1 0 R >>
startxref
450
%%EOF`;
  return Buffer.from(pdf);
}

/**
 * Creates a valid in-memory DOCX ZIP file buffer
 */
function createTestDocx(paragraphs = ['CareerPilot AI Document Test']) {
  function makeZipEntry(filename, content) {
    const fnBuf = Buffer.from(filename, 'utf-8');
    const dataBuf = Buffer.from(content, 'utf-8');
    const crc = zlib.crc32 ? zlib.crc32(dataBuf) : 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4);        // version
    localHeader.writeUInt16LE(0, 6);         // flags
    localHeader.writeUInt16LE(0, 8);         // compression: 0 (store)
    localHeader.writeUInt16LE(0, 10);        // mod time
    localHeader.writeUInt16LE(0, 12);        // mod date
    localHeader.writeUInt32LE(crc, 14);      // crc32
    localHeader.writeUInt32LE(dataBuf.length, 18); // comp size
    localHeader.writeUInt32LE(dataBuf.length, 22); // uncomp size
    localHeader.writeUInt16LE(fnBuf.length, 26);   // fn len
    localHeader.writeUInt16LE(0, 28);        // extra len

    return { filename, fnBuf, dataBuf, localHeader, crc };
  }

  const pXml = paragraphs.map(p => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join('');
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pXml}</w:body></w:document>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

  const entries = [
    makeZipEntry('[Content_Types].xml', contentTypes),
    makeZipEntry('_rels/.rels', rels),
    makeZipEntry('word/document.xml', docXml)
  ];

  const parts = [];
  const cdEntries = [];
  let offset = 0;

  for (const e of entries) {
    parts.push(e.localHeader, e.fnBuf, e.dataBuf);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(0, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(e.crc, 16);
    cd.writeUInt32LE(e.dataBuf.length, 20);
    cd.writeUInt32LE(e.dataBuf.length, 24);
    cd.writeUInt16LE(e.fnBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);

    cdEntries.push(cd, e.fnBuf);
    offset += e.localHeader.length + e.fnBuf.length + e.dataBuf.length;
  }

  const cdStart = offset;
  let cdLen = 0;
  for (const b of cdEntries) cdLen += b.length;

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdLen, 12);
  eocd.writeUInt32LE(cdStart, 16);
  eocd.writeUInt16LE(0, 20);

  parts.push(...cdEntries, eocd);
  return Buffer.concat(parts);
}

// ============================================================================
// Unit Tests: Extractor & Signature Validators
// ============================================================================

test('Phase 4 - Magic Bytes Validation for PDF, DOCX, and TXT', () => {
  const validPdfBuf = Buffer.from('%PDF-1.7 dummy pdf content');
  const validDocxBuf = Buffer.from([0x50, 0x4B, 0x03, 0x04, 0x00, 0x00]);
  const validTxtBuf = Buffer.from('This is a plain text file content.');
  const binaryDisguisedAsTxt = Buffer.from([0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00, 0x57, 0x6f]);

  assert.equal(isValidPdf(validPdfBuf), true);
  assert.equal(isValidPdf(validDocxBuf), false);

  assert.equal(isValidDocx(validDocxBuf), true);
  assert.equal(isValidDocx(validPdfBuf), false);

  assert.equal(isValidTxt(validTxtBuf), true);
  assert.equal(isValidTxt(binaryDisguisedAsTxt), false, 'Binary null byte must be rejected as plain text');

  assert.equal(resolveFileType('notes.pdf', 'application/pdf'), 'pdf');
  assert.equal(resolveFileType('spec.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 'docx');
  assert.equal(resolveFileType('guide.txt', 'text/plain'), 'txt');
  assert.equal(resolveFileType('image.png', 'image/png'), null);
});

test('Phase 4 - PDF Text Extraction & Page Count', async () => {
  const pdfLines = [
    'CareerPilot AI Engineering Architecture Notes',
    'Distributed systems, Node.js microservices, and React design patterns.',
    'Includes database indexing, sharding, and caching strategies.'
  ];
  const pdfBuf = createTestPdf(pdfLines);
  const result = await extractPdfText(pdfBuf);

  assert.ok(result.text.includes('CareerPilot AI Engineering Architecture Notes'));
  assert.equal(result.pageCount, 1);
  assert.ok(result.wordCount >= 10);
  assert.ok(result.paragraphCount >= 1);
});

test('Phase 4 - PDF Rejection on Scanned / Insufficient Text', async () => {
  const tinyPdfBuf = createTestPdf(['Hi']);
  await assert.rejects(
    async () => {
      await extractPdfText(tinyPdfBuf);
    },
    (err) => {
      assert.equal(err.code, 'INSUFFICIENT_TEXT');
      assert.equal(err.status, 400);
      return true;
    }
  );
});

test('Phase 4 - PDF Rejection on Corrupt Format', async () => {
  const corruptPdf = Buffer.from('%PDF-1.4 [corrupted invalid binary stream]');
  await assert.rejects(
    async () => {
      await extractPdfText(corruptPdf);
    },
    (err) => {
      assert.ok(err.code === 'CORRUPT_DOCUMENT' || err.code === 'INSUFFICIENT_TEXT');
      return true;
    }
  );
});

test('Phase 4 - DOCX Text Extraction via Mammoth', async () => {
  const paragraphs = [
    'Software Architecture Document for SDE Role',
    'Topic 1: Event-driven architecture with Kafka and RabbitMQ.',
    'Topic 2: Relational database normalization vs NoSQL schema design.'
  ];
  const docxBuf = createTestDocx(paragraphs);
  const result = await extractDocxText(docxBuf);

  assert.ok(result.text.includes('Software Architecture Document for SDE Role'));
  assert.ok(result.text.includes('Kafka and RabbitMQ'));
  assert.ok(result.wordCount >= 15);
  assert.equal(result.paragraphCount, 3);
});

test('Phase 4 - DOCX Rejection on Corrupt / Mismatched Format', async () => {
  const nonDocxZip = Buffer.from('NOT_A_ZIP_FILE_AT_ALL');
  await assert.rejects(
    async () => {
      await extractDocxText(nonDocxZip);
    },
    (err) => {
      assert.equal(err.code, 'MIME_MISMATCH');
      return true;
    }
  );
});

test('Phase 4 - TXT Text Extraction & Normalization', () => {
  const txtContent = 'Chapter 1: System Design Principles\r\n\r\nHigh availability and fault tolerance.\r\nLoad balancing algorithms.';
  const txtBuf = Buffer.from(txtContent, 'utf-8');
  const result = extractTxtText(txtBuf);

  assert.ok(result.text.includes('System Design Principles'));
  assert.ok(result.text.includes('Load balancing algorithms.'));
  assert.ok(!result.text.includes('\r\n'), 'Carriage returns must be normalized to standard newlines');
  assert.ok(result.wordCount >= 8);
  assert.equal(result.paragraphCount, 2);
});

test('Phase 4 - TXT Rejection on Empty or Binary Content', () => {
  assert.throws(
    () => extractTxtText(Buffer.from('   \n\n   ')),
    (err) => {
      assert.equal(err.code, 'EMPTY_FILE');
      return true;
    }
  );

  const binaryBuf = Buffer.from([0x00, 0x01, 0x02, 0xff]);
  assert.throws(
    () => extractTxtText(binaryBuf),
    (err) => {
      assert.equal(err.code, 'MIME_MISMATCH');
      return true;
    }
  );
});

test('Phase 4 - Unified extractDocumentText Dispatcher & 10MB Limit', async () => {
  // 1. Dispatch PDF
  const pdfRes = await extractDocumentText({
    buffer: createTestPdf(['Unified Dispatcher Test PDF Content']),
    originalName: 'test.pdf',
    mimeType: 'application/pdf'
  });
  assert.equal(pdfRes.fileType, 'pdf');

  // 2. Dispatch DOCX
  const docxRes = await extractDocumentText({
    buffer: createTestDocx(['Unified Dispatcher Test DOCX Content']),
    originalName: 'notes.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
  assert.equal(docxRes.fileType, 'docx');

  // 3. Dispatch TXT
  const txtRes = await extractDocumentText({
    buffer: Buffer.from('Unified Dispatcher Plain Text Document'),
    originalName: 'readme.txt',
    mimeType: 'text/plain'
  });
  assert.equal(txtRes.fileType, 'txt');

  // 4. Reject Unsupported
  await assert.rejects(
    async () => {
      await extractDocumentText({
        buffer: Buffer.from('data'),
        originalName: 'file.exe',
        mimeType: 'application/octet-stream'
      });
    },
    (err) => {
      assert.equal(err.code, 'UNSUPPORTED_FORMAT');
      return true;
    }
  );

  // 5. Reject File Exceeding 10MB limit
  const origIsBuffer = Buffer.isBuffer;
  const fakeLargeBuffer = {
    length: 11 * 1024 * 1024,
    [Symbol.toStringTag]: 'Buffer'
  };
  Buffer.isBuffer = (buf) => true; // Temporary mock check for length
  await assert.rejects(
    async () => {
      await extractDocumentText({
        buffer: fakeLargeBuffer,
        originalName: 'huge.pdf',
        mimeType: 'application/pdf'
      });
    },
    (err) => {
      assert.equal(err.code, 'FILE_TOO_LARGE');
      return true;
    }
  );
  Buffer.isBuffer = origIsBuffer; // restore
});

// ============================================================================
// Controller & User Isolation Tests
// ============================================================================

test('Phase 4 - Document Controller: Ingestion, Retrieval, Isolation, and Deletion', async () => {
  const studentA = new mongoose.Types.ObjectId();
  const studentB = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();

  const mockSavedDoc = {
    _id: docId,
    userId: studentA,
    originalFileName: 'Notes.docx',
    storedFileName: 'doc-1234.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    fileSize: 1024,
    fileType: 'docx',
    fileHash: 'sha256hash123',
    extractedText: 'Extracted DOCX notes on data structures and algorithms.',
    wordCount: 8,
    paragraphCount: 1,
    processingStatus: 'indexed',
    createdAt: new Date()
  };

  const origCreate = Document.create;
  const origFind = Document.find;
  const origFindOne = Document.findOne;
  const origFindOneAndDelete = Document.findOneAndDelete;

  try {
    // 1. Test uploadDocument handler
    Document.create = (docData) => {
      assert.equal(docData.userId.toString(), studentA.toString());
      assert.equal(docData.originalFileName, 'Notes.docx');
      assert.ok(docData.extractedText.includes('Kafka'));
      return Promise.resolve({ ...docData, _id: docId });
    };

    let uploadStatus = 0;
    let uploadJson = null;
    await documentController.uploadDocument(
      {
        user: { userId: studentA },
        file: {
          originalname: 'Notes.docx',
          mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          buffer: createTestDocx(['Distributed system notes on Kafka and Redis.'])
        }
      },
      {
        status: (s) => { uploadStatus = s; return { json: (j) => { uploadJson = j; } }; }
      },
      () => {}
    );

    assert.equal(uploadStatus, 201);
    assert.equal(uploadJson.success, true);
    assert.equal(uploadJson.document.fileType, 'docx');

    // 2. Test getDocuments handler (Student A)
    Document.find = (query) => {
      assert.equal(query.userId.toString(), studentA.toString());
      return {
        select: () => ({
          sort: () => Promise.resolve([mockSavedDoc])
        })
      };
    };

    let listJson = null;
    await documentController.getDocuments(
      { user: { userId: studentA } },
      { json: (j) => { listJson = j; } },
      () => {}
    );
    assert.equal(listJson.success, true);
    assert.equal(listJson.count, 1);
    assert.equal(listJson.documents[0].originalFileName, 'Notes.docx');

    // 3. Test getDocumentById Strict Isolation: Student B cannot view Student A's document
    Document.findOne = (query) => {
      if (query.userId.toString() === studentA.toString() && query._id.toString() === docId.toString()) {
        return Promise.resolve(mockSavedDoc);
      }
      return Promise.resolve(null);
    };

    let crossUserStatus = 0;
    let crossUserJson = null;
    await documentController.getDocumentById(
      { params: { id: docId.toString() }, user: { userId: studentB } },
      {
        status: (s) => { crossUserStatus = s; return { json: (j) => { crossUserJson = j; } }; }
      },
      () => {}
    );
    assert.equal(crossUserStatus, 404);
    assert.ok(crossUserJson.message.includes('not found or access denied'));

    // 4. Test deleteDocument Strict Isolation: Student B cannot delete Student A's document
    Document.findOneAndDelete = (query) => {
      if (query.userId.toString() === studentA.toString() && query._id.toString() === docId.toString()) {
        return Promise.resolve(mockSavedDoc);
      }
      return Promise.resolve(null);
    };

    let crossDelStatus = 0;
    let crossDelJson = null;
    await documentController.deleteDocument(
      { params: { id: docId.toString() }, user: { userId: studentB } },
      {
        status: (s) => { crossDelStatus = s; return { json: (j) => { crossDelJson = j; } }; }
      },
      () => {}
    );
    assert.equal(crossDelStatus, 404);

    // 5. Authorized Deletion: Student A deletes own document
    let ownDelStatus = 0;
    let ownDelJson = null;
    await documentController.deleteDocument(
      { params: { id: docId.toString() }, user: { userId: studentA } },
      {
        status: (s) => ({ json: (j) => {} }),
        json: (j) => { ownDelJson = j; }
      },
      () => {}
    );
    assert.equal(ownDelJson.success, true);
    assert.equal(ownDelJson.deletedId, docId.toString());

  } finally {
    Document.create = origCreate;
    Document.find = origFind;
    Document.findOne = origFindOne;
    Document.findOneAndDelete = origFindOneAndDelete;
  }
});
