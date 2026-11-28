const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const mongoose = require('mongoose');

const { config } = require('./config/env');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const jobRoutes = require('./routes/jobRoutes');
const skillRoutes = require('./routes/skillRoutes');
const roadmapRoutes = require('./routes/roadmapRoutes');
const dsaRoutes = require('./routes/dsaRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const mentorRoutes = require('./routes/mentorRoutes');
const courseRoutes = require('./routes/courseRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const documentRoutes = require('./routes/documentRoutes');
const ragRoutes = require('./routes/ragRoutes');

const app = express();

// Trust reverse proxy (e.g. Nginx, Cloudflare, load balancers) for accurate client IP in rate limiting
app.set('trust proxy', 1);

// Disable Express fingerprinting header
app.disable('x-powered-by');

// 1. Security Headers (Helmet)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows client to access uploaded resumes and static assets
    contentSecurityPolicy: config.NODE_ENV === 'production' ? undefined : false // Allow flexible dev tools in local mode
  })
);

// 2. Strict CORS Configuration
const allowedOrigins = [
  config.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173'
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server or test runners)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy violation: origin "${origin}" is not authorized.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// 3. Request Body Parsing with Restrictive Limits (Protects against JSON memory DoS)
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// 4. Serve Uploads Directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 5. API Health Check Endpoint
app.get('/api/health', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: isDbConnected ? 'online' : 'degraded',
    system: 'CareerPilot AI API',
    environment: config.NODE_ENV,
    database: isDbConnected ? 'connected' : 'disconnected',
    mockMode: config.MOCK_AI,
    timestamp: new Date().toISOString()
  });
});

// 6. Registered API Routes
app.use('/api/auth', authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/dsa', dsaRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/rag', ragRoutes);

// 7. 404 Handler for Undefined Endpoints
app.use(notFoundHandler);

// 8. Centralized Global Error Handler
app.use(errorHandler);

module.exports = app;
