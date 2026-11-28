/**
 * Resume Analysis Service
 * Coordinates PDF text extraction, structured entity parsing, ATS scoring,
 * optional job-description matching, AI enrichment, and database persistence.
 */

const crypto = require('crypto');
const Resume = require('../models/Resume');
const StudentProfile = require('../models/StudentProfile');
const { extractTextFromBuffer, parseResumeStructure } = require('./resumeParserService');
const { computeAtsScore } = require('./atsScoringService');
const resumeAgent = require('../ai/agents/resumeAgent');
const { isMockMode } = require('../ai/llmClient');

/**
 * Unified pipeline to parse, score, and enrich resume text
 */
async function runAnalysisPipeline({
  extractedText,
  originalName,
  targetRole,
  jobDescription,
  pageCount,
  wordCount
}) {
  const parsedData = parseResumeStructure(extractedText, originalName);
  parsedData.pageCount = pageCount;
  parsedData.wordCount = wordCount;

  const scoringResult = computeAtsScore(parsedData, targetRole, jobDescription);

  let analysisMethod = 'deterministic_engine';
  let aiEnrichment = null;

  if (isMockMode()) {
    try {
      aiEnrichment = await resumeAgent.analyzeResume(extractedText, targetRole, jobDescription);
      analysisMethod = 'mock';
    } catch (_) {
      // In mock mode, if anything unexpected occurs, use deterministic engine
      analysisMethod = 'deterministic_engine';
    }
  } else {
    // In real mode, call Gemini AI; if it throws, let the error propagate (no silent fake fallback)
    aiEnrichment = await resumeAgent.analyzeResume(extractedText, targetRole, jobDescription);
    analysisMethod = 'ai_enhanced';
  }

  // Calculate explainable blended score if AI result is available
  let finalScore = scoringResult.atsScore;
  let scoringBreakdown = {
    deterministicScore: scoringResult.atsScore,
    aiQualityScore: scoringResult.atsScore,
    finalScore: scoringResult.atsScore,
    formula: '100% Deterministic ATS Engine Rubric'
  };

  if (aiEnrichment && (typeof aiEnrichment.overallScore === 'number' || typeof aiEnrichment.atsScore === 'number')) {
    const rawAiScore = Number(aiEnrichment.overallScore != null ? aiEnrichment.overallScore : aiEnrichment.atsScore);
    const aiQualityScore = Math.min(100, Math.max(0, Math.round(rawAiScore)));
    finalScore = Math.min(100, Math.max(0, Math.round((scoringResult.atsScore * 0.5) + (aiQualityScore * 0.5))));
    scoringBreakdown = {
      deterministicScore: scoringResult.atsScore,
      aiQualityScore,
      finalScore,
      formula: '50% Deterministic Rubric + 50% Gemini Contextual Analysis'
    };
  }

  const finalStrengths = (aiEnrichment?.strengths?.length > 0) ? aiEnrichment.strengths : scoringResult.strengths;
  const finalWeaknesses = (aiEnrichment?.weaknesses?.length > 0) ? aiEnrichment.weaknesses : scoringResult.weaknesses;
  const finalMissingSkills = (aiEnrichment?.missingSkills?.length > 0) ? aiEnrichment.missingSkills : scoringResult.missingSkills;
  const finalFormatting = (aiEnrichment?.formattingSuggestions?.length > 0) ? aiEnrichment.formattingSuggestions : scoringResult.formattingSuggestions;
  const finalKeywords = (aiEnrichment?.keywordSuggestions?.length > 0) ? aiEnrichment.keywordSuggestions : scoringResult.keywordSuggestions;

  const atsAnalysis = aiEnrichment?.atsAnalysis || {
    score: scoringResult.atsScore,
    formattingConcerns: scoringResult.formattingSuggestions,
    sectionCompleteness: parsedData.detectedSections,
    readabilityConcerns: [],
    parsingProblems: []
  };

  const skillsAnalysis = aiEnrichment?.skillsAnalysis || {
    technicalSkills: parsedData.skills,
    softSkills: ['Problem Solving', 'Team Collaboration', 'Technical Communication'],
    missingSkills: scoringResult.missingSkills,
    skillsToHighlight: (parsedData.skills || []).slice(0, 5)
  };

  const experienceAnalysis = aiEnrichment?.experienceAnalysis || {
    qualityRating: scoringResult.atsScore >= 75 ? 'Strong' : 'Moderate',
    responsibilitiesVsAchievements: 'Evaluated against engineering benchmarks; reinforce with quantified metrics.',
    missingMetrics: parsedData.metricCount < 3 ? ['Quantified system scale or latency metrics'] : [],
    suggestions: ['Frame accomplishments using Action Verb + Technical Scope + Result']
  };

  const projectsAnalysis = aiEnrichment?.projectsAnalysis || {
    relevanceRating: 'High',
    techStackVisibility: 'Well demonstrated across project text.',
    individualContributionEvidence: 'Outlined in bullet statements.',
    suggestions: ['Add repository links and production deployment URLs.']
  };

  const educationAnalysis = aiEnrichment?.educationAnalysis || {
    completeness: (parsedData.education && parsedData.education.length > 0) ? 'Complete' : 'Partially detailed',
    certificationRelevance: 'Relevant degree program identified.',
    suggestions: ['Include key coursework and academic honors.']
  };

  const writingAnalysis = aiEnrichment?.writingAnalysis || {
    grammarClarity: 'Clear technical tone.',
    actionVerbQuality: 'Active engineering verbs utilized.',
    vaguePhrases: [],
    suggestions: ['Replace passive verbs with active ownership words.']
  };

  const recommendations = (aiEnrichment?.recommendations?.length > 0)
    ? aiEnrichment.recommendations
    : scoringResult.formattingSuggestions.concat((scoringResult.keywordSuggestions || []).slice(0, 2));

  const prioritizedRecommendations = recommendations.map((rec, idx) => ({
    priority: idx === 0 ? 'high' : (idx === 1 ? 'medium' : 'low'),
    category: idx === 0 ? 'ATS Optimization' : 'Skills & Impact',
    recommendation: rec
  }));

  const bulletImprovements = (aiEnrichment?.rewrittenBulletPoints?.length > 0)
    ? aiEnrichment.rewrittenBulletPoints
    : scoringResult.bulletImprovements;

  let jobMatch = scoringResult.jobMatch;
  if (jobDescription && aiEnrichment?.jobMatch) {
    jobMatch = {
      targetRole: aiEnrichment.jobMatch.targetRole || targetRole,
      jobDescriptionExcerpt: scoringResult.jobMatch?.jobDescriptionExcerpt || jobDescription.slice(0, 300),
      jobMatchScore: (typeof aiEnrichment.jobMatch.jobMatchScore === 'number')
        ? aiEnrichment.jobMatch.jobMatchScore
        : scoringResult.jobMatch?.jobMatchScore,
      matchingSkills: aiEnrichment.jobMatch.matchingSkills || scoringResult.jobMatch?.matchingSkills || [],
      missingSkills: aiEnrichment.jobMatch.missingSkills || scoringResult.jobMatch?.missingSkills || [],
      missingKeywords: scoringResult.jobMatch?.missingKeywords || [],
      summary: aiEnrichment.jobMatch.summary || scoringResult.jobMatch?.summary || ''
    };
  } else if (!jobMatch) {
    jobMatch = {
      targetRole: targetRole || 'Software Development Engineer',
      jobDescriptionExcerpt: '',
      jobMatchScore: null,
      matchingSkills: [],
      missingSkills: [],
      missingKeywords: [],
      summary: `Evaluated against baseline ${targetRole || 'Software Development Engineer'} benchmarks.`
    };
  }

  return {
    parsedData,
    scoringResult,
    finalScore,
    scoringBreakdown,
    finalStrengths,
    finalWeaknesses,
    finalMissingSkills,
    finalFormatting,
    finalKeywords,
    atsAnalysis,
    skillsAnalysis,
    experienceAnalysis,
    projectsAnalysis,
    educationAnalysis,
    writingAnalysis,
    recommendations,
    prioritizedRecommendations,
    bulletImprovements,
    jobMatch,
    analysisMethod
  };
}

