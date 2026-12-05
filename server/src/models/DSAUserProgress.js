const mongoose = require('mongoose');

const dsaUserProgressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  problemId: { type: String, required: true },
  status: { type: String, enum: ['Todo', 'Attempted', 'Solved'], default: 'Todo' },
  bookmarked: { type: Boolean, default: false },
  lastLanguage: { type: String, enum: ['javascript', 'python', 'java', 'cpp'], default: 'javascript' },
  savedCodeByLang: {
    javascript: { type: String, default: '' },
    python: { type: String, default: '' },
    java: { type: String, default: '' },
    cpp: { type: String, default: '' }
  },
  submissionsCount: { type: Number, default: 0 },
  lastRuntimeMs: { type: Number, default: 0 },
  solvedAt: { type: Date }
}, { timestamps: true });

dsaUserProgressSchema.index({ userId: 1, problemId: 1 }, { unique: true });

module.exports = mongoose.model('DSAUserProgress', dsaUserProgressSchema);
