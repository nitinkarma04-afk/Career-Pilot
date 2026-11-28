process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');

const { calculateReadinessScore } = require('../src/services/readinessScoreService');
const { analyzeSkillGap } = require('../src/services/skillGapService');
const { generateDefaultRoadmap } = require('../src/services/roadmapService');
const { processDSAFeedback } = require('../src/services/dsaFeedbackService');

test('Readiness Score Service - Weighted Formula Calculation', () => {
  const result = calculateReadinessScore({
    resumeScore: 76,      // 76 * 0.20 = 15.2
    skillScore: 70,       // 70 * 0.30 = 21.0
    dsaScore: 54,         // 54 * 0.20 = 10.8
    interviewScore: 76,   // 76 * 0.20 = 15.2
    roadmapScore: 35      // 35 * 0.10 = 3.5
  });

  // Total = 15.2 + 21.0 + 10.8 + 15.2 + 3.5 = 65.7 -> Rounded = 66
  assert.equal(result.totalScore, 66);
  assert.equal(result.breakdown.resume.contribution, 15);
  assert.equal(result.breakdown.skills.contribution, 21);
});

test('Skill Gap Engine - Priority Sorting', () => {
  const studentSkills = [
    { name: 'React', proficiencyLevel: 80 },
    { name: 'JavaScript', proficiencyLevel: 85 },
    { name: 'SQL', proficiencyLevel: 45 }
  ];
  const targetJob = {
    requiredSkills: ['React', 'JavaScript', 'SQL', 'DSA'],
    preferredSkills: ['Docker']
  };

  const gapResult = analyzeSkillGap(studentSkills, targetJob);

  assert.ok(gapResult.strongSkills.includes('React'));
  assert.ok(gapResult.strongSkills.includes('JavaScript'));
  assert.ok(gapResult.highPriorityGaps.includes('DSA'));
  assert.ok(gapResult.highPriorityGaps.includes('Docker'));
  assert.ok(gapResult.mediumPriorityGaps.includes('SQL'));
});

test('Roadmap Service - Default Template Structure', () => {
  const roadmap = generateDefaultRoadmap('Software Development Engineer', ['SQL', 'Docker']);
  assert.equal(roadmap.weeks.length, 3);
  assert.equal(roadmap.weeks[0].weekNumber, 1);
  assert.ok(roadmap.weeks[0].tasks.length >= 2);
});

test('DSA Feedback Loop - Weak Topic Roadmap Injection', () => {
  const mockAssessment = {
    topicBreakdown: [
      { topic: 'Arrays', percentage: 85 },
      { topic: 'Trees', percentage: 40 },
      { topic: 'Dynamic Programming', percentage: 25 }
    ]
  };
  const mockRoadmap = generateDefaultRoadmap('SDE', ['Docker']);

  const feedback = processDSAFeedback(mockAssessment, mockRoadmap);

  assert.equal(feedback.weakTopics.length, 2);
  assert.ok(feedback.weakTopics.includes('Trees'));
  assert.ok(feedback.weakTopics.includes('Dynamic Programming'));
});

// Run Courses Module Suite
require('./courses.test');

// Run Resume Module Suite
require('./resume.test');
require('./resumeIntegration.test');

// Run Auth & Onboarding Module Suite
require('./authAndOnboarding.test');
require('./userIsolation.test');

// Run Phase 1: Environment, Security & Database Foundation Suite
require('./phase1SecurityAndEnv.test');

// Run Phase 2: Gemini AI Integration Suite
require('./phase2GeminiIntegration.test');

// Run Phase 3: AI Resume Analyzer Suite
require('./phase3ResumeAnalyzer.test');

// Run Phase 4 Step 2: Document Ingestion Suite
require('./phase4DocumentIngestion.test');

// Run Phase 4 Step 3: Text Chunking Suite
require('./phase4TextChunking.test');

// Run Phase 4 Step 4: Embedding Generation Suite
require('./phase4Embedding.test');

// Run Phase 4 Step 5: Qdrant Vector Database Integration Suite
require('./phase4Qdrant.test');

// Run Phase 4 Step 6: Semantic Retrieval & Complete RAG Pipeline Suite
require('./phase4RAG.test');



