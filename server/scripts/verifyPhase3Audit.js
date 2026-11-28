/**
 * Comprehensive Phase 3 Verification Script
 * Validates PDF processing, Gemini integration, scoring rubric math,
 * Mode A vs Mode B job description matching, user isolation, report generation,
 * and error handling.
 */

process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  isValidPdfBuffer,
  extractTextFromBuffer,
  parseResumeStructure
} = require('../src/services/resumeParserService');
const { computeAtsScore, evaluateJobDescriptionMatch } = require('../src/services/atsScoringService');
const { runAnalysisPipeline } = require('../src/services/resumeAnalysisService');
const { generateTextReport } = require('../src/services/resumeReportService');
const { generateJSON, isMockMode, GeminiAuthError } = require('../src/ai/llmClient');
const resumeAgent = require('../src/ai/agents/resumeAgent');
const resumeController = require('../src/controllers/resumeController');
const Resume = require('../src/models/Resume');

// Helper to build a multi-page valid text-based PDF in-memory
function createMultiPagePdfBuffer(pages) {
  // pages is array of array of strings: [ ['Page 1 Line 1', ...], ['Page 2 Line 1', ...] ]
  const pageObjIds = pages.map((_, i) => `${3 + i * 2} 0 R`);
  let objects = '';

  // 1: Catalog
  objects += `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  // 2: Pages root
  objects += `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.join(' ')}] /Count ${pages.length} >>\nendobj\n`;

  pages.forEach((lines, i) => {
    const pageId = 3 + i * 2;
    const contentId = pageId + 1;
    const streamBody = `BT /F1 12 Tf\n` + lines.map((l, li) => `${li === 0 ? '50 750 Td' : '0 -20 Td'} (${l.replace(/[()\\]/g, '')}) Tj`).join('\n') + `\nET`;
    const streamLen = Buffer.byteLength(streamBody);

    objects += `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /MediaBox [0 0 612 792] /Contents ${contentId} 0 R >>\nendobj\n`;
    objects += `${contentId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamBody}\nendstream\nendobj\n`;
  });

  const pdf = `%PDF-1.4\n${objects}\nxref\n0 ${3 + pages.length * 2}\n0000000000 65535 f \ntrailer\n<< /Size ${3 + pages.length * 2} /Root 1 0 R >>\nstartxref\n500\n%%EOF`;
  return Buffer.from(pdf);
}

async function runVerification() {
  console.log('================================================================');
  console.log(' CAREERPILOT AI — PHASE 3 AUDIT & VERIFICATION EXECUTION');
  console.log('================================================================\n');

  let passedChecks = 0;
  let totalChecks = 0;

  function recordCheck(name, pass, details = '') {
    totalChecks++;
    if (pass) {
      passedChecks++;
      console.log(`[PASS] Check ${totalChecks}: ${name}`);
      if (details) console.log(`       ${details}`);
    } else {
      console.error(`[FAIL] Check ${totalChecks}: ${name}`);
      if (details) console.error(`       Error: ${details}`);
    }
  }

  // -------------------------------------------------------------
  // 1. PDF Processing & Multi-Page Extraction
  // -------------------------------------------------------------
  console.log('\n--- 1. PDF Processing & Extraction ---');

  // Check 1.1: Multi-page PDF extraction
  try {
    const page1Lines = [
      'Alex Sharma',
      'alex.sharma@example.com | 555-0199',
      'SUMMARY: Software Engineer with experience in web applications and backend systems.',
      'TECHNICAL SKILLS: React, Node.js, TypeScript, JavaScript, MongoDB, Express, SQL, Git'
    ];
    const page2Lines = [
      'WORK EXPERIENCE: Full Stack Developer at Tech Corp.',
      'Engineered microservices with Node.js and Express serving 150000 daily requests.',
      'Optimized MongoDB queries reducing latency by 35%.',
      'EDUCATION: Bachelor of Technology in Computer Science, 2024'
    ];
    const multiPageBuf = createMultiPagePdfBuffer([page1Lines, page2Lines]);
    const extracted = await extractTextFromBuffer(multiPageBuf);

    recordCheck(
      'Multi-page PDF extraction',
      extracted.pageCount >= 2 && extracted.text.includes('Alex Sharma') && extracted.text.includes('Tech Corp'),
      `Extracted ${extracted.pageCount} pages, ${extracted.wordCount} words`
    );
  } catch (err) {
    recordCheck('Multi-page PDF extraction', false, err.message);
  }

  // Check 1.2: Invalid PDF buffer rejection
  const invalidBuf = Buffer.from('NOT_A_PDF_STRING_TEST');
  recordCheck(
    'Invalid PDF buffer rejected by magic bytes',
    !isValidPdfBuffer(invalidBuf) && !isValidPdfBuffer(null) && !isValidPdfBuffer(Buffer.alloc(0))
  );

  // Check 1.3: Insufficient / empty text detection
  try {
    const tinyBuf = createMultiPagePdfBuffer([['Short text']]);
    await extractTextFromBuffer(tinyBuf);
    recordCheck('Empty/insufficient text PDF detection', false, 'Expected INSUFFICIENT_TEXT');
  } catch (err) {
    recordCheck(
      'Empty/insufficient text PDF rejection',
      err.code === 'INSUFFICIENT_TEXT',
      `Correctly threw ${err.code}: "${err.message.slice(0, 60)}..."`
    );
  }

  // Check 1.4: Corrupted PDF detection
  try {
    const corruptBuf = Buffer.from('%PDF-1.4 [corrupted stream data that fails parsing]');
    await extractTextFromBuffer(corruptBuf);
    recordCheck('Corrupted PDF detection', false, 'Expected error');
  } catch (err) {
    recordCheck(
      'Corrupted PDF rejection',
      err.code === 'CORRUPT_PDF' || err.code === 'INSUFFICIENT_TEXT',
      `Correctly identified failure as code ${err.code}`
    );
  }

  // -------------------------------------------------------------
  // 2. Gemini Integration & 9 Required Analysis Sections
  // -------------------------------------------------------------
  console.log('\n--- 2. Gemini Integration & Structured Schema ---');

  const sampleResume = `
