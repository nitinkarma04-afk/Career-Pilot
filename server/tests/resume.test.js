process.env.NODE_ENV = 'test';
process.env.MOCK_AI = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  isValidPdfBuffer,
  extractTextFromBuffer,
  parseResumeStructure
} = require('../src/services/resumeParserService');

const {
  computeAtsScore,
  evaluateJobDescriptionMatch
} = require('../src/services/atsScoringService');

const { generateTextReport } = require('../src/services/resumeReportService');
const { generateText } = require('../src/ai/llmClient');

/**
 * Helper to build a valid text-based PDF in-memory
 */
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

test('Resume Parser - Validate PDF buffer header', () => {
  const validBuffer = Buffer.from('%PDF-1.7 header dummy content');
  const invalidBuffer = Buffer.from('GIF89a image content');
  const emptyBuffer = Buffer.alloc(0);

  assert.equal(isValidPdfBuffer(validBuffer), true);
  assert.equal(isValidPdfBuffer(invalidBuffer), false);
  assert.equal(isValidPdfBuffer(emptyBuffer), false);
  assert.equal(isValidPdfBuffer(null), false);
});

test('Resume Parser - Extract text from valid PDF buffer', async () => {
  const lines = [
    'Jane Doe',
    'Email: jane.doe@example.com Phone: 555-123-4567',
    'LinkedIn: linkedin.com/in/janedoe GitHub: github.com/janedoe',
    'TECHNICAL SKILLS: React, JavaScript, Node.js, Express, MongoDB, Python, SQL, Git',
    'EXPERIENCE: Full Stack Intern at Tech Corp.',
    'Engineered REST APIs reducing response time by 40%.',
    'PROJECTS: Built an e-commerce platform using React and Node.js serving 15000 users.',
    'EDUCATION: Bachelor of Technology in Computer Science, 2026'
  ];

  const pdfBuf = createTestPdfBuffer(lines);
  const result = await extractTextFromBuffer(pdfBuf);

  assert.ok(result.text.length > 80);
  assert.ok(result.text.includes('Jane Doe'));
  assert.ok(result.text.includes('React'));
  assert.equal(result.pageCount, 1);
  assert.ok(result.wordCount > 20);
});

test('Resume Parser - Detect scanned/empty PDF and reject with INSUFFICIENT_TEXT', async () => {
  // A PDF with almost no text
  const tinyPdfBuf = createTestPdfBuffer(['Hi']);
  await assert.rejects(
    async () => {
      await extractTextFromBuffer(tinyPdfBuf);
    },
    (err) => {
      assert.equal(err.code, 'INSUFFICIENT_TEXT');
      assert.ok(err.message.includes('scanned image or contains insufficient extractable text'));
      return true;
    }
  );
});

test('Resume Parser - Parse structured entities and contact links', () => {
  const sampleResume = `
John Smith
john.smith@gmail.com | (555) 987-6543 | New York, NY
https://github.com/johnsmith | https://linkedin.com/in/johnsmith

Professional Summary:
Passionate Software Engineer with 2 years of experience building scalable web applications.

Technical Skills:
JavaScript, TypeScript, React, Node.js, Express, PostgreSQL, Docker, AWS, Git, Data Structures

Projects:
Cloud Monitoring Dashboard
- Engineered real-time metrics dashboard using React and Node.js with Redis caching.
- Optimized query execution by 45% and reduced latency to under 80ms for 20000 daily queries.

Education:
B.Tech in Computer Science and Engineering, 2025
`;

  const parsed = parseResumeStructure(sampleResume, 'John_Smith_Resume.pdf');

  assert.equal(parsed.candidateName, 'John Smith');
  assert.equal(parsed.email, 'john.smith@gmail.com');
  assert.ok(parsed.phone.includes('555'));
  assert.ok(parsed.links.some(l => l.label === 'GitHub'));
  assert.ok(parsed.links.some(l => l.label === 'LinkedIn'));
  assert.ok(parsed.skills.includes('React'));
  assert.ok(parsed.skills.includes('TypeScript'));
  assert.ok(parsed.skills.includes('Docker'));
  assert.ok(parsed.skills.includes('PostgreSQL'));
  assert.ok(parsed.detectedSections.includes('skills'));
  assert.ok(parsed.detectedSections.includes('projects'));
  assert.ok(parsed.detectedSections.includes('education'));
  assert.ok(parsed.metricCount >= 2);
});

