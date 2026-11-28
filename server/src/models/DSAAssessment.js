const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  problemId: String,
  selectedOption: Number,
  isCorrect: Boolean,
  topic: String
}, { _id: false });

const topicBreakdownSchema = new mongoose.Schema({
  topic: String,
  total: Number,
  correct: Number,
  percentage: Number
}, { _id: false });

const dsaAssessmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  correctAnswers: { type: Number, required: true },
  difficulty: { type: String, default: 'Mixed' },
  answers: [answerSchema],
  topicBreakdown: [topicBreakdownSchema],
  weakTopics: [{ type: String }],
  completedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('DSAAssessment', dsaAssessmentSchema);
