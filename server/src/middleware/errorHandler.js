const { config } = require('../config/env');

/**
 * 404 Handler for undefined API routes
 */
const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl} - Route not found.`
  });
};

/**
 * Centralized Error Handling Middleware
 * Guarantees consistent JSON structure, proper HTTP status codes,
 * and sanitized production error responses.
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Internal Server Error';

  // Handle specific Mongoose / MongoDB errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors || {}).map(e => e.message);
    message = details.length > 0 ? details.join(', ') : 'Validation failed';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid format for parameter: ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${field} already exists.`;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session token has expired. Please sign in again.';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload too large. Please reduce payload size.';
  } else if (err instanceof SyntaxError && (err.status === 400 || 'body' in err)) {
    statusCode = 400;
    message = 'Malformed JSON in request payload. Please verify syntax.';
  } else if (err.isGeminiError) {
    statusCode = err.status || 502;
    message = err.message;
  }

  // Safe logging: log error message without dumping headers with authorization or passwords
  if (config.NODE_ENV !== 'test') {
    console.error(`[API Error] [${req.method} ${req.originalUrl}] Status ${statusCode}:`, err.message || err);
    if (config.NODE_ENV === 'development' && err.stack) {
      console.error(err.stack);
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(config.NODE_ENV === 'development' ? { stack: err.stack } : {})
  });
};

errorHandler.errorHandler = errorHandler;
errorHandler.notFoundHandler = notFoundHandler;

module.exports = errorHandler;
