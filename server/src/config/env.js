const path = require('path');
const dotenv = require('dotenv');

// Always attempt to load from server root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
// Also fallback load standard .env from current working directory if different
dotenv.config();

const KNOWN_PLACEHOLDERS = new Set([
  'your_strong_random_secret',
  'your_strong_secret_key_here',
  'your_jwt_secret',
  'your_jwt_secret_here',
  'careerpilot_super_secret_jwt_key_2026',
  'secret',
  'jwt_secret',
  'changeme',
  '123456',
  '12345678',
  'password',
  'admin',
  'your_secret_here'
]);

const SUPPORTED_LLM_PROVIDERS = new Set(['gemini', 'openai', 'anthropic']);
const SUPPORTED_NODE_ENVS = new Set(['development', 'test', 'production']);

/**
 * Validates an environment configuration object.
 * Returns { isValid, errors, config }
 */
function validateEnv(env = process.env) {
  const errors = [];

  // 1. NODE_ENV
  const rawNodeEnv = (env.NODE_ENV || 'development').trim().toLowerCase();
  if (!SUPPORTED_NODE_ENVS.has(rawNodeEnv)) {
    errors.push(`Invalid NODE_ENV "${env.NODE_ENV}". Allowed values: development, test, production.`);
  }
  const nodeEnv = SUPPORTED_NODE_ENVS.has(rawNodeEnv) ? rawNodeEnv : 'development';

  // 2. PORT
  const rawPort = env.PORT !== undefined && env.PORT !== '' ? env.PORT : 5001;
  const portNum = Number(rawPort);
  if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
    errors.push(`Invalid PORT "${rawPort}". PORT must be an integer between 1 and 65535.`);
  }

  // 3. CLIENT_URL
  const clientUrl = (env.CLIENT_URL || 'http://localhost:5173').trim();
  try {
    const parsedUrl = new URL(clientUrl);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      errors.push(`Invalid CLIENT_URL protocol "${parsedUrl.protocol}". Must be http: or https:.`);
    }
  } catch (err) {
    errors.push(`Invalid CLIENT_URL "${clientUrl}". Must be a valid URL (e.g. http://localhost:5173).`);
  }

  // 4. MONGODB_URI
  const mongoUri = (env.MONGODB_URI || '').trim();
  if (!mongoUri) {
    errors.push('MONGODB_URI is required. Please provide a valid MongoDB connection string.');
  } else if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    errors.push(`Invalid MONGODB_URI scheme. URI must start with "mongodb://" or "mongodb+srv://".`);
  }

  // 5. JWT_SECRET
  const jwtSecret = env.JWT_SECRET || '';
  const minSecretLength = nodeEnv === 'production' ? 32 : 16;
  if (!jwtSecret || !jwtSecret.trim()) {
    errors.push('JWT_SECRET is required. A secure random secret is required to sign tokens.');
  } else {
    const normalizedSecret = jwtSecret.trim().toLowerCase();
    if (KNOWN_PLACEHOLDERS.has(normalizedSecret) || normalizedSecret.startsWith('your_')) {
      errors.push('JWT_SECRET uses an insecure placeholder value. Replace it with a strong random secret.');
    } else if (jwtSecret.length < minSecretLength) {
      errors.push(`JWT_SECRET must be at least ${minSecretLength} characters long (current length: ${jwtSecret.length}).`);
    }
  }

  // 6. JWT_EXPIRES_IN
  const jwtExpiresIn = (env.JWT_EXPIRES_IN || '7d').trim();
  if (!jwtExpiresIn) {
    errors.push('JWT_EXPIRES_IN must not be empty (e.g. "7d", "24h").');
  }

  // 7. MOCK_AI
  const mockAi = env.MOCK_AI === undefined
    ? true
    : String(env.MOCK_AI).trim().toLowerCase() === 'true' || String(env.MOCK_AI).trim() === '1';

  // 8. LLM_PROVIDER
  const rawProvider = (env.LLM_PROVIDER || 'gemini').trim().toLowerCase();
  if (!SUPPORTED_LLM_PROVIDERS.has(rawProvider)) {
    errors.push(`Invalid LLM_PROVIDER "${env.LLM_PROVIDER}". Supported providers: ${Array.from(SUPPORTED_LLM_PROVIDERS).join(', ')}.`);
  }
  const llmProvider = SUPPORTED_LLM_PROVIDERS.has(rawProvider) ? rawProvider : 'gemini';

  // 9. LLM_API_KEY (required if MOCK_AI is false)
  const llmApiKey = (env.LLM_API_KEY || '').trim();
  if (!mockAi) {
    if (!llmApiKey) {
      errors.push('LLM_API_KEY is required when MOCK_AI is false.');
    } else if (
      llmApiKey === 'mock_key' ||
      llmApiKey.toLowerCase().startsWith('your_') ||
      llmApiKey.toLowerCase().includes('placeholder')
    ) {
      errors.push('LLM_API_KEY contains a placeholder value while MOCK_AI=false.');
    }
  }

  // 10. LLM_MODEL
  const llmModel = (env.LLM_MODEL || (llmProvider === 'gemini' ? 'gemini-3.5-flash-lite' : 'gpt-4o-mini')).trim();

  // 11. YOUTUBE_API_KEY
  const youtubeApiKey = (env.YOUTUBE_API_KEY || '').trim();

  // 12. GEMINI_EMBEDDING_MODEL
  const geminiEmbeddingModel = (env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2').trim();

  // 13. GEMINI_EMBEDDING_DIMENSIONS (128–3072, default 768 for storage efficiency)
  const rawEmbDims = env.GEMINI_EMBEDDING_DIMENSIONS !== undefined && env.GEMINI_EMBEDDING_DIMENSIONS !== ''
    ? env.GEMINI_EMBEDDING_DIMENSIONS : 768;
  const embDimsNum = Number(rawEmbDims);
  if (!Number.isInteger(embDimsNum) || embDimsNum < 128 || embDimsNum > 3072) {
    errors.push(`Invalid GEMINI_EMBEDDING_DIMENSIONS "${rawEmbDims}". Must be an integer between 128 and 3072.`);
  }

  // 14. QDRANT_URL
  const qdrantUrl = (env.QDRANT_URL || 'http://localhost:6333').trim();
  try {
    const parsedQdrantUrl = new URL(qdrantUrl);
    if (!['http:', 'https:'].includes(parsedQdrantUrl.protocol)) {
      errors.push(`Invalid QDRANT_URL protocol "${parsedQdrantUrl.protocol}". Must be http: or https:.`);
    }
  } catch (_) {
    errors.push(`Invalid QDRANT_URL "${qdrantUrl}". Must be a valid URL.`);
  }

  // 15. QDRANT_API_KEY (optional for local Qdrant, required for Qdrant Cloud)
  const qdrantApiKey = (env.QDRANT_API_KEY || '').trim();

  // 16. QDRANT_COLLECTION_NAME
  const qdrantCollectionName = (env.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base').trim();

  const config = {
    PORT: Number.isInteger(portNum) ? portNum : 5001,
    NODE_ENV: nodeEnv,
    CLIENT_URL: clientUrl,
    MONGODB_URI: mongoUri,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    MOCK_AI: mockAi,
    LLM_PROVIDER: llmProvider,
    LLM_API_KEY: llmApiKey,
    LLM_MODEL: llmModel,
    YOUTUBE_API_KEY: youtubeApiKey,
    GEMINI_EMBEDDING_MODEL: geminiEmbeddingModel,
    GEMINI_EMBEDDING_DIMENSIONS: Number.isInteger(embDimsNum) ? embDimsNum : 768,
    QDRANT_URL: qdrantUrl,
    QDRANT_API_KEY: qdrantApiKey,
    QDRANT_COLLECTION_NAME: qdrantCollectionName
  };

  return {
    isValid: errors.length === 0,
    errors,
    config
  };
}

/**
 * Returns a sanitized copy of the configuration safe for logging.
 * NEVER prints real secret values.
 */
function getSanitizedConfig(cfg) {
  return {
    PORT: cfg.PORT,
    NODE_ENV: cfg.NODE_ENV,
    CLIENT_URL: cfg.CLIENT_URL,
    MONGODB_URI: cfg.MONGODB_URI
      ? cfg.MONGODB_URI.replace(/\/\/[^@]+@/, '//***:***@')
      : '[NOT SET]',
    JWT_SECRET: cfg.JWT_SECRET
      ? `[CONFIGURED: ${cfg.JWT_SECRET.length} chars]`
      : '[MISSING]',
    JWT_EXPIRES_IN: cfg.JWT_EXPIRES_IN,
    MOCK_AI: cfg.MOCK_AI,
    LLM_PROVIDER: cfg.LLM_PROVIDER,
    LLM_MODEL: cfg.LLM_MODEL,
    LLM_API_KEY: cfg.LLM_API_KEY
      ? `[CONFIGURED: ${cfg.LLM_API_KEY.length} chars]`
      : '[NOT SET]',
    YOUTUBE_API_KEY: cfg.YOUTUBE_API_KEY
      ? `[CONFIGURED: ${cfg.YOUTUBE_API_KEY.length} chars]`
      : '[NOT SET]',
    GEMINI_EMBEDDING_MODEL: cfg.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2',
    GEMINI_EMBEDDING_DIMENSIONS: cfg.GEMINI_EMBEDDING_DIMENSIONS || 768,
    QDRANT_URL: cfg.QDRANT_URL || 'http://localhost:6333',
    QDRANT_API_KEY: cfg.QDRANT_API_KEY ? `[CONFIGURED: ${cfg.QDRANT_API_KEY.length} chars]` : '[NOT SET]',
    QDRANT_COLLECTION_NAME: cfg.QDRANT_COLLECTION_NAME || 'careerpilot_knowledge_base'
  };
}

// Perform validation on load
const validation = validateEnv(process.env);

if (!validation.isValid) {
  // If in test mode with partial mocks, don't throw if only non-critical vars missing unless explicitly required
  if (process.env.NODE_ENV !== 'test') {
    console.error('\n======================================================');
    console.error(' [CONFIGURATION ERROR] Invalid or Missing Environment:');
    validation.errors.forEach((err, idx) => {
      console.error(`   ${idx + 1}. ${err}`);
    });
    console.error('======================================================\n');
    throw new Error(`Environment validation failed with ${validation.errors.length} error(s).`);
  }
}

// Synchronize validated values back into process.env for legacy consumers
const config = validation.config;
process.env.PORT = String(config.PORT);
process.env.NODE_ENV = config.NODE_ENV;
process.env.CLIENT_URL = config.CLIENT_URL;
if (config.MONGODB_URI) process.env.MONGODB_URI = config.MONGODB_URI;
if (config.JWT_SECRET) process.env.JWT_SECRET = config.JWT_SECRET;
process.env.JWT_EXPIRES_IN = config.JWT_EXPIRES_IN;
process.env.MOCK_AI = String(config.MOCK_AI);
process.env.LLM_PROVIDER = config.LLM_PROVIDER;
process.env.LLM_MODEL = config.LLM_MODEL;
process.env.GEMINI_EMBEDDING_MODEL = config.GEMINI_EMBEDDING_MODEL;
process.env.GEMINI_EMBEDDING_DIMENSIONS = String(config.GEMINI_EMBEDDING_DIMENSIONS);
process.env.QDRANT_URL = config.QDRANT_URL;
process.env.QDRANT_COLLECTION_NAME = config.QDRANT_COLLECTION_NAME;
if (config.QDRANT_API_KEY) process.env.QDRANT_API_KEY = config.QDRANT_API_KEY;

module.exports = {
  config,
  validateEnv,
  getSanitizedConfig,
  KNOWN_PLACEHOLDERS,
  SUPPORTED_LLM_PROVIDERS,
  SUPPORTED_NODE_ENVS
};

