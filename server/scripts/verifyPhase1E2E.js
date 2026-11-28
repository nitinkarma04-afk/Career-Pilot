/**
 * CareerPilot AI — Phase 1 End-to-End Verification & Audit Script
 * Executes real API requests against a live MongoDB instance to verify:
 * 1. Database connection establishment & duplicate connection prevention
 * 2. Real user registration & bcrypt hashing validation
 * 3. Token signing with configured JWT expiration & secret
 * 4. Password hash suppression across all endpoints
 * 5. Correct & incorrect credential handling in login
 * 6. Protected route enforcement (missing, valid, invalid, expired tokens)
 * 7. Disconnection and offline DB exit behavior
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const { config, validateEnv, getSanitizedConfig } = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');

const TEST_PORT = 27019;
const TEST_DB_URI = `mongodb://127.0.0.1:${TEST_PORT}/careerpilot_audit`;
const SCRATCH_DIR = path.resolve(__dirname, '../../scratch/mongo_audit_db');

// Helper to check if a TCP port is open
function checkPortOpen(port, host = '127.0.0.1', timeout = 1000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(timeout);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      resolve(false);
    });
    socket.connect(port, host);
  });
}

// Helper to dispatch HTTP requests through Express pipeline
function dispatch(method, url, headers = {}, body = null) {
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
        resolve({ statusCode, headers: capturedHeaders, body: data });
      },
      send(data) {
        resolve({ statusCode, headers: capturedHeaders, body: data });
      },
      end(data) {
        if (data) chunks.push(Buffer.from(data));
        const raw = Buffer.concat(chunks).toString('utf-8');
        let parsed = raw;
        try { parsed = JSON.parse(raw); } catch (_) {}
        resolve({ statusCode, headers: capturedHeaders, body: parsed });
      }
    };

    app.handle(req, res);
  });
}

async function runAudit() {
  console.log('================================================================');
  console.log('       CAREERPILOT AI — PHASE 1 AUDIT & VERIFICATION            ');
  console.log('================================================================\n');

  let allChecksPassed = true;
  let mongodProcess = null;

  try {
    // ------------------------------------------------------------------------
    // SECTION 1: Environment Validation Audit
    // ------------------------------------------------------------------------
    console.log('[Section 1] Auditing Environment Configuration & Schema Validation...');

    // 1. Invalid PORT
    const badPort = validateEnv({ ...process.env, PORT: 'abc' });
    if (!badPort.isValid && badPort.errors.some(e => e.includes('Invalid PORT'))) {
      console.log('  PASS: Invalid PORT correctly rejected.');
    } else {
      console.error('  FAIL: Invalid PORT was not rejected.');
      allChecksPassed = false;
    }

    // 2. Invalid NODE_ENV
    const badEnv = validateEnv({ ...process.env, NODE_ENV: 'invalid_env' });
    if (!badEnv.isValid && badEnv.errors.some(e => e.includes('Invalid NODE_ENV'))) {
      console.log('  PASS: Invalid NODE_ENV correctly rejected.');
    } else {
      console.error('  FAIL: Invalid NODE_ENV was not rejected.');
      allChecksPassed = false;
    }

    // 3. Missing MONGODB_URI
    const missingUri = validateEnv({ ...process.env, MONGODB_URI: '' });
    if (!missingUri.isValid && missingUri.errors.some(e => e.includes('MONGODB_URI is required'))) {
      console.log('  PASS: Missing MONGODB_URI correctly rejected.');
    } else {
      console.error('  FAIL: Missing MONGODB_URI was not rejected.');
      allChecksPassed = false;
    }

    // 4. Placeholder JWT Secrets
    const placeholderSecret = validateEnv({ ...process.env, JWT_SECRET: 'YOUR_STRONG_RANDOM_SECRET' });
    if (!placeholderSecret.isValid && placeholderSecret.errors.some(e => e.includes('placeholder'))) {
      console.log('  PASS: Placeholder JWT secret rejected.');
    } else {
      console.error('  FAIL: Placeholder JWT secret was not rejected.');
      allChecksPassed = false;
    }

    // 5. Weak production JWT secret (< 32 characters)
    const weakProdSecret = validateEnv({ ...process.env, NODE_ENV: 'production', JWT_SECRET: 'sixteen_chars_12' });
    if (!weakProdSecret.isValid && weakProdSecret.errors.some(e => e.includes('at least 32 characters'))) {
      console.log('  PASS: Weak production JWT secret (< 32 chars) rejected.');
    } else {
      console.error('  FAIL: Weak production JWT secret was not rejected.');
      allChecksPassed = false;
    }

    // 6. Secret Masking in Logs
    const sanitized = getSanitizedConfig({
      ...config,
      JWT_SECRET: 'super_secret_test_key_with_many_characters_123',
      LLM_API_KEY: 'test_secret_llm_key',
      MONGODB_URI: 'mongodb://user:topsecretpassword@127.0.0.1:27017/careerpilot'
    });
    const logOutput = JSON.stringify(sanitized);
    if (!logOutput.includes('super_secret_test_key') && !logOutput.includes('topsecretpassword') && !logOutput.includes('test_secret_llm_key')) {
      console.log('  PASS: Sensitive credentials masked in logs ([CONFIGURED], ***:***@).');
    } else {
      console.error('  FAIL: Secret exposed in sanitized log output.');
      allChecksPassed = false;
    }

    // ------------------------------------------------------------------------
    // SECTION 2: Live MongoDB Integration
    // ------------------------------------------------------------------------
    console.log('\n[Section 2] Auditing Live MongoDB Integration & Reliability...');

    if (!fs.existsSync(SCRATCH_DIR)) {
      fs.mkdirSync(SCRATCH_DIR, { recursive: true });
    }

    const mongodExe = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
    if (!fs.existsSync(mongodExe)) {
      console.error(`  FAIL: mongod.exe not found at ${mongodExe}`);
      allChecksPassed = false;
      return;
    }

    console.log(`  Starting temporary MongoDB instance on port ${TEST_PORT}...`);
    let mongoReady = false;
    mongodProcess = spawn(mongodExe, [
      '--port', String(TEST_PORT),
      '--dbpath', SCRATCH_DIR,
      '--bind_ip', '127.0.0.1'
    ]);

    mongodProcess.stdout.on('data', d => {
      const str = d.toString();
      if (str.includes('Waiting for connections')) {
        mongoReady = true;
      }
    });

    // Wait up to 15 seconds for MongoDB to signal readiness
    for (let i = 0; i < 30; i++) {
      if (mongoReady) break;
      await new Promise(r => setTimeout(r, 500));
    }

    if (!mongoReady) {
      throw new Error(`MongoDB failed to start listening on port ${TEST_PORT}`);
    }
    console.log(`  PASS: MongoDB is running and listening on port ${TEST_PORT}.`);

    // Override MONGODB_URI to test instance
    process.env.MONGODB_URI = TEST_DB_URI;
    config.MONGODB_URI = TEST_DB_URI;

    // 1. Connection Establishment
    await connectDB();
    if (mongoose.connection.readyState === 1) {
      console.log('  PASS: MongoDB connection successfully established (readyState: 1).');
    } else {
      console.error('  FAIL: MongoDB connection readyState is not 1.');
      allChecksPassed = false;
    }

    // 2. Duplicate Connection Prevention
    const secondConn = await connectDB();
    if (secondConn === mongoose.connection && mongoose.connection.readyState === 1) {
      console.log('  PASS: Duplicate connection prevented (reused existing active connection).');
    } else {
      console.error('  FAIL: connectDB did not properly prevent duplicate connection.');
      allChecksPassed = false;
    }

    // ------------------------------------------------------------------------
    // SECTION 3: Live Authentication Flow & Security Checks
    // ------------------------------------------------------------------------
    console.log('\n[Section 3] Auditing Live Authentication API & Credential Security...');

    const testEmail = `audit_student_${Date.now()}@example.com`;
    const testPassword = 'Password123#Secure';

    // 1. Register New Test Account
    const regRes = await dispatch('POST', '/api/auth/register', {
      'Content-Type': 'application/json'
    }, {
      name: 'Audit Test Student',
      email: testEmail,
      password: testPassword,
      passwordConfirm: testPassword,
      acceptTerms: true,
      targetRole: 'Full Stack Engineer'
    });

    if (regRes.statusCode === 201 && regRes.body.success) {
      console.log('  PASS: User registration successful (HTTP 201).');
    } else {
      console.error('  FAIL: User registration failed:', regRes.statusCode, regRes.body);
      allChecksPassed = false;
    }

    // 2. Verify Password Hashes are NEVER Returned
    const regBodyStr = JSON.stringify(regRes.body);
    if (!regBodyStr.includes('password') || (!regBodyStr.includes(testPassword) && !regBodyStr.includes('$2a$'))) {
      console.log('  PASS: Registration response never returns password or password hash.');
    } else {
      console.error('  FAIL: Registration response leaked password or hash.');
      allChecksPassed = false;
    }

    // 3. Verify Database Record Hashing (Direct MongoDB Inspection)
    const userInDb = await User.findOne({ email: testEmail });
    if (userInDb && userInDb.password && userInDb.password.startsWith('$2a$10$')) {
      console.log('  PASS: Password stored as secure bcrypt hash (cost factor 10) in database.');
      const passwordMatch = await bcrypt.compare(testPassword, userInDb.password);
      if (passwordMatch) {
        console.log('  PASS: bcrypt.compare verifies password integrity correctly.');
      } else {
        console.error('  FAIL: bcrypt.compare failed to verify correct password.');
        allChecksPassed = false;
      }
    } else {
      console.error('  FAIL: Password not properly hashed with bcrypt in database.');
      allChecksPassed = false;
    }

    // 4. Verify JWT Expiration
    const authToken = regRes.body.token;
    const decodedToken = jwt.verify(authToken, config.JWT_SECRET);
    const tokenLifespanSec = decodedToken.exp - decodedToken.iat;
    if (tokenLifespanSec === 7 * 24 * 60 * 60) { // 7 days = 604800s
      console.log(`  PASS: Token signed with configured JWT_EXPIRES_IN (7 days = ${tokenLifespanSec}s).`);
    } else {
      console.error(`  FAIL: Token expiration ${tokenLifespanSec}s does not match expected 7 days.`);
      allChecksPassed = false;
    }

    // 5. Successful Login with Correct Credentials
    const loginRes = await dispatch('POST', '/api/auth/login', {
      'Content-Type': 'application/json'
    }, {
      email: testEmail,
      password: testPassword
    });

    if (loginRes.statusCode === 200 && loginRes.body.success && loginRes.body.token) {
      console.log('  PASS: Login with correct credentials successful (HTTP 200).');
    } else {
      console.error('  FAIL: Login with correct credentials failed:', loginRes.statusCode, loginRes.body);
      allChecksPassed = false;
    }

    // 6. Reject Login with Incorrect Password
    const badLoginRes = await dispatch('POST', '/api/auth/login', {
      'Content-Type': 'application/json'
    }, {
      email: testEmail,
      password: 'WrongPassword456!'
    });

    if (badLoginRes.statusCode === 401 && !badLoginRes.body.success) {
      console.log('  PASS: Login with incorrect password correctly rejected (HTTP 401).');
    } else {
      console.error('  FAIL: Login with incorrect password did not return 401:', badLoginRes.statusCode);
      allChecksPassed = false;
    }

    // 7. Verify Protected Route (/api/auth/me) with Valid Token
    const meResValid = await dispatch('GET', '/api/auth/me', {
      Authorization: `Bearer ${authToken}`
    });
    if (meResValid.statusCode === 200 && meResValid.body.user && meResValid.body.user.email === testEmail) {
      console.log('  PASS: Protected route accepts valid JWT token and populates user info.');
    } else {
      console.error('  FAIL: Protected route failed with valid token:', meResValid.statusCode);
      allChecksPassed = false;
    }

    // 8. Verify Protected Route Rejection for Missing Token
    const meResNoToken = await dispatch('GET', '/api/auth/me');
    if (meResNoToken.statusCode === 401 && meResNoToken.body.message.includes('No authorization token')) {
      console.log('  PASS: Protected route rejects missing token with 401.');
    } else {
      console.error('  FAIL: Protected route did not reject missing token properly:', meResNoToken.statusCode);
      allChecksPassed = false;
    }

    // 9. Verify Protected Route Rejection for Invalid Token
    const meResFakeToken = await dispatch('GET', '/api/auth/me', {
      Authorization: 'Bearer fake.invalid.token'
    });
    if (meResFakeToken.statusCode === 401) {
      console.log('  PASS: Protected route rejects invalid token signature with 401.');
    } else {
      console.error('  FAIL: Protected route did not reject invalid token:', meResFakeToken.statusCode);
      allChecksPassed = false;
    }

    // 10. Verify Protected Route Rejection for Expired Token
    const expiredToken = jwt.sign(
      { userId: userInDb._id, email: userInDb.email },
      config.JWT_SECRET,
      { expiresIn: '0s' }
    );
    const meResExpired = await dispatch('GET', '/api/auth/me', {
      Authorization: `Bearer ${expiredToken}`
    });
    if (meResExpired.statusCode === 401 && meResExpired.body.message.includes('expired')) {
      console.log('  PASS: Protected route explicitly detects expired token with 401.');
    } else {
      console.error('  FAIL: Protected route did not handle expired token properly:', meResExpired.statusCode);
      allChecksPassed = false;
    }

    // ------------------------------------------------------------------------
    // SECTION 4: Database Disconnection & Exit Behavior
    // ------------------------------------------------------------------------
    console.log('\n[Section 4] Auditing Database Disconnection & Error Handling...');

    await disconnectDB();
    if (mongoose.connection.readyState === 0) {
      console.log('  PASS: Database connection cleanly closed gracefully.');
    } else {
      console.error('  FAIL: Database connection did not disconnect.');
      allChecksPassed = false;
    }

    // Test connecting to an unavailable port
    config.MONGODB_URI = 'mongodb://127.0.0.1:27099/careerpilot_unavailable';
    let failedCleanly = false;
    try {
      await connectDB();
    } catch (dbErr) {
      failedCleanly = true;
      console.log('  PASS: Connection to unavailable database throws error without hanging.');
    }
    if (!failedCleanly) {
      console.error('  FAIL: Connection to offline database did not throw error.');
      allChecksPassed = false;
    }

  } finally {
    // Kill MongoDB process
    if (mongodProcess && !mongodProcess.killed) {
      console.log('\n  Shutting down temporary MongoDB test server...');
      mongodProcess.kill();
    }
    // Restore default URI
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/careerpilot';
    config.MONGODB_URI = 'mongodb://127.0.0.1:27017/careerpilot';
  }

  console.log('\n================================================================');
  if (allChecksPassed) {
    console.log('       ALL PHASE 1 AUDIT & VERIFICATION CHECKS PASSED!         ');
  } else {
    console.log('       AUDIT COMPLETED WITH ISSUES — SEE DETAILS ABOVE         ');
  }
  console.log('================================================================\n');

  process.exit(allChecksPassed ? 0 : 1);
}

runAudit().catch(err => {
  console.error('Audit encountered fatal error:', err);
  process.exit(1);
});
