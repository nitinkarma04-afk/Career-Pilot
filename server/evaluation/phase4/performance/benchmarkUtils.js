/**
 * Performance Benchmark Utilities — Phase 4 Step 8
 * Reusable statistical calculation, monotonic high-resolution timing,
 * and memory/CPU profiling utilities for CareerPilot AI micro-benchmarks.
 *
 * Execution Mode: OFFLINE_LOCAL_MICROBENCHMARK
 */

const { performance } = require('perf_hooks');
const os = require('os');

/**
 * Calculates a specific percentile (0-100) from a pre-sorted numeric array.
 * Uses linear interpolation between adjacent ranks.
 *
 * @param {number[]} sortedValues - Numerically sorted array of numbers
 * @param {number} p - Percentile between 0 and 100
 * @returns {number}
 */
function calculatePercentile(sortedValues, p) {
  if (!Array.isArray(sortedValues) || sortedValues.length === 0) {
    return 0;
  }
  if (p <= 0) return sortedValues[0];
  if (p >= 100) return sortedValues[sortedValues.length - 1];

  const index = (p / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  if (lower === upper) {
    return sortedValues[lower];
  }

  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

/**
 * Computes descriptive statistics for a collection of timing observations.
 *
 * @param {number[]} samples - Measured durations in milliseconds (high-resolution)
 * @param {Object} [meta] - Optional run metadata (e.g., coldStartMs, warmupCount)
 * @returns {Object} Comprehensive statistical summary
 */
function calculateStats(samples, meta = {}) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return {
      sampleCount: 0,
      minMs: 0,
      maxMs: 0,
      meanMs: 0,
      medianMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      isP99Reliable: false,
      stdDevMs: 0,
      coldStartMs: meta.coldStartMs !== undefined ? meta.coldStartMs : null,
      warmupCount: meta.warmupCount || 0,
      note: 'No valid samples provided'
    };
  }

  // Filter out any invalid numbers
  const validSamples = samples.filter(v => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  if (validSamples.length === 0) {
    return {
      sampleCount: 0,
      minMs: 0,
      maxMs: 0,
      meanMs: 0,
      medianMs: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      isP99Reliable: false,
      stdDevMs: 0,
      coldStartMs: meta.coldStartMs !== undefined ? meta.coldStartMs : null,
      warmupCount: meta.warmupCount || 0,
      note: 'No non-negative finite numeric samples'
    };
  }

  const sorted = [...validSamples].sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / count;

  // Compute variance & standard deviation
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
  const stdDev = Math.sqrt(variance);

  const min = sorted[0];
  const max = sorted[count - 1];
  const p50 = calculatePercentile(sorted, 50);
  const p95 = calculatePercentile(sorted, 95);
  const p99 = calculatePercentile(sorted, 99);

  // When sample size < 100, p99 is mathematically dominated by max or high variance
  const isP99Reliable = count >= 100;

  return {
    sampleCount: count,
    minMs: Number(min.toFixed(4)),
    maxMs: Number(max.toFixed(4)),
    meanMs: Number(mean.toFixed(4)),
    medianMs: Number(p50.toFixed(4)),
    p50Ms: Number(p50.toFixed(4)),
    p95Ms: Number(p95.toFixed(4)),
    p99Ms: Number(p99.toFixed(4)),
    isP99Reliable,
    stdDevMs: Number(stdDev.toFixed(4)),
    coldStartMs: meta.coldStartMs !== undefined ? Number(Number(meta.coldStartMs).toFixed(4)) : null,
    warmupCount: meta.warmupCount || 0,
    note: isP99Reliable
      ? 'p99 is statistically acceptable (sample size >= 100)'
      : `p99 has limited statistical reliability due to small sample size (N=${count} < 100)`
  };
}

/**
 * Captures current V8 process memory usage.
 * @returns {Object}
 */
function getMemorySnapshot() {
  const mem = process.memoryUsage();
  return {
    rss: mem.rss,
    heapTotal: mem.heapTotal,
    heapUsed: mem.heapUsed,
    external: mem.external,
    arrayBuffers: mem.arrayBuffers || 0
  };
}

/**
 * Calculates the delta between two memory snapshots.
 * @param {Object} startMem
 * @param {Object} endMem
 * @returns {Object}
 */
function calculateMemoryDelta(startMem, endMem) {
  if (!startMem || !endMem) return { rssDeltaBytes: 0, heapUsedDeltaBytes: 0 };
  return {
    rssDeltaBytes: endMem.rss - startMem.rss,
    heapUsedDeltaBytes: endMem.heapUsed - startMem.heapUsed,
    externalDeltaBytes: endMem.external - startMem.external,
    heapUsedDeltaMb: Number(((endMem.heapUsed - startMem.heapUsed) / (1024 * 1024)).toFixed(3)),
    rssDeltaMb: Number(((endMem.rss - startMem.rss) / (1024 * 1024)).toFixed(3))
  };
}

/**
 * Captures current process CPU usage.
 * @returns {Object}
 */
function getCpuSnapshot() {
  return process.cpuUsage();
}

/**
 * Calculates CPU utilization delta between two snapshots given elapsed wall time.
 * @param {Object} startCpu
 * @param {number} elapsedWallMs
 * @returns {Object}
 */
function calculateCpuDelta(startCpu, elapsedWallMs) {
  if (!startCpu) return { userMs: 0, systemMs: 0, totalCpuMs: 0, cpuPercent: 0 };
  const cpuDiff = process.cpuUsage(startCpu);
  const userMs = cpuDiff.user / 1000;
  const systemMs = cpuDiff.system / 1000;
  const totalCpuMs = userMs + systemMs;

  const numCores = os.cpus()?.length || 1;
  const totalAvailableCpuMs = elapsedWallMs * numCores;
  const cpuPercent = totalAvailableCpuMs > 0
    ? Math.min(100, Number(((totalCpuMs / totalAvailableCpuMs) * 100).toFixed(2)))
    : 0;

  return {
    userMs: Number(userMs.toFixed(2)),
    systemMs: Number(systemMs.toFixed(2)),
    totalCpuMs: Number(totalCpuMs.toFixed(2)),
    cpuPercent
  };
}

/**
 * Captures system environment details for benchmark reproducibility.
 * @returns {Object}
 */
function getEnvironmentInfo() {
  const cpus = os.cpus() || [];
  return {
    benchmarkExecutionMode: 'OFFLINE_LOCAL_MICROBENCHMARK',
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    v8Version: process.versions.v8,
    platform: os.platform(),
    osType: os.type(),
    osRelease: os.release(),
    architecture: os.arch(),
    cpuModel: cpus[0]?.model || 'Unknown CPU',
    cpuCores: cpus.length,
    cpuSpeedMhz: cpus[0]?.speed || 0,
    totalSystemMemoryMb: Math.round(os.totalmem() / (1024 * 1024)),
    freeSystemMemoryMb: Math.round(os.freemem() / (1024 * 1024))
  };
}

module.exports = {
  performance,
  calculatePercentile,
  calculateStats,
  getMemorySnapshot,
  calculateMemoryDelta,
  getCpuSnapshot,
  calculateCpuDelta,
  getEnvironmentInfo
};