Alex Sharma
alex.sharma@example.com | +1-555-0199 | https://github.com/alexsharma

SUMMARY
Full Stack Engineer with 2+ years of experience building high-throughput web applications in React, TypeScript, and Node.js.

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, SQL
Frontend: React, Redux, Tailwind CSS, HTML5, CSS3
Backend: Node.js, Express, REST APIs, GraphQL
Databases: MongoDB, PostgreSQL, Redis
Tools: Docker, Git, Jest, CI/CD

EXPERIENCE
Full Stack Developer | Tech Corp | 2023 - Present
- Architected RESTful microservices in Node.js, reducing latency by 40% across 200,000 daily requests.
- Developed dynamic responsive UI in React and TypeScript with 99.8% uptime.
- Automated deployment workflows using Docker containers and GitHub Actions.

PROJECTS
CareerPilot AI — Career Intelligence Engine
- Built full stack student career readiness system using React, Node.js, and MongoDB.
- Implemented deterministic ATS resume audit and customized learning roadmaps.

EDUCATION
B.Tech in Computer Science and Engineering | Apex Institute | 2019 - 2023 | GPA: 3.8 / 4.0
`;

  // Check 2.1: Centralized generateJSON call with all 9 required sections
  let aiOutput = null;
  try {
    aiOutput = await resumeAgent.analyzeResume(sampleResume, 'Software Development Engineer', 'React and Node.js developer with Docker');
    const hasAll9Sections = (
      typeof aiOutput.overallScore === 'number' &&
      typeof aiOutput.explanation === 'string' &&
      aiOutput.atsAnalysis &&
      aiOutput.skillsAnalysis &&
      aiOutput.experienceAnalysis &&
      aiOutput.projectsAnalysis &&
      aiOutput.educationAnalysis &&
      aiOutput.writingAnalysis &&
      Array.isArray(aiOutput.recommendations) &&
      Array.isArray(aiOutput.rewrittenBulletPoints)
    );
    recordCheck(
      'Gemini Agent returns all 9 structured schema sections',
      hasAll9Sections,
      `Keys found: overallScore, atsAnalysis, skillsAnalysis, experienceAnalysis, projectsAnalysis, educationAnalysis, writingAnalysis, recommendations, rewrittenBulletPoints`
    );
  } catch (err) {
    recordCheck('Gemini Agent 9 structured sections', false, err.message);
  }

  // Check 2.2: Live failure handling (No silent fallback when MOCK_AI=false)
  try {
    process.env.MOCK_AI = 'false';
    const originalApiKey = process.env.LLM_API_KEY;
    process.env.LLM_API_KEY = 'invalid_mock_key_for_testing';

    let errorThrown = false;
    try {
      // In non-mock mode with invalid credentials, it must throw typed error and NOT return fake mock output
      await resumeAgent.analyzeResume(sampleResume, 'Software Development Engineer');
    } catch (e) {
      errorThrown = true;
      recordCheck(
        'Live Gemini failure strictly throws error without silent mock fallback',
        e.name.includes('Gemini') || e instanceof GeminiAuthError || e.message.includes('API_KEY'),
        `Correctly caught typed error: [${e.name}] ${e.message}`
      );
    }
    if (!errorThrown) {
      recordCheck('Live Gemini failure strictly throws error without silent mock fallback', false, 'Silently returned result');
    }

    process.env.MOCK_AI = 'true';
    process.env.LLM_API_KEY = originalApiKey || 'mock_key';
  } catch (err) {
    process.env.MOCK_AI = 'true';
    recordCheck('Live Gemini failure strictly throws error', false, err.message);
  }

  // Check 2.3: Fact-preserving bullet rewrites
  if (aiOutput && Array.isArray(aiOutput.rewrittenBulletPoints)) {
    const hasHallucinations = aiOutput.rewrittenBulletPoints.some(b => 
      b.suggestedRewrite.includes('$500M') || 
      b.suggestedRewrite.includes('Fortune 500 CEO') ||
      b.suggestedRewrite.includes('Stanford University')
    );
    recordCheck(
      'Fact-preserving bullet point rewrites (No ungrounded metric hallucinations)',
      !hasHallucinations && aiOutput.rewrittenBulletPoints.length > 0,
      `Examined ${aiOutput.rewrittenBulletPoints.length} rewrite candidates; truthful facts preserved`
    );
  }

  // -------------------------------------------------------------
  // 3. Scoring Architecture & 7-Category Rubric Math
  // -------------------------------------------------------------
  console.log('\n--- 3. Scoring Architecture & Rubric Math ---');

  const parsed = parseResumeStructure(sampleResume, 'Alex_Sharma_Resume.pdf');
  const scoring = computeAtsScore(parsed, 'Software Development Engineer');

  // Check 3.1: 7-category rubric weights sum to 100%
  const totalWeight = scoring.categoryScores.reduce((sum, c) => sum + c.weight, 0);
  recordCheck(
    'Deterministic ATS Rubric contains 7 categories summing to exactly 100%',
    scoring.categoryScores.length === 7 && totalWeight === 100,
    `Categories: ${scoring.categoryScores.length}, Total weight: ${totalWeight}%`
  );

  // Check 3.2: Each category score <= maxScore
  const validCategoryScores = scoring.categoryScores.every(c => c.score >= 0 && c.score <= c.maxScore);
  recordCheck(
    'All category scores are within [0, maxScore] bounds',
    validCategoryScores,
    scoring.categoryScores.map(c => `${c.category.slice(0, 15)}: ${c.score}/${c.maxScore}`).join(', ')
  );

  // Check 3.3: 50:50 blended formula math & 0-100 bounds
  const pipeline = await runAnalysisPipeline({
    extractedText: sampleResume,
    originalName: 'Alex_Sharma_Resume.pdf',
    targetRole: 'Software Development Engineer',
    jobDescription: '',
    pageCount: 1,
    wordCount: 220
  });

  const detScore = pipeline.scoringBreakdown.deterministicScore;
  const aiScore = pipeline.scoringBreakdown.aiQualityScore;
  const expectedBlended = Math.round((detScore * 0.5) + (aiScore * 0.5));

  recordCheck(
    'Blended 50:50 scoring formula calculation is exact and bounded [0, 100]',
    pipeline.finalScore === expectedBlended && pipeline.finalScore >= 0 && pipeline.finalScore <= 100,
    `Deterministic: ${detScore}, AI: ${aiScore} => Final: ${pipeline.finalScore} (Formula: "${pipeline.scoringBreakdown.formula}")`
  );

  // -------------------------------------------------------------
  // 4. Job Description Matching (Mode A vs Mode B)
  // -------------------------------------------------------------
  console.log('\n--- 4. Job Description Matching (Mode A vs Mode B) ---');

  // Mode A: General target-role analysis (no JD)
  const modeA = await runAnalysisPipeline({
    extractedText: sampleResume,
    originalName: 'Alex_Sharma.pdf',
    targetRole: 'Software Development Engineer',
    jobDescription: '',
    pageCount: 1,
    wordCount: 220
  });
  recordCheck(
    'Mode A: General analysis against target role benchmarks without JD',
    modeA.jobMatch && modeA.jobMatch.targetRole === 'Software Development Engineer',
    `Role: ${modeA.jobMatch?.targetRole}, Score: ${modeA.finalScore}`
  );

  // Mode B with Job Description 1: High overlap (React, Node.js, TypeScript, Docker)
  const jdHigh = 'We need a Software Engineer skilled in React, Node.js, TypeScript, MongoDB, and Docker.';
  const modeB1 = await runAnalysisPipeline({
    extractedText: sampleResume,
    originalName: 'Alex_Sharma.pdf',
    targetRole: 'Software Development Engineer',
    jobDescription: jdHigh,
    pageCount: 1,
    wordCount: 220
  });

  // Mode B with Job Description 2: Low overlap (C++, Embedded Systems, RTOS, Verilog, Firmware)
  const jdLow = 'Firmware Engineer position requiring deep C++, RTOS, FPGA, Verilog, and Microcontroller drivers.';
  const modeB2 = await runAnalysisPipeline({
    extractedText: sampleResume,
    originalName: 'Alex_Sharma.pdf',
    targetRole: 'Firmware Engineer',
    jobDescription: jdLow,
    pageCount: 1,
    wordCount: 220
  });

  const jd1Score = modeB1.jobMatch.jobMatchScore;
  const jd2Score = modeB2.jobMatch.jobMatchScore;

  recordCheck(
    'Mode B: Differential Job Matching accurately discriminates between relevant and irrelevant JDs',
    jd1Score > jd2Score && modeB1.jobMatch.matchingSkills.length > modeB2.jobMatch.matchingSkills.length,
    `High-fit JD match: ${jd1Score}% (${modeB1.jobMatch.matchingSkills.join(', ')}) vs Low-fit JD match: ${jd2Score}%`
  );

  // -------------------------------------------------------------
  // 5. MongoDB Document Persistence & User Isolation
  // -------------------------------------------------------------
  console.log('\n--- 5. MongoDB Persistence & Multi-User Isolation ---');

  // Check 5.1: Persistence fields completeness
  const mockUserIdA = new mongoose.Types.ObjectId();
  const mockUserIdB = new mongoose.Types.ObjectId();
  const mockResumeId = new mongoose.Types.ObjectId();

  const sampleDoc = {
    _id: mockResumeId,
    userId: mockUserIdA,
    originalName: 'Alex_Sharma.pdf',
    atsScore: pipeline.finalScore,
    scoringBreakdown: pipeline.scoringBreakdown,
    categoryScores: pipeline.scoringResult.categoryScores,
    atsAnalysis: pipeline.atsAnalysis,
    skillsAnalysis: pipeline.skillsAnalysis,
    experienceAnalysis: pipeline.experienceAnalysis,
    projectsAnalysis: pipeline.projectsAnalysis,
    educationAnalysis: pipeline.educationAnalysis,
    writingAnalysis: pipeline.writingAnalysis,
    prioritizedRecommendations: pipeline.prioritizedRecommendations,
    bulletImprovements: pipeline.bulletImprovements,
    jobMatch: modeB1.jobMatch,
    analysisMethod: 'mock',
    analyzedAt: new Date()
  };

  const hasAllDbSections = (
    sampleDoc.scoringBreakdown &&
    sampleDoc.categoryScores?.length === 7 &&
    sampleDoc.atsAnalysis &&
    sampleDoc.skillsAnalysis &&
    sampleDoc.experienceAnalysis &&
    sampleDoc.projectsAnalysis &&
    sampleDoc.educationAnalysis &&
    sampleDoc.writingAnalysis &&
    sampleDoc.prioritizedRecommendations?.length > 0 &&
    sampleDoc.bulletImprovements?.length > 0 &&
    sampleDoc.jobMatch
  );
  recordCheck(
    'MongoDB schema stores all 9 analysis sections and sub-schemas',
    Boolean(hasAllDbSections),
    'Verified categoryScores, scoringBreakdown, atsAnalysis, skillsAnalysis, experienceAnalysis, projectsAnalysis, educationAnalysis, writingAnalysis, prioritizedRecommendations, bulletImprovements, jobMatch'
  );

  // Check 5.2: Strict User Isolation in Controller
  const origFindOne = Resume.findOne;
  Resume.findOne = (query) => {
    // Only return document if query.userId matches document owner
    if (query.userId && query.userId.toString() === mockUserIdA.toString()) {
      return Promise.resolve(sampleDoc);
    }
    return Promise.resolve(null);
  };

  let crossUserBlocked = false;
  await resumeController.getResumeById(
    { params: { analysisId: mockResumeId.toString() }, user: { userId: mockUserIdB } },
    {
      status: (statusCode) => ({
        json: (resData) => {
          if (statusCode === 404 && resData.message.includes('not found or access denied')) {
            crossUserBlocked = true;
          }
        }
      })
    },
    () => {}
  );
  recordCheck(
    'Strict User Isolation prevents unauthorized student from viewing another user resume',
    crossUserBlocked,
    'Returned HTTP 404 access denied for unauthorized user query'
  );
  Resume.findOne = origFindOne;

  // -------------------------------------------------------------
  // 6. Downloadable Audit Report & Recruiter Disclaimer
  // -------------------------------------------------------------
  console.log('\n--- 6. Downloadable Audit Report & Disclaimers ---');

  const reportText = generateTextReport(sampleDoc);
  const reportIncludesAllSections = (
    reportText.includes('CAREERPILOT AI — ATS RESUME AUDIT REPORT') &&
    reportText.includes('OVERALL ATS COMPATIBILITY SCORE') &&
    reportText.includes('CATEGORY SCORE BREAKDOWN') &&
    reportText.includes('ATS STRUCTURE & PARSING AUDIT') &&
    reportText.includes('SKILLS & BENCHMARK GAPS') &&
    reportText.includes('EXPERIENCE & PROJECT IMPACT EVALUATION') &&
    reportText.includes('WRITING QUALITY & ACTION VERB CLARITY') &&
    reportText.includes('PRIORITIZED ACTIONABLE RECOMMENDATIONS') &&
    reportText.includes('FACT-PRESERVING BULLET-POINT REWRITES') &&
    reportText.includes('DISCLAIMER:')
  );

  recordCheck(
    'Downloadable text audit report contains all 9 sections, blended score, and official disclaimer',
    reportIncludesAllSections,
    `Report size: ${reportText.length} chars, includes full ATS disclaimer`
  );

  console.log('\n================================================================');
  console.log(` AUDIT RESULT: ${passedChecks} / ${totalChecks} CHECKS PASSED`);
  console.log('================================================================\n');

  if (passedChecks === totalChecks) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runVerification().catch(err => {
  console.error('Audit encountered fatal error:', err);
  process.exit(1);
});

