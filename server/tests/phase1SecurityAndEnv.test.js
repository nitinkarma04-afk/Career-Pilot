const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const {
  validateEnv,
  getSanitizedConfig,
  config
} = require('../src/config/env');
const authMiddleware = require('../src/middleware/authMiddleware');
const { errorHandler, notFoundHandler } = require('../src/middleware/errorHandler');
const { connectDB } = require('../src/config/db');
const app = require('../src/app');

// Helper to create mock Express response
const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    send(data) {
      this.body = data;
      return this;
    },
    setHeader(name, val) {
      this.headers[name.toLowerCase()] = val;
    },
    getHeader(name) {
      return this.headers[name.toLowerCase()];
    }
  };
  return res;
};

// -------------------------------------------------------------
// 1. Environment Configuration & Validation Tests
// -------------------------------------------------------------

test('Config Validation - Valid complete environment passes validation', () => {
  const validEnv = {
    PORT: '5001',
    NODE_ENV: 'development',
    CLIENT_URL: 'http://localhost:5173',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'super_secret_test_key_with_sufficient_length_123',
    JWT_EXPIRES_IN: '7d',
    MOCK_AI: 'true',
    LLM_PROVIDER: 'gemini',
    LLM_MODEL: 'gemini-1.5-flash',
    YOUTUBE_API_KEY: 'test_yt_key'
  };

  const result = validateEnv(validEnv);
  assert.equal(result.isValid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.config.PORT, 5001);
  assert.equal(result.config.NODE_ENV, 'development');
  assert.equal(result.config.CLIENT_URL, 'http://localhost:5173');
});

test('Config Validation - Rejects missing JWT_SECRET', () => {
  const invalidEnv = {
    PORT: '5001',
    NODE_ENV: 'development',
    CLIENT_URL: 'http://localhost:5173',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: '',
    MOCK_AI: 'true'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('JWT_SECRET is required')));
});

test('Config Validation - Rejects short JWT_SECRET', () => {
  const invalidEnv = {
    PORT: '5001',
    NODE_ENV: 'development',
    CLIENT_URL: 'http://localhost:5173',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'short',
    MOCK_AI: 'true'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('at least 16 characters')));
});

test('Config Validation - Rejects known placeholder JWT_SECRET values', () => {
  const placeholders = [
    'YOUR_STRONG_RANDOM_SECRET',
    'careerpilot_super_secret_jwt_key_2026',
    'your_jwt_secret',
    'secret',
    'changeme',
    '12345678'
  ];

  for (const placeholder of placeholders) {
    const invalidEnv = {
      PORT: '5001',
      NODE_ENV: 'development',
      CLIENT_URL: 'http://localhost:5173',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
      JWT_SECRET: placeholder,
      MOCK_AI: 'true'
    };

    const result = validateEnv(invalidEnv);
    assert.equal(result.isValid, false, `Failed to reject placeholder: ${placeholder}`);
    assert.ok(result.errors.some(e => e.includes('placeholder') || e.includes('characters')));
  }
});

test('Config Validation - Rejects invalid PORT', () => {
  const invalidEnv = {
    PORT: 'not-a-number',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('Invalid PORT')));
});

test('Config Validation - Rejects out-of-range PORT', () => {
  const invalidEnv = {
    PORT: '99999',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('Invalid PORT')));
});

test('Config Validation - Rejects invalid MONGODB_URI scheme', () => {
  const invalidEnv = {
    PORT: '5001',
    MONGODB_URI: 'http://localhost:27017/careerpilot',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('Invalid MONGODB_URI scheme')));
});

test('Config Validation - Rejects invalid NODE_ENV', () => {
  const invalidEnv = {
    NODE_ENV: 'staging',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('Invalid NODE_ENV')));
});

test('Config Validation - Rejects unsupported LLM_PROVIDER', () => {
  const invalidEnv = {
    LLM_PROVIDER: 'unsupported_provider',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('Invalid LLM_PROVIDER')));
});

test('Config Validation - Requires LLM_API_KEY when MOCK_AI is false', () => {
  const invalidEnv = {
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long',
    MOCK_AI: 'false',
    LLM_API_KEY: ''
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('LLM_API_KEY is required when MOCK_AI is false')));
});

