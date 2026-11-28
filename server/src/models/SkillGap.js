const mongoose = require('mongoose');

const gapItemSchema = new mongoose.Schema({
  skill: { type: String, required: true },
  currentProficiency: { type: Number, default: 0 },
  requiredProficiency: { type: Number, default: 80 },
  priority: { type: String, enum: ['High', 'Medium', 'Low', 'Strong'], default: 'Medium' },
  category: { type: String, default: 'Technical' }
}, { _id: false });

const skillGapSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetRole: { type: String, required: true },
  matchingSkills: [{ type: String }],
  missingSkills: [{ type: String }],
  gapItems: [gapItemSchema],
  highPriorityGaps: [{ type: String }],
  mediumPriorityGaps: [{ type: String }],
  strongSkills: [{ type: String }],
  analyzedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('SkillGap', skillGapSchema);
