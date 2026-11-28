/**
 * Fixture Generator — Phase 4 Step 8
 * Generates synthetic, realistic, multi-size documents across TXT, DOCX, and PDF
 * formats, as well as distinct text structures for chunking performance benchmarks.
 *
 * Provenance: 100% synthetically generated CS/engineering technical text.
 * Contains ZERO user data, credentials, or proprietary information.
 *
 * Execution Mode: OFFLINE_LOCAL_MICROBENCHMARK
 */

const zlib = require('zlib');

// Core technical sentences used to build realistic synthetic paragraphs
const TECHNICAL_SENTENCES = [
  'Virtual memory provides an abstraction layer that isolates application address spaces from physical RAM configurations.',
  'Paging divides memory into fixed-sized blocks called page frames, managed cooperatively by the MMU and kernel page tables.',
  'The translation lookaside buffer (TLB) caches recent virtual-to-physical translations to reduce page table walking latency.',
  'Multi-level page tables conserve memory by dynamically allocating second-level page tables only for populated virtual address regions.',
  'Operating system schedulers allocate CPU execution time slices according to priority queues, multi-level feedback queues, or CFS trees.',
  'Preemption guarantees that compute-heavy background threads cannot starve latency-sensitive interactive tasks.',
  'Context switching incurs CPU register spilling, stack pointer swapping, and page table base register reloading penalties.',
  'Database write-ahead logging (WAL) enforces atomicity and durability by writing transaction changes to sequential disk logs before modifying data pages.',
  'ACID compliance guarantees that database transactions are executed reliably even in the event of power loss or network partitions.',
  'B-trees and B+ trees maintain sorted key-value pairs across fixed-size disk blocks to minimize seek operations during index range scans.',
  'Two-phase locking (2PL) guarantees conflict serializability of concurrent database transactions, preventing dirty reads and non-repeatable reads.',
  'In distributed systems, the CAP theorem states that a distributed datastore can simultaneously provide at most two out of Consistency, Availability, and Partition tolerance.',
  'The Raft consensus algorithm achieves replicated state machine consistency through leader election, log replication, and commit quorum voting.',
  'Paxos provides consensus over asynchronous networks despite arbitrary node crashes, message delays, and network partitions.',
  'TCP provides reliable, ordered, and error-checked delivery of octets across IP networks via sliding window flow control and congestion avoidance.',
  'TCP congestion control mechanisms such as Reno and CUBIC dynamically adjust the congestion window in response to packet loss signals.',
  'DNS resolution converts human-readable domain names into numerical IP addresses through hierarchical recursive and authoritative nameserver queries.',
  'Garbage collectors employ generational hypothesis strategies, separating short-lived young generation allocations from long-lived tenured objects.',
  'Cache coherence protocols like MESI ensure data consistency across multiple CPU cores sharing symmetric multi-processing bus architectures.',
  'Asynchronous non-blocking I/O multiplexing allows single-threaded event loops to handle thousands of concurrent network socket connections.'
];

/**
 * Generates structured text with targeted character and paragraph characteristics.
 *
 * @param {number} targetBytes - Approximate target byte/character size
 * @param {Object} [options]
 * @param {number} [options.sentencesPerParagraph=4]
 * @returns {string}
 */
function generateSyntheticText(targetBytes, options = {}) {
  const sentencesPerParagraph = options.sentencesPerParagraph || 4;
  const paragraphs = [];
  let currentBytes = 0;
  let sentenceIdx = 0;

  while (currentBytes < targetBytes) {
    const currentSentences = [];
    for (let s = 0; s < sentencesPerParagraph; s++) {
      const sentence = TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length];
      currentSentences.push(sentence);
      sentenceIdx++;
    }
    const para = currentSentences.join(' ');
    paragraphs.push(para);
    currentBytes += para.length + 2; // +2 for '\n\n'
  }

  return paragraphs.join('\n\n');
}

/**
 * Creates a valid UTF-8 plain text Buffer.
 * @param {number} targetBytes
 * @returns {Buffer}
 */
function createSyntheticTxt(targetBytes) {
  const text = generateSyntheticText(targetBytes);
  return Buffer.from(text, 'utf-8');
}