test('Config Validation - Rejects missing MONGODB_URI', () => {
  const invalidEnv = {
    PORT: '5001',
    MONGODB_URI: '',
    JWT_SECRET: 'valid_strong_test_secret_32_characters_long'
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('MONGODB_URI is required')));
});

test('Config Validation - Rejects weak production JWT secrets (< 32 characters in production)', () => {
  const invalidEnv = {
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/careerpilot',
    JWT_SECRET: 'sixteen_chars_12' // 16 characters is valid in development, but rejected in production
  };

  const result = validateEnv(invalidEnv);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.some(e => e.includes('at least 32 characters')));
});

// -------------------------------------------------------------
// 2. Sanitized Logging & Secrets Protection Tests
// -------------------------------------------------------------

test('Log Sanitization - Never prints JWT_SECRET or API keys in plain text', () => {
  const sensitiveConfig = {
    PORT: 5001,
    NODE_ENV: 'development',
    CLIENT_URL: 'http://localhost:5173',
    MONGODB_URI: 'mongodb://admin:superSecretPass123@cluster0.mongodb.net/careerpilot',
    JWT_SECRET: 'my_ultra_private_signing_key_4567890',
    JWT_EXPIRES_IN: '7d',
    MOCK_AI: false,
    LLM_PROVIDER: 'gemini',
    LLM_MODEL: 'gemini-1.5-flash',
    LLM_API_KEY: 'AIzaSyA_VERY_SECRET_KEY_NOT_TO_BE_LOGGED',
    YOUTUBE_API_KEY: 'AIzaSyB_ANOTHER_SECRET_KEY'
  };

  const sanitized = getSanitizedConfig(sensitiveConfig);

  // Assert secret values do not appear anywhere in sanitized string representation
  const sanitizedString = JSON.stringify(sanitized);
  assert.equal(sanitizedString.includes('my_ultra_private_signing_key_4567890'), false);
  assert.equal(sanitizedString.includes('superSecretPass123'), false);
  assert.equal(sanitizedString.includes('AIzaSyA_VERY_SECRET_KEY_NOT_TO_BE_LOGGED'), false);
  assert.equal(sanitizedString.includes('AIzaSyB_ANOTHER_SECRET_KEY'), false);

  // Assert masking format
  assert.ok(sanitized.JWT_SECRET.startsWith('[CONFIGURED:'));
  assert.ok(sanitized.LLM_API_KEY.startsWith('[CONFIGURED:'));
  assert.ok(sanitized.MONGODB_URI.includes('***:***@'));
});

// -------------------------------------------------------------
// 3. JWT Authentication & Middleware Security Tests
// -------------------------------------------------------------

test('Auth Middleware - Rejects missing Authorization header with 401', () => {
  const req = { headers: {} };
  const res = createMockRes();
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
  assert.ok(res.body.message.includes('No authorization token'));
});

test('Auth Middleware - Rejects non-Bearer authorization format', () => {
  const req = { headers: { authorization: 'Basic dXNlcjpwYXNz' } };
  const res = createMockRes();
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
});

test('Auth Middleware - Rejects invalid token signature', () => {
  const fakeToken = jwt.sign(
    { userId: 'fake_id', email: 'test@example.com' },
    'wrong_secret_signature_key_123456789'
  );

  const req = { headers: { authorization: `Bearer ${fakeToken}` } };
  const res = createMockRes();
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
  assert.ok(res.body.message.includes('Invalid or unauthorized'));
});

test('Auth Middleware - Rejects expired JWT token with explicit expiration notice', () => {
  const expiredToken = jwt.sign(
    { userId: 'user_expired_1', email: 'expired@example.com' },
    config.JWT_SECRET,
    { expiresIn: '0s' } // Expired immediately
  );

  const req = { headers: { authorization: `Bearer ${expiredToken}` } };
  const res = createMockRes();
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
  assert.ok(res.body.message.includes('expired'));
});

test('Auth Middleware - Accepts valid JWT token and populates req.user', () => {
  const validToken = jwt.sign(
    { userId: 'valid_user_999', email: 'student@example.com', role: 'student' },
    config.JWT_SECRET,
    { expiresIn: '1h' }
  );

  const req = { headers: { authorization: `Bearer ${validToken}` } };
  const res = createMockRes();
  let nextCalled = false;

  authMiddleware(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
  assert.equal(req.user.userId, 'valid_user_999');
  assert.equal(req.user.email, 'student@example.com');
  assert.equal(req.user.role, 'student');
});

// -------------------------------------------------------------
// 4. Centralized Error Handling & 404 Tests
// -------------------------------------------------------------

test('Error Handler - 404 notFoundHandler returns standardized JSON', () => {
  const req = { method: 'GET', originalUrl: '/api/nonexistent-endpoint' };
  const res = createMockRes();

  notFoundHandler(req, res, () => {});

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('Route not found'));
});

