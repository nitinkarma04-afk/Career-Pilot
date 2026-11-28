const mongoose = require('mongoose');

const interviewQuestionSchema = new mongoose.Schema({
  questionId: String,
  question: String,
  expectedConcepts: [String],
  studentAnswer: { type: String, default: '' },
  score: { type: Number, default: 0 },
  feedback: { type: String, default: '' }
}, { _id: false });

const interviewSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetRole: { type: String, default: 'Software Development Engineer' },
  type: { type: String, enum: ['Technical', 'Behavioral', 'Mixed'], default: 'Technical' },
  difficulty: { type: String, enum: ['Entry', 'Mid', 'Senior'], default: 'Entry' },
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  questions: [interviewQuestionSchema],
  technicalScore: { type: Number, default: 0 },
  communicationScore: { type: Number, default: 0 },
  overallScore: { type: Number, default: 0 },
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  improvementSuggestions: [{ type: String }],
  completedAt: Date
}, { timestamps: true });

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
