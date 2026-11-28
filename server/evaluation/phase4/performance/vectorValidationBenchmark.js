/**
 * Vector Integrity & Validation Benchmark — Phase 4 Step 8 (Milestone 8.5.3)
 * Evaluates the performance, throughput, and correctness of CareerPilot AI's
 * vector validation rules across valid vectors, dimension mismatches, non-finite values,
 * mock embedding rejections, and metadata integrity checks.
 *
 * Execution Mode: OFFLINE_LOCAL_MICROBENCHMARK
 */

const {
  performance,
  calculateStats,
  getMemorySnapshot,
  calculateMemoryDelta,
  getCpuSnapshot,
  calculateCpuDelta,
  getEnvironmentInfo
} = require('./benchmarkUtils');

const { generateMockEmbedding } = require('../../../src/ai/llmClient');
const { validateEmbeddingVector } = require('../../../src/services/embeddingService');
const { validateVectorForIndexing } = require('../../../src/services/qdrantService');

const EXPECTED_DIMENSIONS = 768;

/**
 * Creates an array of N valid 768-dimensional normalized vectors.
 * @param {number} n
 * @returns {number[][]}
 */
function createValidVectors(n) {
  const vectors = [];
  for (let i = 0; i < n; i++) {
    vectors.push(generateMockEmbedding(`Sample text vector validation ${i}`, EXPECTED_DIMENSIONS));
  }
  return vectors;
}

/**
 * Defines validation benchmark test suites.
 */
const VALIDATION_SCENARIOS = [
  {
    id: 'VEC-VAL-01',
    name: 'Valid 768-dim Vectors (Throughput Test)',
    description: 'Measures validation throughput across 1,000 valid 768-dimensional dense vectors',
    expectedPass: true,
    iterations: 100,
    generateInputs: () => ({
      vectors: createValidVectors(1000),
      chunk: {
        isMockEmbedding: false,
        embeddingStatus: 'embedded',
        embeddingModel: 'gemini-embedding-2',
        embeddingVersion: 'asymmetric-qa-v1'
      }
    })
  },
  {
    id: 'VEC-VAL-02',
    name: 'Dimension Mismatch Rejection',
    description: 'Verifies strict rejection of vectors with 512, 767, and 1024 dimensions',
    expectedPass: false,
    expectedErrorSubstring: 'dimensions',
    iterations: 100,
    generateInputs: () => ({
      vectors: [
        generateMockEmbedding('512-dim vector', 512),
        generateMockEmbedding('767-dim vector', 767),
        generateMockEmbedding('1024-dim vector', 1024)
      ],
      chunk: {
        isMockEmbedding: false,
        embeddingStatus: 'embedded',
        embeddingModel: 'gemini-embedding-2',
        embeddingVersion: 'asymmetric-qa-v1'
      }
    })
  },
  {
    id: 'VEC-VAL-03',
    name: 'Non-Finite Values Rejection (NaN & Infinity)',
    description: 'Verifies detection of NaN, +Infinity, and -Infinity values in vector arrays',
    expectedPass: false,
    expectedErrorSubstring: 'non-finite',
    iterations: 100,
    generateInputs: () => {
      const vNaN = generateMockEmbedding('NaN vector', EXPECTED_DIMENSIONS);
      vNaN[42] = NaN;
      const vInf = generateMockEmbedding('Inf vector', EXPECTED_DIMENSIONS);
      vInf[100] = Infinity;
      const vNegInf = generateMockEmbedding('-Inf vector', EXPECTED_DIMENSIONS);
      vNegInf[200] = -Infinity;
      return {
        vectors: [vNaN, vInf, vNegInf],
        chunk: {
          isMockEmbedding: false,
          embeddingStatus: 'embedded',
          embeddingModel: 'gemini-embedding-2',
          embeddingVersion: 'asymmetric-qa-v1'
        }
      };
    }
  },
  {
    id: 'VEC-VAL-04',
    name: 'Malformed & Non-Array Types Rejection',
    description: 'Verifies rejection of null, undefined, strings, objects, and empty vectors',
    expectedPass: false,
    expectedErrorSubstring: 'array',
    iterations: 100,
    generateInputs: () => ({
      vectors: [null, undefined, 'not-a-vector', { values: [] }, []],
      chunk: {
        isMockEmbedding: false,
        embeddingStatus: 'embedded',
        embeddingModel: 'gemini-embedding-2',
        embeddingVersion: 'asymmetric-qa-v1'
      }
    })
  },
  {
    id: 'VEC-VAL-05',
    name: 'Mock Embedding Qdrant Rejection',
    description: 'Verifies strict rejection of mock embeddings from production Qdrant indexing',
    expectedPass: false,
    expectedErrorSubstring: 'Mock embeddings cannot be indexed',
    iterations: 100,
    generateInputs: () => ({
      vectors: [generateMockEmbedding('Mock vector', EXPECTED_DIMENSIONS)],
      chunk: {
        isMockEmbedding: true, // Marked as mock
        embeddingStatus: 'embedded',
        embeddingModel: 'gemini-embedding-2',
        embeddingVersion: 'asymmetric-qa-v1'
      }
    })
  },
  {
    id: 'VEC-VAL-06',
    name: 'Metadata Inconsistency Rejection',
    description: 'Verifies rejection when model or version tags do not match production specifications',
    expectedPass: false,
    expectedErrorSubstring: 'invalid',
    iterations: 100,
    generateInputs: () => ({
      vectors: [generateMockEmbedding('Wrong model vector', EXPECTED_DIMENSIONS)],
      chunk: {
        isMockEmbedding: false,
        embeddingStatus: 'embedded',
        embeddingModel: 'text-embedding-ada-002', // Invalid model
        embeddingVersion: 'asymmetric-qa-v1'
      }
    })
  }
];

