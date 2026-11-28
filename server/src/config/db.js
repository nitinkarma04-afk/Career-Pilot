const mongoose = require('mongoose');
const { config } = require('./env');

let isConnected = false;

/**
 * Establish a single robust MongoDB connection.
 * Throws error or exits process if connection cannot be established.
 */
const connectDB = async () => {
  // If connection is already open (readyState 1) or connecting (readyState 2), return
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = config.MONGODB_URI;

  if (!uri) {
    const errorMsg = 'MongoDB connection failed: MONGODB_URI is not defined in configuration.';
    console.error(`[Database Error] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  // Setup connection event listeners once
  if (!isConnected) {
    mongoose.connection.on('connected', () => {
      console.log(`[Database] MongoDB connection established successfully.`);
    });

    mongoose.connection.on('error', (err) => {
      console.error(`[Database Error] Unexpected MongoDB runtime error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn(`[Database Warning] MongoDB disconnected. Waiting for reconnection...`);
    });

    isConnected = true;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of hanging indefinitely
    });
    return conn;
  } catch (error) {
    console.error('\n======================================================');
    console.error(' [DATABASE CONNECTION ERROR]');
    console.error(` Failed to connect to MongoDB at: ${uri.replace(/\/\/[^@]+@/, '//***:***@')}`);
    console.error(` Error details: ${error.message}`);
    console.error(' Troubleshooting:');
    console.error('   1. Verify your local MongoDB service is running (e.g. net start MongoDB or mongod).');
    console.error('   2. Verify MONGODB_URI in .env is correct and reachable.');
    console.error('======================================================\n');
    throw error;
  }
};

/**
 * Gracefully close the MongoDB connection.
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[Database] MongoDB connection closed gracefully.');
  }
};

module.exports = {
  connectDB,
  disconnectDB
};

