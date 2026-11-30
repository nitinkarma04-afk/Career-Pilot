const express = require('express');
const router = express.Router();
const {
  uploadAndAnalyzeResume,
  getLatestResume,
  getResumeHistory,
  getResumeById,
  reanalyzeResume,
  deleteResume,
  downloadResumeReport,
  generateResumeBullets
} = require('../controllers/resumeController');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadSinglePdf } = require('../middleware/uploadMiddleware');

// All resume operations require authentication
router.use(authMiddleware);

// Upload and analyze PDF resume
router.post('/analyze', uploadSinglePdf('resume'), uploadAndAnalyzeResume);
router.post('/upload', uploadSinglePdf('resume'), uploadAndAnalyzeResume); // Backward compatibility alias

// Get latest analysis
router.get('/', getLatestResume);

// Generate AI resume bullets
router.post('/generate-bullets', generateResumeBullets);

// Get paginated analysis history
router.get('/history', getResumeHistory);

// Specific analysis by ID
router.get('/analysis/:analysisId', getResumeById);
router.post('/analysis/:analysisId/reanalyze', reanalyzeResume);
router.delete('/analysis/:analysisId', deleteResume);
router.get('/analysis/:analysisId/report', downloadResumeReport);

module.exports = router;