/**
 * Executes the complete vector validation micro-benchmark suite.
 *
 * @param {Object} [options]
 * @param {boolean} [options.verbose=false]
 * @returns {Promise<Object>} Full benchmark result report
 */
async function runVectorValidationBenchmark(options = {}) {
  const verbose = options.verbose !== false;
  const env = getEnvironmentInfo();
  const startTime = performance.now();

  if (verbose) {
    console.log(`\n======================================================================`);
    console.log(`CareerPilot AI — Vector Integrity & Validation Benchmark`);
    console.log(`Execution Mode: ${env.benchmarkExecutionMode}`);
    console.log(`Expected Dimensions: ${EXPECTED_DIMENSIONS} | Model: gemini-embedding-2`);
    console.log(`Node: ${env.nodeVersion} | Platform: ${env.platform} (${env.architecture}) | CPU: ${env.cpuModel}`);
    console.log(`======================================================================\n`);
  }

  const results = [];

  for (const scenario of VALIDATION_SCENARIOS) {
    if (verbose) {
      process.stdout.write(`Benchmarking ${scenario.id}: ${scenario.name}... `);
    }

    const { vectors, chunk } = scenario.generateInputs();
    const vectorCount = vectors.length;

    // Verify expected correctness outcome
    let correctnessVerified = true;
    for (const vec of vectors) {
      // Test basic embedding service validation
      const basicVal = validateEmbeddingVector(vec, EXPECTED_DIMENSIONS);
      // Test comprehensive Qdrant indexing validation
      const qdrantVal = validateVectorForIndexing(vec, chunk);

      if (scenario.expectedPass) {
        if (!basicVal.valid || !qdrantVal.valid) {
          correctnessVerified = false;
        }
      } else {
        // Expected to fail in at least one validator
        if (basicVal.valid && qdrantVal.valid) {
          correctnessVerified = false;
        }
      }
    }

    // 1. Measure Cold Start
    const coldStartT0 = performance.now();
    for (const vec of vectors) {
      validateEmbeddingVector(vec, EXPECTED_DIMENSIONS);
      validateVectorForIndexing(vec, chunk);
    }
    const coldStartMs = performance.now() - coldStartT0;

    // 2. Perform 2 Warm-up Iterations
    for (let w = 0; w < 2; w++) {
      for (const vec of vectors) {
        validateEmbeddingVector(vec, EXPECTED_DIMENSIONS);
        validateVectorForIndexing(vec, chunk);
      }
    }

    // 3. Memory & CPU Snapshot Before
    const memBefore = getMemorySnapshot();
    const cpuBefore = getCpuSnapshot();
    const suiteT0 = performance.now();

    // 4. Execute Measured Iterations
    const samples = [];
    for (let i = 0; i < scenario.iterations; i++) {
      const t0 = performance.now();
      for (const vec of vectors) {
        validateEmbeddingVector(vec, EXPECTED_DIMENSIONS);
        validateVectorForIndexing(vec, chunk);
      }
      const t1 = performance.now();
      samples.push(t1 - t0);
    }

    const suiteElapsedMs = performance.now() - suiteT0;
    const memAfter = getMemorySnapshot();
    const cpuDelta = calculateCpuDelta(cpuBefore, suiteElapsedMs);
    const memDelta = calculateMemoryDelta(memBefore, memAfter);

    const stats = calculateStats(samples, { coldStartMs, warmupCount: 2 });
    const totalChecks = vectorCount * scenario.iterations;
    const throughputChecksPerSec = suiteElapsedMs > 0
      ? Math.round(totalChecks / (suiteElapsedMs / 1000))
      : 0;

    const scenarioResult = {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      description: scenario.description,
      testedVectorCount: vectorCount,
      iterations: scenario.iterations,
      totalChecks,
      expectedOutcome: scenario.expectedPass ? 'VALID' : 'REJECTED',
      correctnessVerified,
      stats,
      throughputChecksPerSec,
      totalExecutionDurationMs: Number(suiteElapsedMs.toFixed(2)),
      resourceUsage: {
        cpuPercent: cpuDelta.cpuPercent,
        totalCpuMs: cpuDelta.totalCpuMs,
        heapUsedDeltaMb: memDelta.heapUsedDeltaMb,
        rssDeltaMb: memDelta.rssDeltaMb
      }
    };

    results.push(scenarioResult);

    if (verbose) {
      console.log(`DONE in ${suiteElapsedMs.toFixed(1)}ms | Mean: ${stats.meanMs}ms | Throughput: ${throughputChecksPerSec.toLocaleString()} checks/sec | Verified: ${correctnessVerified ? 'PASS' : 'FAIL'}`);
    }
  }

  const totalSuiteDurationMs = Number((performance.now() - startTime).toFixed(2));

  return {
    benchmarkTitle: 'CareerPilot AI Vector Integrity & Validation Benchmark',
    executionMode: 'OFFLINE_LOCAL_MICROBENCHMARK',
    generatedAt: new Date().toISOString(),
    environment: env,
    expectedDimensions: EXPECTED_DIMENSIONS,
    totalScenarios: results.length,
    totalSuiteDurationMs,
    scenarios: results
  };
}

// CLI Execution support
if (require.main === module) {
  runVectorValidationBenchmark().then(report => {
    console.log('\nVector validation benchmark completed successfully.');
  }).catch(err => {
    console.error('Vector validation benchmark failed:', err);
    process.exit(1);
  });
}

module.exports = {
  runVectorValidationBenchmark,
  createValidVectors,
  VALIDATION_SCENARIOS
};

