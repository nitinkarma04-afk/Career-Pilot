const mongoose = require('mongoose');

const exampleSchema = new mongoose.Schema({
  input: String,
  output: String,
  explanation: String
}, { _id: false });

const dsaProblemSchema = new mongoose.Schema({
  problemId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  topic: { 
    type: String, 
    enum: ['Arrays', 'Strings', 'Linked List', 'Stack', 'Queue', 'Trees', 'Graphs', 'Dynamic Programming'], 
    required: true 
  },
  examples: [exampleSchema],
  starterCode: { type: String, default: '' },
  options: [{ type: String }],
  correctOptionIndex: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('DSAProblem', dsaProblemSchema);
