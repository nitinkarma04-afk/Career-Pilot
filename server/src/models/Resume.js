const mongoose = require('mongoose');

const categoryScoreSchema = new mongoose.Schema({
  category: { type: String, required: true },
  weight: { type: Number, required: true },
  score: { type: Number, required: true },
  maxScore: { type: Number, required: true },
  explanation: { type: String, default: '' },
  evidence: [{ type: String }],
  recommendations: [{ type: String }]
}, { _id: false });

const recommendedKeywordSchema = new mongoose.Schema({
  keyword: { type: String, required: true },
  category: { type: String, default: 'General' },
  inResume: { type: Boolean, default: false },
  recommendation: { type: String, default: '' }
}, { _id: false });

const bulletImprovementSchema = new mongoose.Schema({
  originalText: { type: String, required: true },
  weakness: { type: String, default: '' },
  suggestedRewrite: { type: String, required: true },
  reason: { type: String, default: '' }
}, { _id: false });

const scoringBreakdownSchema = new mongoose.Schema({
  deterministicScore: { type: Number, default: 0 },
  aiQualityScore: { type: Number, default: 0 },
  finalScore: { type: Number, default: 0 },
  formula: { type: String, default: '' }
}, { _id: false });

const atsAnalysisSchema = new mongoose.Schema({
  score: { type: Number, default: 0 },
  formattingConcerns: [{ type: String }],
  sectionCompleteness: [{ type: String }],
  readabilityConcerns: [{ type: String }],
  parsingProblems: [{ type: String }]
}, { _id: false });

const skillsAnalysisSchema = new mongoose.Schema({
  technicalSkills: [{ type: String }],
  softSkills: [{ type: String }],
  missingSkills: [{ type: String }],
  skillsToHighlight: [{ type: String }]
}, { _id: false });

const experienceAnalysisSchema = new mongoose.Schema({
  qualityRating: { type: String, default: '' },
  responsibilitiesVsAchievements: { type: String, default: '' },
  missingMetrics: [{ type: String }],
  suggestions: [{ type: String }]
}, { _id: false });

const projectsAnalysisSchema = new mongoose.Schema({
  relevanceRating: { type: String, default: '' },
  techStackVisibility: { type: String, default: '' },
  individualContributionEvidence: { type: String, default: '' },
  suggestions: [{ type: String }]
}, { _id: false });

const educationAnalysisSchema = new mongoose.Schema({
  completeness: { type: String, default: '' },
  certificationRelevance: { type: String, default: '' },
  missingDetails: [{ type: String }],
  suggestions: [{ type: String }]
}, { _id: false });

const writingAnalysisSchema = new mongoose.Schema({
  grammarClarity: { type: String, default: '' },
  actionVerbQuality: { type: String, default: '' },
  vaguePhrases: [{ type: String }],
  suggestions: [{ type: String }]
}, { _id: false });

const recommendationItemSchema = new mongoose.Schema({
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  category: { type: String, default: 'General' },
  recommendation: { type: String, required: true }
}, { _id: false });

const resumeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fileName: { type: String, required: true },
  originalName: { type: String, required: true },
  fileSize: { type: Number, default: 0 },
  fileHash: { type: String, default: '' },
  filePath: { type: String, default: '' },
  parsedText: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'completed'
  },
  errorMessage: { type: String, default: '' },
  pageCount: { type: Number, default: 1 },
  wordCount: { type: Number, default: 0 },
  atsScore: { type: Number, default: 0 },
  categoryScores: [categoryScoreSchema],
  parsedData: {
    candidateName: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    links: [{
      label: { type: String },
      url: { type: String }
    }],
    detectedSections: [{ type: String }],
    skills: [{ type: String }],
    education: [{
      degree: { type: String },
      institution: { type: String },
      year: { type: String }
    }],
    metricCount: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    pageCount: { type: Number, default: 1 }
  },
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  missingSkills: [{ type: String }],
  formattingSuggestions: [{ type: String }],
  keywordSuggestions: [{ type: String }],
  recommendedKeywords: [recommendedKeywordSchema],
  bulletImprovements: [bulletImprovementSchema],
  improvementSuggestions: [{ type: String }],
  scoringBreakdown: { type: scoringBreakdownSchema, default: () => ({}) },
  atsAnalysis: { type: atsAnalysisSchema, default: () => ({}) },
  skillsAnalysis: { type: skillsAnalysisSchema, default: () => ({}) },
  experienceAnalysis: { type: experienceAnalysisSchema, default: () => ({}) },
  projectsAnalysis: { type: projectsAnalysisSchema, default: () => ({}) },
  educationAnalysis: { type: educationAnalysisSchema, default: () => ({}) },
  writingAnalysis: { type: writingAnalysisSchema, default: () => ({}) },
  recommendations: [{ type: String }],
  prioritizedRecommendations: [recommendationItemSchema],
  jobMatch: {
    targetRole: { type: String, default: '' },
    jobDescriptionExcerpt: { type: String, default: '' },
    jobMatchScore: { type: Number },
    matchingSkills: [{ type: String }],
    missingSkills: [{ type: String }],
    missingKeywords: [{ type: String }],
    summary: { type: String, default: '' }
  },
  analysisMethod: {
    type: String,
    enum: ['deterministic_engine', 'ai_enhanced', 'mock'],
    default: 'deterministic_engine'
  },
  analyzedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Compound index for fast user analysis history sorting
resumeSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
