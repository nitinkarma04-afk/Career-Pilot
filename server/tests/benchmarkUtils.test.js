/**
 * Benchmark Utilities & Fixture Tests — Phase 4 Step 8 (Milestone 8.5.2)
 * Validates statistical functions, percentiles, sample handling, resource snapshots,
 * and fixture generators for the performance micro-benchmark harness.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  calculatePercentile,
  calculateStats,
  getMemorySnapshot,
  calculateMemoryDelta,
  getCpuSnapshot,
  calculateCpuDelta,
  getEnvironmentInfo
} = require('../evaluation/phase4/performance/benchmarkUtils');

const {
  createSyntheticTxt,
  createSyntheticDocx,
  createSyntheticPdf,
  generateStructuredChunkingText
} = require('../evaluation/phase4/performance/fixtureGenerator');

const { verifyChunkQuality } = require('../evaluation/phase4/performance/chunkingBenchmark');
const { extractDocumentText } = require('../src/services/documentExtractorService');
const { chunkText } = require('../src/services/textChunkingService');

test('1. calculatePercentile: accurately computes percentiles with linear interpolation', () => {
  const sorted = [10, 20, 30, 40, 50];

  assert.equal(calculatePercentile(sorted, 0), 10);
  assert.equal(calculatePercentile(sorted, 50), 30);
  assert.equal(calculatePercentile(sorted, 100), 50);
  assert.equal(calculatePercentile(sorted, 25), 20);
  assert.equal(calculatePercentile(sorted, 75), 40);
});

test('2. calculatePercentile: safely handles empty and edge arrays', () => {
  assert.equal(calculatePercentile([], 50), 0);
  assert.equal(calculatePercentile(null, 50), 0);
  assert.equal(calculatePercentile([42], 50), 42);
  assert.equal(calculatePercentile([42], 0), 42);
  assert.equal(calculatePercentile([42], 100), 42);
});

test('3. calculateStats: accurately computes mean, median, min, max, stdDev on known samples', () => {
  const samples = [10, 20, 30, 40, 50];
  const stats = calculateStats(samples, { coldStartMs: 95.5, warmupCount: 2 });

  assert.equal(stats.sampleCount, 5);
  assert.equal(stats.minMs, 10);
  assert.equal(stats.maxMs, 50);
  assert.equal(stats.meanMs, 30);
  assert.equal(stats.medianMs, 30);
  assert.equal(stats.p50Ms, 30);
  assert.equal(stats.p95Ms, 48);
  assert.equal(stats.coldStartMs, 95.5);
  assert.equal(stats.warmupCount, 2);
  assert.equal(stats.isP99Reliable, false); // N=5 < 100
  assert.ok(stats.stdDevMs > 14 && stats.stdDevMs < 15); // sqrt(200) ≈ 14.1421
});

test('4. calculateStats: safely handles empty samples array without crashing', () => {
  const stats = calculateStats([], { coldStartMs: 50 });
  assert.equal(stats.sampleCount, 0);
  assert.equal(stats.meanMs, 0);
  assert.equal(stats.medianMs, 0);
  assert.equal(stats.minMs, 0);
  assert.equal(stats.maxMs, 0);
  assert.equal(stats.coldStartMs, 50);
  assert.equal(stats.isP99Reliable, false);
});

test('5. calculateStats: filters out invalid values (NaN, negative, non-numeric)', () => {
  const dirtySamples = [10, -5, NaN, 20, 'invalid', null, undefined, 30];
  const stats = calculateStats(dirtySamples);

  assert.equal(stats.sampleCount, 3); // Only 10, 20, 30
  assert.equal(stats.minMs, 10);
  assert.equal(stats.maxMs, 30);
  assert.equal(stats.meanMs, 20);
});

test('6. calculateStats: distinguishes p99 reliability threshold between N < 100 and N >= 100', () => {
  const small = new Array(30).fill(15);
  const smallStats = calculateStats(small);
  assert.equal(smallStats.isP99Reliable, false);
  assert.match(smallStats.note, /limited statistical reliability/i);

  const large = new Array(100).fill(15);
  const largeStats = calculateStats(large);
  assert.equal(largeStats.isP99Reliable, true);
  assert.match(largeStats.note, /statistically acceptable/i);
});

test('7. getMemorySnapshot & calculateMemoryDelta: returns numeric V8 metrics and deltas', () => {
  const m1 = getMemorySnapshot();
  assert.ok(typeof m1.rss === 'number' && m1.rss > 0);
  assert.ok(typeof m1.heapUsed === 'number' && m1.heapUsed > 0);

  const m2 = {
    rss: m1.rss + 1024 * 1024,
    heapUsed: m1.heapUsed + 512 * 1024,
    external: m1.external
  };
  const delta = calculateMemoryDelta(m1, m2);
  assert.equal(delta.rssDeltaMb, 1.0);
  assert.equal(delta.heapUsedDeltaMb, 0.5);
});

test('8. getCpuSnapshot & calculateCpuDelta: returns user, system, and percentage metrics', () => {
  const cpuStart = getCpuSnapshot();
  assert.ok(typeof cpuStart.user === 'number');
  assert.ok(typeof cpuStart.system === 'number');

  const delta = calculateCpuDelta(cpuStart, 100);
  assert.ok(typeof delta.userMs === 'number');
  assert.ok(typeof delta.systemMs === 'number');
  assert.ok(typeof delta.cpuPercent === 'number');
  assert.ok(delta.cpuPercent >= 0 && delta.cpuPercent <= 100);
});

test('9. getEnvironmentInfo: returns valid environment metadata', () => {
  const env = getEnvironmentInfo();
  assert.equal(env.benchmarkExecutionMode, 'OFFLINE_LOCAL_MICROBENCHMARK');
  assert.ok(typeof env.nodeVersion === 'string');
  assert.ok(typeof env.platform === 'string');
  assert.ok(typeof env.cpuModel === 'string');
  assert.ok(env.totalSystemMemoryMb > 0);
});

test('10. fixtureGenerator: generates valid plain text buffers extractable by documentExtractorService', async () => {
  const txtBuf = createSyntheticTxt(5000);
  assert.ok(Buffer.isBuffer(txtBuf));
  assert.ok(txtBuf.length >= 4500);

  const extracted = await extractDocumentText({
    buffer: txtBuf,
    originalName: 'benchmark.txt',
    mimeType: 'text/plain'
  });
  assert.equal(extracted.fileType, 'txt');
  assert.ok(extracted.text.length > 4000);
  assert.ok(extracted.wordCount > 500);
});

test('11. fixtureGenerator: generates valid DOCX ZIP buffers extractable by mammoth', async () => {
  const docxBuf = createSyntheticDocx(5000);
  assert.ok(Buffer.isBuffer(docxBuf));
  assert.equal(docxBuf[0], 0x50); // PK signature
  assert.equal(docxBuf[1], 0x4b);

  const extracted = await extractDocumentText({
    buffer: docxBuf,
    originalName: 'benchmark.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
  assert.equal(extracted.fileType, 'docx');
  assert.ok(extracted.text.length > 4000);
  assert.ok(extracted.wordCount > 500);
});

test('12. fixtureGenerator: generates valid multi-page PDF buffers extractable by pdf-parse v2', async () => {
  const pdfBuf = createSyntheticPdf(3);
  assert.ok(Buffer.isBuffer(pdfBuf));
  assert.equal(pdfBuf.slice(0, 5).toString('utf-8'), '%PDF-');

  const extracted = await extractDocumentText({
    buffer: pdfBuf,
    originalName: 'benchmark.pdf',
    mimeType: 'application/pdf'
  });
  assert.equal(extracted.fileType, 'pdf');
  assert.equal(extracted.pageCount, 3);
  assert.ok(extracted.wordCount > 300);
});

test('13. verifyChunkQuality: validates chunk array properties and flags empty chunks', () => {
  const text = generateStructuredChunkingText('short_paragraphs', 5000);
  const chunks = chunkText(text, { chunkSize: 1000, chunkOverlap: 150 });
  const quality = verifyChunkQuality(chunks, { chunkSize: 1000, chunkOverlap: 150 });

  assert.equal(quality.valid, true);
  assert.ok(quality.chunkCount > 0);
  assert.equal(quality.emptyCount, 0);
  assert.equal(quality.isOverlapConfigPreserved, true);
});

