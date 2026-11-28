const rateLimit = require('express-rate-limit');
const { config } = require('../config/env');

/**
 * Rate Limiter for Authentication Endpoints (Register, Login)
 * Prevents brute-force attacks and credential stuffing.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 authentication requests per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => (process.env.NODE_ENV || config.NODE_ENV) === 'test', // Skip rate limiting during test executions
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.'
  }
});

module.exports = {
  authRateLimiter
};

