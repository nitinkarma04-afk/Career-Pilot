const { config, getSanitizedConfig } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const { ensureProblemsSeeded } = require('./controllers/dsaController');

let server = null;

/**
 * Graceful termination handler
 */
const shutdown = async (signal) => {
  console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
  if (server) {
    server.close(async () => {
      console.log('[Server] HTTP listener closed.');
      try {
        await disconnectDB();
        console.log('[Server] Graceful shutdown complete.');
        process.exit(0);
      } catch (err) {
        console.error('[Server] Error while closing database connection:', err.message);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', (err) => {
  console.error('\n[FATAL] Uncaught Exception encountered:');
  console.error(err.message || err);
  if (config.NODE_ENV === 'development' && err.stack) {
    console.error(err.stack);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('\n[FATAL] Unhandled Promise Rejection:');
  console.error(reason);
  process.exit(1);
});

/**
 * Initialize backend server
 */
const startServer = async () => {
  try {
    console.log('[Startup] Validating environment configuration...');
    const sanitized = getSanitizedConfig(config);
    console.log('[Startup] Environment loaded successfully:');
    console.log(`  - Environment : ${sanitized.NODE_ENV}`);
    console.log(`  - Port        : ${sanitized.PORT}`);
    console.log(`  - Client URL  : ${sanitized.CLIENT_URL}`);
    console.log(`  - Database    : ${sanitized.MONGODB_URI}`);
    console.log(`  - JWT Secret  : ${sanitized.JWT_SECRET}`);
    console.log(`  - Token Expiry: ${sanitized.JWT_EXPIRES_IN}`);
    console.log(`  - Mock AI     : ${sanitized.MOCK_AI}`);
    console.log(`  - LLM Provider: ${sanitized.LLM_PROVIDER} (${sanitized.LLM_MODEL})`);

    console.log('\n[Database] Connecting to MongoDB...');
    await connectDB();
    await ensureProblemsSeeded();
    console.log('[Startup] DSA problem bank verified.');

    server = app.listen(config.PORT, () => {
      console.log(`\n======================================================`);
      console.log(` CareerPilot AI Backend running on http://localhost:${config.PORT}`);
      console.log(` Ready to accept client requests from ${config.CLIENT_URL}`);
      console.log(`======================================================\n`);
    });
  } catch (error) {
    console.error('\n[FATAL] Server initialization failed:');
    console.error(error.message);
    process.exit(1);
  }
};

startServer();
