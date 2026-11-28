/**
 * Resume Controller
 * Thin HTTP request handlers for resume upload, analysis, history, re-analysis, deletion, and reports.
 */

const Resume = require('../models/Resume');
const StudentProfile = require('../models/StudentProfile');
const { analyzeResumeBuffer, reanalyzeExistingResume } = require('../services/resumeAnalysisService');
const { generateTextReport } = require('../services/resumeReportService');
const { isValidPdfBuffer } = require('../services/resumeParserService');

/**
 * Upload and analyze a PDF resume
 * POST /api/resume/analyze (also aliased by POST /api/resume/upload)
 */
const uploadAndAnalyzeResume = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'No PDF resume file provided. Please upload a valid PDF document.'
      });
    }

    // Verify PDF header magic bytes (%PDF-)
    if (!isValidPdfBuffer(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file content: Uploaded file is not a valid PDF document.'
      });
    }

    // Resolve target role from request body or student profile
    let targetRole = (req.body.targetRole || '').trim();
    if (!targetRole) {
      const profile = await StudentProfile.findOne({ userId: req.user.userId });
      targetRole = profile?.targetRole || 'Software Development Engineer';
    }

    const jobDescription = (req.body.jobDescription || '').trim();

    // Perform analysis
    const resumeRecord = await analyzeResumeBuffer({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      userId: req.user.userId,
      targetRole,
      jobDescription
    });

    res.status(201).json({
      success: true,
      message: 'Resume analyzed successfully',
      resume: resumeRecord
    });
  } catch (error) {
    if (error.code === 'INSUFFICIENT_TEXT' || error.code === 'PASSWORD_PROTECTED' || error.code === 'CORRUPT_PDF') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    next(error);
  }
};

/**
 * Get the latest resume analysis for the authenticated user
 * GET /api/resume
 */
const getLatestResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ userId: req.user.userId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      resume: resume || null
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get paginated resume history for the authenticated user
 * GET /api/resume/history?page=1&limit=10
 */
const getResumeHistory = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      Resume.countDocuments({ userId: req.user.userId }),
      Resume.find({ userId: req.user.userId })
        .select('_id fileName originalName atsScore categoryScores strengths missingSkills jobMatch status analysisMethod analyzedAt createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    res.json({
      success: true,
      history: items,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a specific resume analysis by ID (strictly verified ownership)
 * GET /api/resume/analysis/:analysisId
 */
const getResumeById = async (req, res, next) => {
  try {
    const { analysisId } = req.params;
    const resume = await Resume.findOne({ _id: analysisId, userId: req.user.userId });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume analysis not found or access denied.'
      });
    }

    res.json({
      success: true,
      resume
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Re-analyze an existing resume with new job description or target role
 * POST /api/resume/analysis/:analysisId/reanalyze
 */
const reanalyzeResume = async (req, res, next) => {
  try {
    const { analysisId } = req.params;
    const { targetRole, jobDescription } = req.body;

    const updatedResume = await reanalyzeExistingResume({
      resumeId: analysisId,
      userId: req.user.userId,
      targetRole,
      jobDescription
    });

    res.json({
      success: true,
      message: 'Resume re-analyzed successfully',
      resume: updatedResume
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};

/**
 * Delete a resume analysis (strictly verified ownership)
 * DELETE /api/resume/analysis/:analysisId
 */
const deleteResume = async (req, res, next) => {
  try {
    const { analysisId } = req.params;
    const deleted = await Resume.findOneAndDelete({ _id: analysisId, userId: req.user.userId });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Resume analysis not found or access denied.'
      });
    }

    res.json({
      success: true,
      message: 'Resume analysis deleted successfully',
      deletedId: analysisId
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Download ATS audit report
 * GET /api/resume/analysis/:analysisId/report
 */
const downloadResumeReport = async (req, res, next) => {
  try {
    const { analysisId } = req.params;
    const resume = await Resume.findOne({ _id: analysisId, userId: req.user.userId });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume analysis not found or access denied.'
      });
    }

    const reportContent = generateTextReport(resume);
    const safeBaseName = (resume.originalName || 'resume').replace(/[^a-zA-Z0-9_-]/g, '_');
    const downloadFilename = `CareerPilot_Audit_${safeBaseName}.txt`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFilename}"`);
    return res.send(reportContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadAndAnalyzeResume,
  getLatestResume,
  getResumeHistory,
  getResumeById,
  reanalyzeResume,
  deleteResume,
  downloadResumeReport
};
