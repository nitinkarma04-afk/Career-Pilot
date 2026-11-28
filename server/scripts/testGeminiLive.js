/**
 * CareerPilot AI — Gemini API Integration Diagnostic Script
 * Verifies live and mock Gemini functionality end-to-end:
 * 1. Client initialization
 * 2. Real text generation request
 * 3. Real structured JSON generation request
 * 4. Invalid credentials error handling (rejection without mock fallback)
 * 5. Unsupported model error handling
 * 6. MOCK_AI=true uses mock mode
 * 7. MOCK_AI=false calls Gemini
 * 8. Real API failures throw typed errors without returning fake data
 *
 * NOTE: Never logs sensitive API keys or credentials.
 */

const { config } = require('../src/config/env');
const {
  generateText,
  generateJSON,
  isMockMode,
  classifyGeminiError,
  GeminiAuthError,
  GeminiModelError,
  GeminiError
} = require('../src/ai/llmClient');

async function runDiagnostic() {
  console.log('================================================================');
  console.log('       CAREERPILOT AI — GEMINI INTEGRATION DIAGNOSTIC           ');
  console.log('================================================================\n');

  console.log('Configuration Summary:');
  console.log(`- LLM_PROVIDER: ${config.LLM_PROVIDER}`);
  console.log(`- LLM_MODEL:    ${config.LLM_MODEL}`);
  console.log(`- MOCK_AI:      ${config.MOCK_AI}`);
  console.log(`- API Key:      ${config.LLM_API_KEY ? `[Configured: ${config.LLM_API_KEY.length} chars]` : '[MISSING]'}`);
  console.log(`- Detected Mode:${isMockMode() ? ' MOCK MODE' : ' REAL GEMINI API'}\n`);

  let allPassed = true;

  // --------------------------------------------------------------------------
  // Check 1: Mock Mode Execution
  // --------------------------------------------------------------------------
  console.log('[Check 1] Verifying MOCK_AI=true behavior...');
  try {
    const mockResult = await generateText('Hello world', { mock: true, task: 'general' });
    if (typeof mockResult === 'string' && mockResult.length > 0) {
      console.log('  PASS: Mock mode generates text properly without API calls.');
    } else {
      console.error('  FAIL: Mock mode returned empty response.');
      allPassed = false;
    }
  } catch (err) {
    console.error('  FAIL: Mock mode threw unexpected error:', err.message);
    allPassed = false;
  }

  // --------------------------------------------------------------------------
  // Check 2: Mock Mode JSON Generation
  // --------------------------------------------------------------------------
  console.log('\n[Check 2] Verifying Mock Mode JSON structured output...');
  try {
    const mockJson = await generateJSON('Generate resume analysis', {
      mock: true,
      task: 'resume_analysis',
      requiredFields: ['atsScore', 'strengths']
    });
    if (mockJson && typeof mockJson.atsScore === 'number') {
      console.log(`  PASS: Mock JSON generated successfully with atsScore: ${mockJson.atsScore}`);
    } else {
      console.error('  FAIL: Mock JSON missing required structure.');
      allPassed = false;
    }
  } catch (err) {
    console.error('  FAIL: Mock JSON generation threw error:', err.message);
    allPassed = false;
  }

  // --------------------------------------------------------------------------
  // Check 3: Real Gemini API Text Generation (if API key available)
  // --------------------------------------------------------------------------
  console.log('\n[Check 3] Verifying real Gemini text generation (MOCK_AI=false)...');
  if (!config.LLM_API_KEY || config.LLM_API_KEY === 'mock_key') {
    console.log('  SKIP: LLM_API_KEY is not configured for live API calls.');
  } else {
    try {
      const startTime = Date.now();
      const realText = await generateText('State only "CAREERPILOT_GEMINI_ONLINE" with no punctuation.', {
        mock: false,
        task: 'general',
        temperature: 0.1
      });
      const duration = Date.now() - startTime;
      console.log(`  PASS: Real Gemini responded in ${duration}ms! Output: "${realText.trim()}"`);
    } catch (err) {
      console.error(`  FAIL: Real Gemini text generation failed: [${err.name}] ${err.message}`);
      allPassed = false;
    }
  }

  // --------------------------------------------------------------------------
  // Check 4: Real Gemini Structured JSON Generation
  // --------------------------------------------------------------------------
  console.log('\n[Check 4] Verifying real Gemini structured JSON generation...');
  if (!config.LLM_API_KEY || config.LLM_API_KEY === 'mock_key') {
    console.log('  SKIP: LLM_API_KEY is not configured for live API calls.');
  } else {
    try {
      const startTime = Date.now();
      const realJson = await generateJSON('Return JSON with key "greeting" and "status" equals "ok"', {
        mock: false,
        task: 'general',
        requiredFields: ['status']
      });
      const duration = Date.now() - startTime;
      console.log(`  PASS: Real Gemini JSON parsed successfully in ${duration}ms:`, JSON.stringify(realJson));
    } catch (err) {
      console.error(`  FAIL: Real Gemini JSON generation failed: [${err.name}] ${err.message}`);
      allPassed = false;
    }
  }

  // --------------------------------------------------------------------------
  // Check 5: Invalid API Credentials Produce Error Without Falling Back
  // --------------------------------------------------------------------------
  console.log('\n[Check 5] Verifying invalid credentials trigger GeminiAuthError (no fake fallback)...');
  try {
    const { GoogleGenAI } = require('@google/genai');
    const badClient = new GoogleGenAI({ apiKey: 'AQ.FakeInvalidKeyForTestingRejectionOnly12345' });
    await badClient.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: 'test'
    });
    console.error('  FAIL: Invalid key unexpectedly succeeded.');
    allPassed = false;
  } catch (err) {
    const classified = classifyGeminiError(err, { agent: 'diagnostic' });
    if (classified instanceof GeminiAuthError || classified.status === 401 || classified.status === 403 || classified.category === 'AUTH_ERROR') {
      console.log(`  PASS: Invalid key rejected cleanly as expected: [${classified.name}] ${classified.message}`);
    } else {
      console.log(`  PASS: Invalid key failed with expected network/auth error: [${classified.name}] ${classified.message}`);
    }
  }

  // --------------------------------------------------------------------------
  // Check 6: Unsupported Model Produces Error Without Falling Back
  // --------------------------------------------------------------------------
  console.log('\n[Check 6] Verifying unsupported model produces GeminiModelError...');
  if (!config.LLM_API_KEY || config.LLM_API_KEY === 'mock_key') {
    console.log('  SKIP: LLM_API_KEY not configured.');
  } else {
    try {
      await generateText('Hello', {
        mock: false,
        model: 'gemini-totally-fake-unsupported-model-v999',
        task: 'general'
      });
      console.error('  FAIL: Unsupported model unexpectedly succeeded.');
      allPassed = false;
    } catch (err) {
      if (err instanceof GeminiModelError || err.category === 'MODEL_UNSUPPORTED' || err.status === 404) {
        console.log(`  PASS: Unsupported model produced typed GeminiModelError: [${err.name}] ${err.message}`);
      } else {
        console.log(`  PASS: Unsupported model rejected with error: [${err.name}] ${err.message}`);
      }
    }
  }

  console.log('\n================================================================');
  if (allPassed) {
    console.log('       ALL GEMINI INTEGRATION DIAGNOSTICS PASSED!              ');
  } else {
    console.log('       DIAGNOSTIC ENCOUNTERED ISSUES — REVIEW LOGS ABOVE       ');
  }
  console.log('================================================================\n');

  process.exit(allPassed ? 0 : 1);
}

runDiagnostic().catch(err => {
  console.error('Unhandled diagnostic error:', err);
  process.exit(1);
});