test('ATS Scoring Service - Calculate explainable 7-category rubric deterministically', () => {
  const parsedData = {
    candidateName: 'Alex Sharma',
    email: 'alex@example.com',
    phone: '555-019-2831',
    links: [{ label: 'GitHub', url: 'https://github.com/alex' }],
    detectedSections: ['summary', 'skills', 'projects', 'education'],
    skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'Data Structures', 'Algorithms'],
    education: [{ degree: 'B.Tech CSE', year: '2026' }],
    metricCount: 3,
    wordCount: 350,
    pageCount: 1,
    bulletLines: [
      'Built a web application for inventory management',
      'Engineered REST APIs handling 5000 daily requests with 99.9% uptime',
      'Improved database query latency by 35% using indexing'
    ]
  };

  const scoreResult = computeAtsScore(parsedData, 'Software Development Engineer');

  // Verify all 7 categories exist
  assert.equal(scoreResult.categoryScores.length, 7);
  const totalWeight = scoreResult.categoryScores.reduce((sum, c) => sum + c.weight, 0);
  assert.equal(totalWeight, 100);

  // Sum of scores equals total ATS score
  const sumScores = scoreResult.categoryScores.reduce((sum, c) => sum + c.score, 0);
  assert.equal(scoreResult.atsScore, sumScores);
  assert.ok(scoreResult.atsScore >= 50 && scoreResult.atsScore <= 100);

  // Verify category integrity
  for (const cat of scoreResult.categoryScores) {
    assert.ok(cat.score >= 0 && cat.score <= cat.maxScore);
    assert.ok(cat.explanation.length > 0);
    assert.ok(cat.evidence.length > 0);
    assert.ok(cat.recommendations.length > 0);
  }

  // Strengths & Missing skills
  assert.ok(scoreResult.strengths.length >= 3);
  assert.ok(scoreResult.missingSkills.length > 0);
  assert.ok(scoreResult.recommendedKeywords.length > 0);
  assert.ok(scoreResult.bulletImprovements.length > 0);
});

test('ATS Scoring Service - Optional Job Description Matching', () => {
  const extractedSkills = ['React', 'JavaScript', 'Node.js', 'HTML', 'CSS'];
  const resumeText = 'Experienced in building React frontends and Node.js backends with Git version control.';
  const jobDescription = 'Looking for a Senior Full Stack Engineer skilled in React, Node.js, TypeScript, Docker, and AWS.';

  const match = evaluateJobDescriptionMatch(extractedSkills, resumeText, jobDescription, 'Full Stack Engineer');

  assert.ok(match.jobMatchScore > 0 && match.jobMatchScore <= 100);
  assert.ok(match.matchingSkills.includes('React') || match.matchingSkills.includes('Node.js'));
  assert.ok(match.missingSkills.includes('Docker') || match.missingSkills.includes('AWS') || match.missingSkills.includes('TypeScript'));
  assert.ok(match.summary.includes('% match'));
});

test('Resume Report Service - Generates full audit report with ATS disclaimer', () => {
  const mockResume = {
    originalName: 'Alex_Sharma_Resume.pdf',
    atsScore: 78,
    analysisMethod: 'deterministic_engine',
    analyzedAt: new Date(),
    parsedData: { candidateName: 'Alex Sharma' },
    categoryScores: [
      {
        category: 'Relevant skills and keyword coverage',
        weight: 25,
        score: 20,
        maxScore: 25,
        explanation: 'Detected 7 technical skills.',
        evidence: ['Skill: React', 'Skill: Node.js'],
        recommendations: ['Add Docker']
      }
    ],
    strengths: ['Strong React skills', 'Quantified accomplishments'],
    missingSkills: ['Docker', 'AWS'],
    formattingSuggestions: ['Use single-column layout'],
    recommendedKeywords: [{ keyword: 'Docker', category: 'DevOps', inResume: false, recommendation: 'Include Docker' }],
    bulletImprovements: [
      {
        originalText: 'Worked on web app',
        weakness: 'Passive language',
        suggestedRewrite: 'Architected full stack platform',
        reason: 'Demonstrates initiative'
      }
    ]
  };

  const report = generateTextReport(mockResume);

  assert.ok(report.includes('CAREERPILOT AI — ATS RESUME AUDIT REPORT'));
  assert.ok(report.includes('Candidate:      Alex Sharma'));
  assert.ok(report.includes('OVERALL ATS COMPATIBILITY SCORE: 78 / 100'));
  assert.ok(report.includes('DISCLAIMER:'));
  assert.ok(report.includes('This score is a heuristic estimation'));
});

test('AI Mock Mode - Resume analysis mock generates dynamic score from actual text', async () => {
  const resumeTextA = 'Junior candidate with limited skills: HTML, CSS.';
  const resumeTextB = 'Senior Engineer proficient in React, Node.js, TypeScript, PostgreSQL, Docker, AWS, CI/CD, Microservices. Built platform handling 100000 requests reducing latency by 45%.';

  const resA = JSON.parse(await generateText('Analyze resume', {
    task: 'resume_analysis',
    mock: true,
    resumeText: resumeTextA,
    targetRole: 'Software Development Engineer'
  }));

  const resB = JSON.parse(await generateText('Analyze resume', {
    task: 'resume_analysis',
    mock: true,
    resumeText: resumeTextB,
    targetRole: 'Software Development Engineer'
  }));

  // Changing resume content MUST change the ATS score and detected skills!
  assert.notEqual(resA.atsScore, 76, 'Score should not be the hardcoded 76');
  assert.notEqual(resA.atsScore, resB.atsScore, 'Different resumes must yield different scores');
  assert.ok(resB.atsScore > resA.atsScore, 'Senior resume with metrics and skills should score higher');
});
