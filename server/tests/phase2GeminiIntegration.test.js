const test = require('node:test');
const assert = require('node:assert/strict');

const {
  generateText,
  generateJSON,
  isMockMode,
  extractJSONString,
  classifyGeminiError,
  generateMockResponse,
  GeminiError,
  GeminiAuthError,
  GeminiQuotaError,
  GeminiModelError,
  GeminiTimeoutError,
  GeminiNetworkError,
  GeminiParseError,
  GeminiServiceError
} = require('../src/ai/llmClient');
const { errorHandler } = require('../src/middleware/errorHandler');

// ----------------------------------------------------------------------------
// Helper: Mock Express Response
// ----------------------------------------------------------------------------
const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
  return res;
};

// ----------------------------------------------------------------------------
// 1. Mock Mode Detector & Control
// ----------------------------------------------------------------------------

test('Gemini Client - isMockMode detects environment and option overrides', () => {
  // Explicit option override
  assert.equal(isMockMode({ mock: true }), true);
  assert.equal(isMockMode({ mock: false }), false);

  // Dynamic process.env check
  const prevEnv = process.env.MOCK_AI;
  try {
    process.env.MOCK_AI = 'true';
    assert.equal(isMockMode(), true);

    process.env.MOCK_AI = 'false';
    // If API key is present in env, should be false
    if (process.env.LLM_API_KEY && process.env.LLM_API_KEY !== 'mock_key') {
      assert.equal(isMockMode(), false);
    }
  } finally {
    process.env.MOCK_AI = prevEnv;
  }
});

// ----------------------------------------------------------------------------
// 2. Mock Response Generation for All Domain Agents
// ----------------------------------------------------------------------------

test('Gemini Client - Mock mode produces valid JSON and text across all agent tasks', async () => {
  // 1. Resume Analysis
  const resumeMock = await generateJSON('Analyze candidate', {
    mock: true,
    task: 'resume_analysis',
    resumeText: 'Experienced Node.js and React developer with 3 years building microservices.'
  });
  assert.equal(typeof resumeMock, 'object');
  assert.ok(typeof resumeMock.atsScore === 'number');
  assert.ok(Array.isArray(resumeMock.strengths));
  assert.ok(Array.isArray(resumeMock.weaknesses));

  // 2. Interview Question Generation
  const interviewQuestionsMock = await generateJSON('Generate 3 questions for React developer', {
    mock: true,
    task: 'interview_generation'
  });
  assert.equal(typeof interviewQuestionsMock, 'object');
  assert.ok(Array.isArray(interviewQuestionsMock.questions));
  assert.ok(interviewQuestionsMock.questions.length >= 2);
  assert.ok(interviewQuestionsMock.questions[0].question);

  // 3. Interview Evaluation
  const interviewEvalMock = await generateJSON('Grade answers', {
    mock: true,
    task: 'interview_evaluation'
  });
  assert.equal(typeof interviewEvalMock, 'object');
  assert.ok(typeof interviewEvalMock.overallScore === 'number');
  assert.ok(Array.isArray(interviewEvalMock.strengths));

  // 4. Mentor Chat (Plain text)
  const mentorText = await generateText('How can I prepare for SDE 1?', {
    mock: true,
    task: 'mentor_chat'
  });
  assert.equal(typeof mentorText, 'string');
  assert.ok(mentorText.length > 50);
  assert.ok(mentorText.includes('CareerPilot AI mentor'));
});

// ----------------------------------------------------------------------------
// 3. Robust JSON Extraction & Markdown Fence Stripping
// ----------------------------------------------------------------------------

test('Gemini Client - extractJSONString strips markdown code fences and cleans output', () => {
  // Plain JSON string
  const plain = '{"atsScore": 85, "status": "ok"}';
  assert.equal(extractJSONString(plain), plain);

  // Wrapped in ```json ... ```
  const fenced = '```json\n{"atsScore": 85, "status": "ok"}\n```';
  assert.equal(extractJSONString(fenced), '{"atsScore": 85, "status": "ok"}');

  // Wrapped in bare ``` ... ```
  const bareFenced = '```\n[1, 2, 3]\n```';
  assert.equal(extractJSONString(bareFenced), '[1, 2, 3]');

  // Preceded and followed by conversational model filler
  const conversational = 'Here is the requested analysis:\n\n```json\n{"atsScore": 90}\n```\nHope this helps!';
  assert.equal(extractJSONString(conversational), '{"atsScore": 90}');

  // Non-string / empty safeguard
  assert.equal(extractJSONString(''), '');
  assert.equal(extractJSONString(null), '');
  assert.equal(extractJSONString(undefined), '');
});

// ----------------------------------------------------------------------------
// 4. Structured JSON Field Validation
// ----------------------------------------------------------------------------