test('Error Handler - Formats Mongoose ValidationError to 400', () => {
  const mockValidationErr = {
    name: 'ValidationError',
    errors: {
      email: { message: 'Email is required' },
      name: { message: 'Name is required' }
    }
  };
  const req = { method: 'POST', originalUrl: '/api/auth/register' };
  const res = createMockRes();

  errorHandler(mockValidationErr, req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('Email is required'));
  assert.ok(res.body.message.includes('Name is required'));
});

test('Error Handler - Formats Mongoose CastError to 400', () => {
  const mockCastErr = {
    name: 'CastError',
    path: '_id'
  };
  const req = { method: 'GET', originalUrl: '/api/resume/invalid-id' };
  const res = createMockRes();

  errorHandler(mockCastErr, req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('Invalid format for parameter: _id'));
});

test('Error Handler - Formats MongoDB duplicate key (code 11000) to 400', () => {
  const mockDuplicateErr = {
    code: 11000,
    keyValue: { email: 'existing@example.com' }
  };
  const req = { method: 'POST', originalUrl: '/api/auth/register' };
  const res = createMockRes();

  errorHandler(mockDuplicateErr, req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('email already exists'));
});

// -------------------------------------------------------------
// 5. Database Connection Reliability
// -------------------------------------------------------------

test('Database Connection - Rejects invalid connection without hanging', async () => {
  const mongoose = require('mongoose');
  const origConnect = mongoose.connect;

  // Simulate connection failure
  mongoose.connect = async () => {
    throw new Error('Connection refused on port 27017');
  };

  try {
    let errorCaught = false;
    try {
      await connectDB();
    } catch (err) {
      errorCaught = true;
      assert.ok(err.message.includes('Connection refused'));
    }
    assert.equal(errorCaught, true);
  } finally {
    // Restore original method
    mongoose.connect = origConnect;
  }
});

// -------------------------------------------------------------
// 6. Application Pipeline Integration Tests (CORS, Helmet, Health, Auth)
// -------------------------------------------------------------

const dispatchRequest = (method, url, headers = {}, body = null) => {
  return new Promise((resolve) => {
    const { Readable, Duplex } = require('stream');

    const dummySocket = new Duplex({
      read() {},
      write(chunk, enc, cb) { if (cb) cb(); }
    });
    dummySocket.remoteAddress = '127.0.0.1';

    const reqStream = new Readable();
    reqStream._read = () => {};
    let payloadStr = null;
    if (body) {
      payloadStr = typeof body === 'string' ? body : JSON.stringify(body);
      reqStream.push(payloadStr);
    }
    reqStream.push(null);

    const mergedHeaders = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    if (payloadStr && !mergedHeaders['content-length']) {
      mergedHeaders['content-length'] = String(Buffer.byteLength(payloadStr));
    }

    const req = Object.assign(reqStream, {
      method,
      url,
      headers: mergedHeaders,
      socket: dummySocket,
      connection: dummySocket
    });

    const capturedHeaders = {};
    let statusCode = 200;
    let chunks = [];

    const res = {
      statusCode: 200,
      setHeader(name, val) {
        capturedHeaders[name.toLowerCase()] = val;
      },
      getHeader(name) {
        return capturedHeaders[name.toLowerCase()];
      },
      removeHeader(name) {
        delete capturedHeaders[name.toLowerCase()];
      },
      status(code) {
        statusCode = code;
        this.statusCode = code;
        return this;
      },
      json(data) {
        resolve({
          statusCode,
          headers: capturedHeaders,
          body: data
        });
      },
      send(data) {
        resolve({
          statusCode,
          headers: capturedHeaders,
          body: data
        });
      },
      end(data) {
        if (data) chunks.push(Buffer.from(data));
        const raw = Buffer.concat(chunks).toString('utf-8');
        let parsed = raw;
        try { parsed = JSON.parse(raw); } catch (_) {}
        resolve({
          statusCode,
          headers: capturedHeaders,
          body: parsed
        });
      }
    };

    app.handle(req, res);
  });
};

