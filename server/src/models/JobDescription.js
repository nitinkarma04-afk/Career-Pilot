const mongoose = require('mongoose');

const jobDescriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  company: { type: String, default: 'Tech Target Co.' },
  jobTitle: { type: String, required: true },
  description: { type: String, required: true },
  requiredSkills: [{ type: String }],
  preferredSkills: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('JobDescription', jobDescriptionSchema);