test('Gemini Client - generateJSON validates required fields', async () => {
  // Mock returns atsScore, strengths, weaknesses
  const valid = await generateJSON('Test schema validation', {
    mock: true,
    task: 'resume_analysis',
    requiredFields: ['atsScore', 'strengths']
  });
  assert.ok(valid.atsScore !== undefined);
  assert.ok(valid.strengths !== undefined);

  // If a required field is missing in mock or real output, it should throw GeminiParseError
  // We can test this by requesting a non-existent field
  let threwExpected = false;
  try {
    await generateJSON('Test missing field', {
      mock: true,
      task: 'resume_analysis',
      requiredFields: ['nonExistentFieldXYZ']
    });
  } catch (err) {
    threwExpected = true;
    assert.ok(err instanceof GeminiParseError);
    assert.ok(err.message.includes('missing required fields: nonExistentFieldXYZ'));
  }
  assert.equal(threwExpected, true);
});

// ----------------------------------------------------------------------------
// 5. Error Categorization & Secrets Masking
// ----------------------------------------------------------------------------

test('Gemini Client - classifyGeminiError correctly maps HTTP codes and sanitizes API keys', () => {
  const fakeKey = 'test-dummy-api-key';

  // 1. 401 Unauthorized / Invalid API Key
  const authErr = classifyGeminiError({ status: 401, message: `API key ${fakeKey} is invalid` });
  assert.ok(authErr instanceof GeminiAuthError);
  assert.equal(authErr.status, 401);
  assert.equal(authErr.category, 'AUTH_ERROR');
  assert.equal(authErr.message.includes(fakeKey), false, 'API key must not appear in error message');

  // 2. 429 Quota Exceeded / Rate Limit
  const quotaErr = classifyGeminiError({ status: 429, message: 'Resource exhausted: quota exceeded' });
  assert.ok(quotaErr instanceof GeminiQuotaError);
  assert.equal(quotaErr.status, 429);
  assert.equal(quotaErr.category, 'QUOTA_EXCEEDED');
  assert.equal(quotaErr.isRetryable, true);

  // 3. 404 Model Unsupported
  const modelErr = classifyGeminiError({ status: 404, message: 'models/gemini-unsupported was not found' });
  assert.ok(modelErr instanceof GeminiModelError);
  assert.equal(modelErr.status, 404);
  assert.equal(modelErr.category, 'MODEL_UNSUPPORTED');

  // 4. 503 High Demand / Service Unavailable
  const serviceErr = classifyGeminiError({ status: 503, message: 'The model is overloaded. Please try again later.' });
  assert.ok(serviceErr instanceof GeminiServiceError);
  assert.equal(serviceErr.status, 503);
  assert.equal(serviceErr.category, 'SERVICE_UNAVAILABLE');

  // 5. Timeout
  const timeoutErr = classifyGeminiError({ message: 'The operation was aborted due to timeout' });
  assert.ok(timeoutErr instanceof GeminiTimeoutError);
  assert.equal(timeoutErr.status, 504);
  assert.equal(timeoutErr.category, 'TIMEOUT');

  // 6. Network connectivity failure
  const networkErr = classifyGeminiError({ message: 'fetch failed: ECONNREFUSED' });
  assert.ok(networkErr instanceof GeminiNetworkError);
  assert.equal(networkErr.status, 502);
  assert.equal(networkErr.category, 'NETWORK_ERROR');
});

// ----------------------------------------------------------------------------
// 6. Error Handler Integration
// ----------------------------------------------------------------------------

test('Error Handler - Maps GeminiError instances to correct HTTP response status and message', () => {
  const req = { method: 'POST', originalUrl: '/api/resume/analyze' };

  // GeminiAuthError -> 401
  const authRes = createMockRes();
  errorHandler(new GeminiAuthError('Invalid credentials'), req, authRes, () => {});
  assert.equal(authRes.statusCode, 401);
  assert.equal(authRes.body.success, false);
  assert.equal(authRes.body.message, 'Invalid credentials');

  // GeminiQuotaError -> 429
  const quotaRes = createMockRes();
  errorHandler(new GeminiQuotaError('Rate limit exceeded'), req, quotaRes, () => {});
  assert.equal(quotaRes.statusCode, 429);
  assert.equal(quotaRes.body.success, false);

  // GeminiServiceError -> 503
  const serviceRes = createMockRes();
  errorHandler(new GeminiServiceError('High demand spike'), req, serviceRes, () => {});
  assert.equal(serviceRes.statusCode, 503);
  assert.equal(serviceRes.body.success, false);

  // GeminiParseError -> 502
  const parseRes = createMockRes();
  errorHandler(new GeminiParseError('Malformed response JSON'), req, parseRes, () => {});
  assert.equal(parseRes.statusCode, 502);
  assert.equal(parseRes.body.success, false);
});