/**
 * Process a resume buffer and run end-to-end ATS analysis
 */
const analyzeResumeBuffer = async ({
  buffer,
  originalName = 'resume.pdf',
  userId,
  targetRole = 'Software Development Engineer',
  jobDescription = ''
}) => {
  // 1. Compute SHA-256 hash of the uploaded file for integrity & tracking
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const safeFileName = `resume-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.pdf`;

  // 2. Extract text & page count from PDF
  const { text: extractedText, pageCount, wordCount } = await extractTextFromBuffer(buffer);

  // 3. Run complete analysis pipeline
  const pipeline = await runAnalysisPipeline({
    extractedText,
    originalName,
    targetRole,
    jobDescription,
    pageCount,
    wordCount
  });

  // 4. Persist to MongoDB
  const resumeRecord = await Resume.create({
    userId,
    fileName: safeFileName,
    originalName,
    fileSize: buffer.length,
    fileHash,
    filePath: '',
    parsedText: extractedText,
    status: 'completed',
    pageCount,
    wordCount,
    atsScore: pipeline.finalScore,
    scoringBreakdown: pipeline.scoringBreakdown,
    categoryScores: pipeline.scoringResult.categoryScores,
    parsedData: {
      candidateName: pipeline.parsedData.candidateName,
      email: pipeline.parsedData.email,
      phone: pipeline.parsedData.phone,
      links: pipeline.parsedData.links,
      detectedSections: pipeline.parsedData.detectedSections,
      skills: pipeline.parsedData.skills,
      education: pipeline.parsedData.education,
      metricCount: pipeline.parsedData.metricCount,
      wordCount,
      pageCount
    },
    strengths: pipeline.finalStrengths,
    weaknesses: pipeline.finalWeaknesses,
    missingSkills: pipeline.finalMissingSkills,
    formattingSuggestions: pipeline.finalFormatting,
    keywordSuggestions: pipeline.finalKeywords,
    recommendedKeywords: pipeline.scoringResult.recommendedKeywords,
    bulletImprovements: pipeline.bulletImprovements,
    scoringBreakdown: pipeline.scoringBreakdown,
    atsAnalysis: pipeline.atsAnalysis,
    skillsAnalysis: pipeline.skillsAnalysis,
    experienceAnalysis: pipeline.experienceAnalysis,
    projectsAnalysis: pipeline.projectsAnalysis,
    educationAnalysis: pipeline.educationAnalysis,
    writingAnalysis: pipeline.writingAnalysis,
    recommendations: pipeline.recommendations,
    prioritizedRecommendations: pipeline.prioritizedRecommendations,
    jobMatch: pipeline.jobMatch,
    analysisMethod: pipeline.analysisMethod,
    analyzedAt: new Date()
  });

  return resumeRecord;
};