/**
 * Creates a valid multi-page PDF buffer in pure PDF 1.4 syntax.
 * Compatible with pdf-parse v2 and standard PDF viewers.
 *
 * @param {number} targetPageCount - Desired number of pages (e.g. 5, 25, 100)
 * @param {number} [linesPerPage=24] - Text lines per page
 * @returns {Buffer}
 */
function createSyntheticPdf(targetPageCount, linesPerPage = 24) {
  const pageObjs = [];
  const contentObjs = [];
  const kids = [];

  let objId = 3; // 1 = Catalog, 2 = Pages
  let sentenceIdx = 0;

  for (let p = 0; p < targetPageCount; p++) {
    const pageId = objId++;
    const contentId = objId++;
    kids.push(`${pageId} 0 R`);

    const lines = [];
    lines.push(`CareerPilot AI Technical Reference - Section ${p + 1}`);
    for (let l = 1; l < linesPerPage; l++) {
      const sentence = TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length];
      // Format to fit line length limit in PDF stream
      lines.push(sentence.length > 80 ? sentence.slice(0, 80) : sentence);
      sentenceIdx++;
    }

    const contentStream = lines
      .map((line, idx) => `${idx === 0 ? '50 750 Td' : '0 -24 Td'} (${line.replace(/[()\\\\]/g, '')}) Tj`)
      .join('\n');

    const streamBody = `BT\n/F1 11 Tf\n${contentStream}\nET`;
    const streamLen = Buffer.byteLength(streamBody);

    pageObjs.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /MediaBox [0 0 612 792] /Contents ${contentId} 0 R >>\nendobj`
    );

    contentObjs.push(
      `${contentId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamBody}\nendstream\nendobj`
    );
  }

  let pdf = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  pdf += `2 0 obj\n<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${targetPageCount} >>\nendobj\n`;
  pdf += pageObjs.join('\n') + '\n' + contentObjs.join('\n') + '\n';
  pdf += `xref\n0 ${objId}\n`;
  pdf += `trailer\n<< /Size ${objId} /Root 1 0 R >>\nstartxref\n500\n%%EOF`;

  return Buffer.from(pdf, 'utf-8');
}

/**
 * Creates a valid, complete DOCX ZIP buffer containing real XML wordprocessing parts.
 * Compatible with mammoth.extractRawText.
 *
 * @param {number} targetBytes - Target approximate text volume in bytes
 * @returns {Buffer}
 */
function createSyntheticDocx(targetBytes) {
  function makeZipEntry(filename, content) {
    const fnBuf = Buffer.from(filename, 'utf-8');
    const dataBuf = Buffer.from(content, 'utf-8');
    const crc = zlib.crc32 ? zlib.crc32(dataBuf) : 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // local file header signature
    localHeader.writeUInt16LE(20, 4);        // version needed to extract
    localHeader.writeUInt16LE(0, 6);         // general purpose bit flag
    localHeader.writeUInt16LE(0, 8);         // compression method (0 = stored)
    localHeader.writeUInt16LE(0, 10);        // file last mod time
    localHeader.writeUInt16LE(0, 12);        // file last mod date
    localHeader.writeUInt32LE(crc, 14);      // crc-32
    localHeader.writeUInt32LE(dataBuf.length, 18); // compressed size
    localHeader.writeUInt32LE(dataBuf.length, 22); // uncompressed size
    localHeader.writeUInt16LE(fnBuf.length, 26);   // file name length
    localHeader.writeUInt16LE(0, 28);        // extra field length

    return { filename, fnBuf, dataBuf, localHeader, crc };
  }

  // Generate text paragraphs
  const rawText = generateSyntheticText(targetBytes, { sentencesPerParagraph: 4 });
  const rawParagraphs = rawText.split('\n\n');

  const pXml = rawParagraphs
    .map(p => {
      const clean = p.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
      return `<w:p><w:r><w:t>${clean}</w:t></w:r></w:p>`;
    })
    .join('');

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
    cd.writeUInt32LE(0x02014b50, 0); // central directory file header signature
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
    cd.writeUInt32LE(offset, 42); // relative offset of local file header

    cdEntries.push(cd, e.fnBuf);
    offset += e.localHeader.length + e.fnBuf.length + e.dataBuf.length;
  }

  const cdStart = offset;
  let cdLen = 0;
  for (const b of cdEntries) cdLen += b.length;

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // end of central dir signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdLen, 12);
  eocd.writeUInt32LE(cdStart, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...parts, ...cdEntries, eocd]);
}

/**
 * Prepares distinct text structures for chunking performance evaluation.
 *
 * @param {string} structureType - 'short_paragraphs' | 'long_paragraphs' | 'sentence_heavy' | 'large_continuous' | 'mixed_structure'
 * @param {number} targetBytes - Target approximate character volume
 * @returns {string}
 */
function generateStructuredChunkingText(structureType, targetBytes = 50000) {
  let sentenceIdx = 0;

  switch (structureType) {
    case 'short_paragraphs': {
      // 1-2 short sentences per paragraph with clean blank line breaks
      const paragraphs = [];
      let chars = 0;
      while (chars < targetBytes) {
        const p = `${TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length]} ${TECHNICAL_SENTENCES[(sentenceIdx + 1) % TECHNICAL_SENTENCES.length]}`;
        paragraphs.push(p);
        chars += p.length + 2;
        sentenceIdx += 2;
      }
      return paragraphs.join('\n\n');
    }

    case 'long_paragraphs': {
      // 15-20 sentences per paragraph (~2000-3000 chars per paragraph)
      const paragraphs = [];
      let chars = 0;
      while (chars < targetBytes) {
        const sentences = [];
        for (let i = 0; i < 18; i++) {
          sentences.push(TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length]);
          sentenceIdx++;
        }
        const p = sentences.join(' ');
        paragraphs.push(p);
        chars += p.length + 2;
      }
      return paragraphs.join('\n\n');
    }

    case 'sentence_heavy': {
      // Each sentence on its own single newline, testing rapid sentence splitter
      const lines = [];
      let chars = 0;
      while (chars < targetBytes) {
        const s = TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length];
        lines.push(s);
        chars += s.length + 1;
        sentenceIdx++;
      }
      return lines.join('\n');
    }

    case 'large_continuous': {
      // Massive unbroken block with ZERO newlines, forcing word boundary search and fallback cuts
      const words = [];
      let chars = 0;
      while (chars < targetBytes) {
        const s = TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length].replace(/\./g, '');
        words.push(s);
        chars += s.length + 1;
        sentenceIdx++;
      }
      return words.join(' ');
    }

    case 'mixed_structure':
    default: {
      // Alternating short paragraphs, long paragraphs, lists, and headings
      const blocks = [];
      let chars = 0;
      let blockCount = 0;
      while (chars < targetBytes) {
        blockCount++;
        if (blockCount % 3 === 0) {
          // A short heading + 2 sentences
          const h = `### System Architecture Specification Component ${blockCount}`;
          const b = `${TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length]} ${TECHNICAL_SENTENCES[(sentenceIdx + 1) % TECHNICAL_SENTENCES.length]}`;
          const block = `${h}\n${b}`;
          blocks.push(block);
          chars += block.length + 2;
          sentenceIdx += 2;
        } else if (blockCount % 2 === 0) {
          // A long paragraph
          const sentences = [];
          for (let i = 0; i < 10; i++) {
            sentences.push(TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length]);
            sentenceIdx++;
          }
          const block = sentences.join(' ');
          blocks.push(block);
          chars += block.length + 2;
        } else {
          // A bullet list
          const items = [];
          for (let i = 0; i < 4; i++) {
            items.push(`- Feature ${i + 1}: ${TECHNICAL_SENTENCES[sentenceIdx % TECHNICAL_SENTENCES.length]}`);
            sentenceIdx++;
          }
          const block = items.join('\n');
          blocks.push(block);
          chars += block.length + 2;
        }
      }
      return blocks.join('\n\n');
    }
  }
}

module.exports = {
  createSyntheticTxt,
  createSyntheticPdf,
  createSyntheticDocx,
  generateSyntheticText,
  generateStructuredChunkingText,
  TECHNICAL_SENTENCES
};

