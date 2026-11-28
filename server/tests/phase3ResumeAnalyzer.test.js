process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  isValidPdfBuffer,
  extractTextFromBuffer,
  parseResumeStructure
} = require('../src/services/resumeParserService');
const { computeAtsScore } = require('../src/services/atsScoringService');
const { generateTextReport } = require('../src/services/resumeReportService');
const { runAnalysisPipeline } = require('../src/services/resumeAnalysisService');
const { generateJSON, isMockMode } = require('../src/ai/llmClient');
const resumeController = require('../src/controllers/resumeController');
const Resume = require('../src/models/Resume');

// Helper to build a valid text-based PDF in-memory
const createTestPdfBuffer = (textLines) => {
  const contentStream = textLines
    .map((line, idx) => `${idx === 0 ? '50 750 Td' : '0 -24 Td'} (${line.replace(/[()\\]/g, '')}) Tj`)
    .join('\n');
  const streamBody = `BT\n/F1 12 Tf\n${contentStream}\nET`;
  const streamLen = Buffer.byteLength(streamBody);

  const pdf = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/Resources <<
/Font <<
/F1 <<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
>>
>>
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj
4 0 obj
<<
/Length ${streamLen}
>>
stream
${streamBody}
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000261 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
450
%%EOF`;
  return Buffer.from(pdf);
};

const sampleResumeText = `
Alex Sharma
Email: alex.sharma@example.com | Phone: +1-555-0199
GitHub: https://github.com/alexsharma | LinkedIn: https://linkedin.com/in/alexsharma

SUMMARY
Results-driven Software Engineer with 2+ years of experience developing scalable web applications. Proficient in React, Node.js, TypeScript, and MongoDB.

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, SQL
Frontend: React, Redux, HTML5, CSS3, Tailwind CSS
Backend: Node.js, Express, REST APIs, GraphQL
Databases & Tools: MongoDB, PostgreSQL, Git, Docker, Jest

WORK EXPERIENCE
Full Stack Developer | Tech Innovations Inc. | June 2023 - Present
- Architected and built high-performance microservices using Node.js and Express, handling over 250,000 daily API requests.
- Developed dynamic responsive frontends with React and TypeScript, boosting page engagement by 32%.
- Optimized MongoDB database queries and indexes, reducing average query response latency by 45%.
- Implemented automated CI/CD pipeline tests with Jest, increasing test coverage from 60% to 88%.

Software Engineering Intern | CloudScale Systems | Jan 2023 - May 2023
- Assisted with building features in React for customer analytics dashboard.
- Integrated third-party payment gateways and webhook handling using Node.js.
- Authored technical documentation and participated in daily agile scrums.

PROJECTS
CareerPilot AI — Career Readiness Platform
- Engineered full stack application with React, TypeScript, Node.js, and MongoDB.
- Implemented real-time ATS resume scoring and interactive roadmap generators.
- Deployed scalable backend services on cloud container infrastructure.

EDUCATION
Bachelor of Technology in Computer Science & Engineering
Apex Institute of Technology | 2019 - 2023 | GPA: 3.8 / 4.0
`;

test('Phase 3 - PDF Buffer Validation & Magic Bytes', () => {
  const validBuffer = Buffer.from('%PDF-1.7 sample content');
  assert.equal(isValidPdfBuffer(validBuffer), true);

  const invalidBuffer = Buffer.from('NOT A PDF FILE');
  assert.equal(isValidPdfBuffer(invalidBuffer), false);

  assert.equal(isValidPdfBuffer(null), false);
  assert.equal(isValidPdfBuffer(Buffer.alloc(0)), false);
});

test('Phase 3 - Scanned / Empty PDF Detection with INSUFFICIENT_TEXT', async () => {
  const tinyPdfBuf = createTestPdfBuffer(['Hi']);
  await assert.rejects(
    async () => {
      await extractTextFromBuffer(tinyPdfBuf);
    },
    (err) => {
      assert.equal(err.code, 'INSUFFICIENT_TEXT');
      assert.ok(err.message.includes('scanned image') || err.message.includes('insufficient extractable text'));
      return true;
    }
  );
});

test('Phase 3 - Corrupted PDF Detection with CORRUPT_PDF', async () => {
  const corruptBuffer = Buffer.from('%PDF-1.4 [corrupted bytes that fail pdf-parse]');
  try {
    await extractTextFromBuffer(corruptBuffer);
    assert.fail('Should have thrown CORRUPT_PDF error');
  } catch (err) {
    assert.ok(err.code === 'CORRUPT_PDF' || err.code === 'INSUFFICIENT_TEXT');
  }
});

test('Phase 3 - Resume Structural Parsing', () => {
  const parsed = parseResumeStructure(sampleResumeText, 'Alex_Sharma_Resume.pdf');
  assert.equal(parsed.candidateName, 'Alex Sharma');
  assert.equal(parsed.email, 'alex.sharma@example.com');
  assert.ok(parsed.skills.includes('React'));
  assert.ok(parsed.skills.includes('Node.js'));
  assert.ok(parsed.skills.includes('TypeScript'));
  assert.ok(parsed.skills.includes('MongoDB'));
  assert.ok(parsed.metricCount >= 3);
  assert.ok(parsed.detectedSections.includes('experience'));
  assert.ok(parsed.detectedSections.includes('education'));
  assert.ok(parsed.detectedSections.includes('skills'));
});

test('Phase 3 - Deterministic 7-Category ATS Scoring', () => {
  const parsed = parseResumeStructure(sampleResumeText, 'Alex_Sharma_Resume.pdf');
  const scoring = computeAtsScore(parsed, 'Software Development Engineer');

  assert.ok(scoring.atsScore >= 60 && scoring.atsScore <= 100);
  assert.equal(scoring.categoryScores.length, 7);
  assert.ok(scoring.strengths.length > 0);
  assert.ok(Array.isArray(scoring.weaknesses));
  assert.ok(Array.isArray(scoring.recommendedKeywords));
  assert.ok(Array.isArray(scoring.bulletImprovements));
});

test('Phase 3 - Dual-Mode Gemini Client Schema (Mode A: General without JD)', async () => {
  const mockResult = await generateJSON(sampleResumeText, {
    task: 'resume_analysis',
    agent: 'resume_agent',
    resumeText: sampleResumeText,
    targetRole: 'Software Development Engineer',
    requiredFields: ['atsScore', 'strengths', 'weaknesses']
  });

  // Verify full 9-section JSON schema
  assert.ok(typeof mockResult.overallScore === 'number');
  assert.ok(mockResult.overallScore >= 0 && mockResult.overallScore <= 100);
  assert.ok(typeof mockResult.atsScore === 'number');
  assert.ok(typeof mockResult.explanation === 'string');
  assert.ok(Array.isArray(mockResult.strengths) && mockResult.strengths.length > 0);
  assert.ok(Array.isArray(mockResult.weaknesses));
  assert.ok(Array.isArray(mockResult.missingSkills));
  assert.ok(Array.isArray(mockResult.formattingSuggestions));
  assert.ok(Array.isArray(mockResult.keywordSuggestions));

  // atsAnalysis
  assert.ok(mockResult.atsAnalysis && typeof mockResult.atsAnalysis.score === 'number');
  assert.ok(Array.isArray(mockResult.atsAnalysis.formattingConcerns));
  assert.ok(Array.isArray(mockResult.atsAnalysis.sectionCompleteness));

  // skillsAnalysis
  assert.ok(mockResult.skillsAnalysis);
  assert.ok(Array.isArray(mockResult.skillsAnalysis.technicalSkills));
  assert.ok(Array.isArray(mockResult.skillsAnalysis.softSkills));

  // experienceAnalysis
  assert.ok(mockResult.experienceAnalysis);
  assert.ok(typeof mockResult.experienceAnalysis.qualityRating === 'string');
  assert.ok(Array.isArray(mockResult.experienceAnalysis.suggestions));

  // projectsAnalysis
  assert.ok(mockResult.projectsAnalysis);
  assert.ok(typeof mockResult.projectsAnalysis.relevanceRating === 'string');

  // educationAnalysis
  assert.ok(mockResult.educationAnalysis);
  assert.ok(typeof mockResult.educationAnalysis.completeness === 'string');

  // writingAnalysis
  assert.ok(mockResult.writingAnalysis);
  assert.ok(typeof mockResult.writingAnalysis.grammarClarity === 'string');
  assert.ok(typeof mockResult.writingAnalysis.actionVerbQuality === 'string');

  // recommendations & rewrittenBulletPoints
  assert.ok(Array.isArray(mockResult.recommendations) && mockResult.recommendations.length > 0);
  assert.ok(Array.isArray(mockResult.rewrittenBulletPoints) && mockResult.rewrittenBulletPoints.length > 0);
  const firstBullet = mockResult.rewrittenBulletPoints[0];
  assert.ok(firstBullet.originalText);
  assert.ok(firstBullet.suggestedRewrite);
  assert.ok(firstBullet.reason);
});

test('Phase 3 - Dual-Mode Gemini Client Schema (Mode B: With JD Match)', async () => {
  const targetJobDescription = 'Seeking a Full Stack Engineer proficient in React, Node.js, TypeScript, AWS, and Docker containerization.';
  const mockResult = await generateJSON(sampleResumeText, {
    task: 'resume_analysis',
    agent: 'resume_agent',
    resumeText: sampleResumeText,
    targetRole: 'Full Stack Developer',
    jobDescription: targetJobDescription,
    requiredFields: ['atsScore', 'strengths', 'weaknesses']
  });

  assert.ok(mockResult.jobMatch);
  assert.ok(typeof mockResult.jobMatch.jobMatchScore === 'number');
  assert.ok(mockResult.jobMatch.jobMatchScore >= 0 && mockResult.jobMatch.jobMatchScore <= 100);
  assert.ok(Array.isArray(mockResult.jobMatch.matchingSkills));
  assert.ok(Array.isArray(mockResult.jobMatch.missingSkills));
  assert.ok(typeof mockResult.jobMatch.summary === 'string');
});

test('Phase 3 - Full Analysis Pipeline Execution & Score Blending', async () => {
  const pipeline = await runAnalysisPipeline({
    extractedText: sampleResumeText,
    originalName: 'Alex_Sharma_Resume.pdf',
    targetRole: 'Software Development Engineer',
    jobDescription: 'Looking for React and Node.js expertise with Docker.',
    pageCount: 1,
    wordCount: 220
  });

  assert.ok(pipeline.finalScore >= 0 && pipeline.finalScore <= 100);
  assert.ok(pipeline.scoringBreakdown);
  assert.equal(pipeline.scoringBreakdown.finalScore, pipeline.finalScore);
  assert.ok(pipeline.scoringBreakdown.formula.includes('Rubric'));
  assert.ok(pipeline.atsAnalysis);
  assert.ok(pipeline.skillsAnalysis);
  assert.ok(pipeline.experienceAnalysis);
  assert.ok(pipeline.projectsAnalysis);
  assert.ok(pipeline.educationAnalysis);
  assert.ok(pipeline.writingAnalysis);
  assert.ok(pipeline.prioritizedRecommendations.length > 0);
  assert.ok(pipeline.bulletImprovements.length > 0);
  assert.ok(pipeline.jobMatch && pipeline.jobMatch.jobMatchScore != null);
});

test('Phase 3 - Fact-Preservation in Bullet Rewrites (No Hallucinations)', async () => {
  const pipeline = await runAnalysisPipeline({
    extractedText: sampleResumeText,
    originalName: 'Alex_Sharma_Resume.pdf',
    targetRole: 'Software Development Engineer',
    jobDescription: '',
    pageCount: 1,
    wordCount: 220
  });

  for (const bullet of pipeline.bulletImprovements) {
    assert.ok(bullet.originalText.length > 0);
    assert.ok(bullet.suggestedRewrite.length > 0);
    assert.ok(bullet.reason.length > 0);
    // Ensure rewrite doesn't claim wild fabricated revenue or company names
    assert.ok(!bullet.suggestedRewrite.includes('$100M'));
    assert.ok(!bullet.suggestedRewrite.includes('NASA'));
  }
});

test('Phase 3 - Downloadable Text Audit Report Generation', () => {
  const mockResumeDoc = {
    originalName: 'Alex_Sharma.pdf',
    analyzedAt: new Date(),
    analysisMethod: 'mock',
    atsScore: 82,
    scoringBreakdown: {
      deterministicScore: 80,
      aiQualityScore: 84,
      finalScore: 82,
      formula: '50% Deterministic Rubric + 50% Gemini Contextual Analysis'
    },
    categoryScores: [
      {
        category: 'Technical Skills & Keyword Alignment',
        weight: 25,
        score: 22,
        maxScore: 25,
        explanation: 'Strong representation of modern web tech stack.',
        evidence: ['React', 'Node.js', 'TypeScript', 'MongoDB'],
        recommendations: ['Add cloud/DevOps keywords']
      }
    ],
    parsedData: {
      candidateName: 'Alex Sharma',
      skills: ['React', 'Node.js', 'TypeScript']
    },
    strengths: ['Clear technical achievements', 'Strong quantified metrics'],
    weaknesses: ['Limited cloud provider experience'],
    missingSkills: ['Kubernetes', 'AWS'],
    skillsAnalysis: {
      technicalSkills: ['React', 'Node.js', 'TypeScript', 'MongoDB'],
      softSkills: ['Problem Solving', 'Teamwork']
    },
    experienceAnalysis: {
      qualityRating: 'Strong',
      responsibilitiesVsAchievements: 'Good balance of metrics and responsibilities',
      missingMetrics: []
    },
    projectsAnalysis: {
      relevanceRating: 'High',
      techStackVisibility: 'Well displayed'
    },
    writingAnalysis: {
      grammarClarity: 'Clear technical tone',
      actionVerbQuality: 'Strong active engineering verbs',
      vaguePhrases: ['assisted with']
    },
    prioritizedRecommendations: [
      { priority: 'high', category: 'ATS Optimization', recommendation: 'Quantify team project metrics.' }
    ],
    bulletImprovements: [
      {
        originalText: 'Assisted with building features in React.',
        weakness: 'Passive tone and lacks technical scope.',
        suggestedRewrite: 'Engineered responsive UI components in React with state management and reusable hooks.',
        reason: 'Uses active action verb and clear scope while strictly preserving factual experience.'
      }
    ],
    jobMatch: {
      targetRole: 'Software Development Engineer',
      jobMatchScore: 85,
      matchingSkills: ['React', 'Node.js'],
      missingSkills: ['AWS'],
      summary: 'High match with target role requirements.'
    }
  };

  const reportText = generateTextReport(mockResumeDoc);

  assert.ok(reportText.includes('CAREERPILOT AI — ATS RESUME AUDIT REPORT'));
  assert.ok(reportText.includes('Alex Sharma'));
  assert.ok(reportText.includes('OVERALL ATS COMPATIBILITY SCORE: 82 / 100'));
  assert.ok(reportText.includes('50% Deterministic Rubric + 50% Gemini Contextual Analysis'));
  assert.ok(reportText.includes('TARGET ROLE & JOB DESCRIPTION ALIGNMENT'));
  assert.ok(reportText.includes('CATEGORY SCORE BREAKDOWN'));
  assert.ok(reportText.includes('FACT-PRESERVING BULLET-POINT REWRITES'));
  assert.ok(reportText.includes('DISCLAIMER:'));
});

test('Phase 3 - Controller User Isolation for GET, DELETE, and Report', async () => {
  const userA = new mongoose.Types.ObjectId();
  const userB = new mongoose.Types.ObjectId();
  const resumeId = new mongoose.Types.ObjectId();

  // Mock Resume.findOne to return null when userId doesn't match
  const origFindOne = Resume.findOne;
  const origFindOneAndDelete = Resume.findOneAndDelete;

  Resume.findOne = (query) => {
    if (query.userId.toString() === userA.toString()) {
      return Promise.resolve({ _id: resumeId, userId: userA, originalName: 'Test.pdf' });
    }
    return Promise.resolve(null);
  };

  Resume.findOneAndDelete = (query) => {
    if (query.userId.toString() === userA.toString()) {
      return Promise.resolve({ _id: resumeId });
    }
    return Promise.resolve(null);
  };

  try {
    // 1. User B tries to GET User A's resume -> 404
    let statusB = 0;
    let jsonB = null;
    await resumeController.getResumeById(
      { params: { analysisId: resumeId.toString() }, user: { userId: userB } },
      { status: (s) => { statusB = s; return { json: (j) => { jsonB = j; } }; } },
      () => {}
    );
    assert.equal(statusB, 404);
    assert.ok(jsonB.message.includes('not found') || jsonB.message.includes('access denied'));

    // 2. User B tries to DELETE User A's resume -> 404
    let delStatusB = 0;
    let delJsonB = null;
    await resumeController.deleteResume(
      { params: { analysisId: resumeId.toString() }, user: { userId: userB } },
      { status: (s) => { delStatusB = s; return { json: (j) => { delJsonB = j; } }; } },
      () => {}
    );
    assert.equal(delStatusB, 404);
    assert.ok(delJsonB.message.includes('not found') || delJsonB.message.includes('access denied'));

    // 3. User B tries to Download Report for User A's resume -> 404
    let reportStatusB = 0;
    let reportJsonB = null;
    await resumeController.downloadResumeReport(
      { params: { analysisId: resumeId.toString() }, user: { userId: userB } },
      { status: (s) => { reportStatusB = s; return { json: (j) => { reportJsonB = j; } }; } },
      () => {}
    );
    assert.equal(reportStatusB, 404);
  } finally {
    Resume.findOne = origFindOne;
    Resume.findOneAndDelete = origFindOneAndDelete;
  }
});