/**
 * Re-analyze an existing saved resume with a new target role or job description
 */
const reanalyzeExistingResume = async ({
  resumeId,
  userId,
  targetRole,
  jobDescription
}) => {
  const resume = await Resume.findOne({ _id: resumeId, userId });
  if (!resume) {
    const err = new Error('Resume not found or access denied');
    err.status = 404;
    throw err;
  }

  if (!resume.parsedText || resume.parsedText.trim().length < 80) {
    const err = new Error('No readable parsed text found in this saved resume. Please upload your PDF again.');
    err.status = 400;
    throw err;
  }

  const role = targetRole || (resume.jobMatch?.targetRole) || 'Software Development Engineer';
  const jd = jobDescription !== undefined ? jobDescription : (resume.jobMatch?.jobDescriptionExcerpt || '');

  const pipeline = await runAnalysisPipeline({
    extractedText: resume.parsedText,
    originalName: resume.originalName,
    targetRole: role,
    jobDescription: jd,
    pageCount: resume.pageCount || 1,
    wordCount: resume.wordCount || 200
  });

  resume.atsScore = pipeline.finalScore;
  resume.scoringBreakdown = pipeline.scoringBreakdown;
  resume.categoryScores = pipeline.scoringResult.categoryScores;
  resume.strengths = pipeline.finalStrengths;
  resume.weaknesses = pipeline.finalWeaknesses;
  resume.missingSkills = pipeline.finalMissingSkills;
  resume.formattingSuggestions = pipeline.finalFormatting;
  resume.keywordSuggestions = pipeline.finalKeywords;
  resume.recommendedKeywords = pipeline.scoringResult.recommendedKeywords;
  resume.bulletImprovements = pipeline.bulletImprovements;
  resume.atsAnalysis = pipeline.atsAnalysis;
  resume.skillsAnalysis = pipeline.skillsAnalysis;
  resume.experienceAnalysis = pipeline.experienceAnalysis;
  resume.projectsAnalysis = pipeline.projectsAnalysis;
  resume.educationAnalysis = pipeline.educationAnalysis;
  resume.writingAnalysis = pipeline.writingAnalysis;
  resume.recommendations = pipeline.recommendations;
  resume.prioritizedRecommendations = pipeline.prioritizedRecommendations;
  resume.jobMatch = pipeline.jobMatch;
  resume.analysisMethod = pipeline.analysisMethod;
  resume.analyzedAt = new Date();

  await resume.save();
  return resume;
};

module.exports = {
  analyzeResumeBuffer,
  reanalyzeExistingResume,
  runAnalysisPipeline
};
