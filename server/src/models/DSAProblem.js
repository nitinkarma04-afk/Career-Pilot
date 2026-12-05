const mongoose = require('mongoose');

const exampleSchema = new mongoose.Schema({
  input: String,
  output: String,
  explanation: String
}, { _id: false });

const testCaseSchema = new mongoose.Schema({
  inputArgs: { type: mongoose.Schema.Types.Mixed, required: true },
  expectedOutput: { type: mongoose.Schema.Types.Mixed, required: true },
  displayInput: { type: String, default: '' },
  displayOutput: { type: String, default: '' }
}, { _id: false });

const assessmentQuestionSchema = new mongoose.Schema({
  prompt: { type: String, default: '' },
  codeSnippet: { type: String, default: '' },
  options: [{ type: String }],
  correctOptionIndex: { type: Number, default: 0 },
  explanation: { type: String, default: '' }
}, { _id: false });

const dsaProblemSchema = new mongoose.Schema({
  problemId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  topic: { 
    type: String, 
    enum: [
      'Arrays',
      'Strings',
      'Two Pointers',
      'Sliding Window',
      'Binary Search',
      'Linked List',
      'Stack',
      'Stacks',
      'Queue',
      'Queues',
      'Trees',
      'Graphs',
      'Backtracking',
      'Dynamic Programming'
    ], 
    required: true 
  },
  acceptanceRate: { type: mongoose.Schema.Types.Mixed, default: '65%' },
  sheetTag: { type: String, default: 'Top 250 Placement Sheet' },
  companyTags: [{ type: String }],
  constraints: [{ type: String }],
  hints: [{ type: String }],
  optimalComplexity: { type: String, default: '' },
  leetcodeUrl: { type: String, default: '' },
  gfgUrl: { type: String, default: '' },
  striverUrl: { type: String, default: '' },
  functionName: { type: String, default: 'solve' },
  examples: [exampleSchema],
  starterCode: { type: String, default: '' },
  starterCodeByLang: {
    javascript: { type: String, default: '' },
    python: { type: String, default: '' },
    java: { type: String, default: '' },
    cpp: { type: String, default: '' }
  },
  testCases: [testCaseSchema],
  assessmentQuestion: assessmentQuestionSchema,
  options: [{ type: String }],
  correctOptionIndex: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('DSAProblem', dsaProblemSchema);
