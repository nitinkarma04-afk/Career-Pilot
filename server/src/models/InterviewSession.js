const mongoose = require('mongoose');

const interviewQuestionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    question: { type: String, required: true },
    questionCategory: { type: String, default: 'Technical' },
    expectedConcepts: [{ type: String }],
    studentAnswer: { type: String, default: '' },
    codeSubmitted: { type: String, default: '' },
    language: { type: String, default: 'java' },
    executionSummary: { type: String, default: '' },
    score: { type: Number, default: 0 },
    feedback: { type: String, default: '' },
    idealAnswer: { type: String, default: '' },
    missedConcepts: [{ type: String }]
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetRole: { type: String, default: 'MERN Stack Developer' },
    companyMode: { type: String, default: 'TCS NQT / Digital / Prime' },
    experience: { type: String, default: 'Fresher' },
    type: {
      type: String,
      enum: [
        'Full Placement Loop',
        'Project & Architecture',
        'DSA Coding',
        'Core CS & Behavioral',
        'Technical',
        'Project-Based',
        'HR / Behavioral',
        'Behavioral',
        'Mixed'
      ],
      default: 'Full Placement Loop'
    },
    languageMode: {
      type: String,
      enum: ['English', 'Hinglish'],
      default: 'English'
    },
    difficulty: {
      type: String,
      enum: ['Entry', 'Mid', 'Senior', 'Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    durationMinutes: { type: Number, default: 15 },
    maxTurns: { type: Number, default: 5 },
    codingProblem: {
      problemId: String,
      title: String,
      difficulty: String,
      topic: String,
      statement: String,
      examples: [mongoose.Schema.Types.Mixed],
      constraints: [{ type: String }],
      optimalComplexity: String,
      starterCodeByLang: mongoose.Schema.Types.Mixed,
      testCases: [mongoose.Schema.Types.Mixed]
    },
    questions: [interviewQuestionSchema],
    technicalScore: { type: Number, default: 0 },
    communicationScore: { type: Number, default: 0 },
    problemSolvingScore: { type: Number, default: 0 },
    codeQualityScore: { type: Number, default: 0 },
    projectDepthScore: { type: Number, default: 0 },
    overallScore: { type: Number, default: 0 },
    hiringVerdict: {
      type: String,
      enum: ['Strong Hire', 'Hire', 'Lean Hire', 'Needs Prep', ''],
      default: ''
    },
    executiveSummary: { type: String, default: '' },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    improvementSuggestions: [{ type: String }],
    roadmapSyncTopics: [{ type: String }],
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    completedAt: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