test('App Pipeline - Security headers, CORS, and endpoint responses', async () => {
  // 1. Verify Helmet Security Headers & Health Check
  const healthRes = await dispatchRequest('GET', '/api/health', {
    Origin: 'http://localhost:5173'
  });

  assert.equal(healthRes.statusCode, 200);
  assert.equal(healthRes.headers['x-content-type-options'], 'nosniff');
  assert.equal(healthRes.headers['x-frame-options'], 'SAMEORIGIN');
  assert.equal(healthRes.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal(healthRes.headers['x-powered-by'], undefined);

  assert.ok(healthRes.body.status === 'online' || healthRes.body.status === 'degraded');
  assert.equal(healthRes.body.system, 'CareerPilot AI API');
  assert.ok(['connected', 'disconnected'].includes(healthRes.body.database));

  // 2. Verify 404 Handler on Undefined Endpoint
  const notFoundRes = await dispatchRequest('GET', '/api/this-does-not-exist-at-all');
  assert.equal(notFoundRes.statusCode, 404);
  assert.equal(notFoundRes.body.success, false);
  assert.ok(notFoundRes.body.message.includes('Route not found'));

  // 3. Verify Registration Validation over Pipeline
  const regRes = await dispatchRequest('POST', '/api/auth/register', {
    'Content-Type': 'application/json'
  }, { email: 'invalid-email' });
  assert.equal(regRes.statusCode, 400);
  assert.equal(regRes.body.success, false);

  // 4. Verify Protected Route without Token
  const meResNoToken = await dispatchRequest('GET', '/api/auth/me');
  assert.equal(meResNoToken.statusCode, 401);
  assert.equal(meResNoToken.body.success, false);

  // 5. Verify Protected Route with Invalid Token
  const meResInvalid = await dispatchRequest('GET', '/api/auth/me', {
    Authorization: 'Bearer this_is_a_completely_fake_token'
  });
  assert.equal(meResInvalid.statusCode, 401);
  assert.equal(meResInvalid.body.success, false);
});

test('App Pipeline - Rejects unauthorized CORS origin', async () => {
  const rejectedRes = await dispatchRequest('GET', '/api/health', {
    Origin: 'http://malicious-unauthorized-attacker.com'
  });
  // Origin must not be reflected in access-control-allow-origin
  assert.notEqual(rejectedRes.headers['access-control-allow-origin'], 'http://malicious-unauthorized-attacker.com');
});

test('App Pipeline - Rejects payloads exceeding 2MB limit with 413', async () => {
  const largePayload = { largeData: 'a'.repeat(2.5 * 1024 * 1024) }; // 2.5MB string
  const largeRes = await dispatchRequest('POST', '/api/auth/register', {
    'Content-Type': 'application/json'
  }, largePayload);

  assert.equal(largeRes.statusCode, 413);
  assert.equal(largeRes.body.success, false);
  assert.ok(largeRes.body.message.toLowerCase().includes('payload too large'));
});

test('App Pipeline - Handles malformed JSON syntax gracefully with 400', async () => {
  const malformedRes = await dispatchRequest('POST', '/api/auth/register', {
    'Content-Type': 'application/json'
  }, '{ this is not valid json : true');

  assert.equal(malformedRes.statusCode, 400);
  assert.equal(malformedRes.body.success, false);
});

test('Rate Limiter - Enforces authentication rate limit when not in test mode', async () => {
  const { authRateLimiter } = require('../src/middleware/rateLimiter');
  const testReq = {
    ip: '10.0.0.99',
    headers: {},
    app: { get: () => false }
  };

  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    let rateLimited = false;
    for (let i = 0; i < 35; i++) {
      const res = createMockRes();
      let nextCalled = false;
      await new Promise(resolve => {
        const p = authRateLimiter(testReq, res, () => {
          nextCalled = true;
          resolve();
        });
        if (p && typeof p.then === 'function') {
          p.then(resolve).catch(resolve);
        } else {
          resolve();
        }
      });
      if (res.statusCode === 429) {
        rateLimited = true;
        assert.equal(res.body.success, false);
        assert.ok(res.body.message.includes('Too many authentication attempts'));
        break;
      }
    }
    assert.equal(rateLimited, true, 'authRateLimiter should trigger 429 status after 30 attempts in production');
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

