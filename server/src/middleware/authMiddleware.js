const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

/**
 * Authentication Middleware
 * Validates incoming Bearer JWT tokens against the configured JWT_SECRET.
 * Ensures consistent verification and handles expired vs invalid tokens distinctly.
 */
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No authorization token provided'
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Malformed authorization header. Bearer token required.'
      });
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session token has expired. Please log in again.'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid or unauthorized token'
    });
  }
};

module.exports = authMiddleware;
