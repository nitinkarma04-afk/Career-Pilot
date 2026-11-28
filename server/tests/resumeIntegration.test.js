const test = require('node:test');
const assert = require('node:assert/strict');

const Resume = require('../src/models/Resume');
const {
  uploadAndAnalyzeResume,
  getLatestResume,
  getResumeHistory,
  getResumeById,
  reanalyzeResume,
  deleteResume,
  downloadResumeReport
} = require('../src/controllers/resumeController');

/**
 * In-memory PDF generator helper
 */
const createTestPdfBuffer = (textLines) => {
  const contentStream = textLines
    .map((line, idx) => `${idx === 0 ? '50 750 Td' : '0 -24 Td'} (${line.replace(/[()\\]/g, '')}) Tj`)
    .join('\n');
  const streamBody = `BT\n/F1 12 Tf\n${contentStream}\nET`;
  const streamLen = Buffer.byteLength(streamBody);

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length ${streamLen} >>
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
<< /Size 5 /Root 1 0 R >>
startxref
450
%%EOF`;
  return Buffer.from(pdf);
};

// Create mock Express Response
const createMockRes = () => {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    send(data) {
      this.body = data;
      return this;
    },
    setHeader(name, val) {
      this.headers[name] = val;
      return this;
    }
  };
  return res;
};

test('Resume Integration - Reject upload without file', async () => {
  const req = {
    file: null,
    user: { userId: 'user-123' },
    body: {}
  };
  const res = createMockRes();
  let nextCalled = false;

  await uploadAndAnalyzeResume(req, res, () => { nextCalled = true; });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('No PDF resume file provided'));
});

test('Resume Integration - Reject non-PDF file with invalid magic bytes', async () => {
  const req = {
    file: {
      buffer: Buffer.from('Not a PDF at all, just plain text'),
      originalname: 'fake.pdf'
    },
    user: { userId: 'user-123' },
    body: {}
  };
  const res = createMockRes();

  await uploadAndAnalyzeResume(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('not a valid PDF document'));
});

test('Resume Integration - Strict ownership check in getResumeById', async () => {
  const originalFindOne = Resume.findOne;
  // Mock findOne returning null when userId doesn't match
  Resume.findOne = (query) => {
    if (query._id === 'analysis-1' && query.userId === 'user-owner') {
      return Promise.resolve({ _id: 'analysis-1', userId: 'user-owner', originalName: 'resume.pdf' });
    }
    return Promise.resolve(null);
  };

  try {
    // 1. Authorized user
    const authReq = { params: { analysisId: 'analysis-1' }, user: { userId: 'user-owner' } };
    const authRes = createMockRes();
    await getResumeById(authReq, authRes, () => {});
    assert.equal(authRes.statusCode, 200);
    assert.equal(authRes.body.success, true);
    assert.equal(authRes.body.resume._id, 'analysis-1');

    // 2. Unauthorized user attempting to access analysis-1
    const unauthReq = { params: { analysisId: 'analysis-1' }, user: { userId: 'attacker-user' } };
    const unauthRes = createMockRes();
    await getResumeById(unauthReq, unauthRes, () => {});
    assert.equal(unauthRes.statusCode, 404);
    assert.equal(unauthRes.body.success, false);
    assert.ok(unauthRes.body.message.includes('access denied'));
  } finally {
    Resume.findOne = originalFindOne;
  }
});

test('Resume Integration - Strict ownership check in deleteResume', async () => {
  const originalFindOneAndDelete = Resume.findOneAndDelete;
  Resume.findOneAndDelete = (query) => {
    if (query._id === 'analysis-1' && query.userId === 'user-owner') {
      return Promise.resolve({ _id: 'analysis-1' });
    }
    return Promise.resolve(null);
  };

  try {
    // 1. Unauthorized delete attempt
    const unauthReq = { params: { analysisId: 'analysis-1' }, user: { userId: 'attacker-user' } };
    const unauthRes = createMockRes();
    await deleteResume(unauthReq, unauthRes, () => {});
    assert.equal(unauthRes.statusCode, 404);
    assert.equal(unauthRes.body.success, false);

    // 2. Authorized delete attempt
    const authReq = { params: { analysisId: 'analysis-1' }, user: { userId: 'user-owner' } };
    const authRes = createMockRes();
    await deleteResume(authReq, authRes, () => {});
    assert.equal(authRes.statusCode, 200);
    assert.equal(authRes.body.success, true);
    assert.equal(authRes.body.deletedId, 'analysis-1');
  } finally {
    Resume.findOneAndDelete = originalFindOneAndDelete;
  }
});

test('Resume Integration - Download Report sends text/plain attachment', async () => {
  const originalFindOne = Resume.findOne;
  Resume.findOne = () => Promise.resolve({
    _id: 'analysis-1',
    userId: 'user-1',
    originalName: 'Candidate_Resume.pdf',
    atsScore: 82,
    parsedData: { candidateName: 'Jane Smith' },
    categoryScores: [
      {
        category: 'Relevant skills and keyword coverage',
        weight: 25,
        score: 22,
        maxScore: 25,
        explanation: 'Strong skill coverage',
        evidence: ['React', 'TypeScript'],
        recommendations: ['Add Docker']
      }
    ],
    strengths: ['Great technical background'],
    missingSkills: ['Docker'],
    formattingSuggestions: ['Use single-column'],
    recommendedKeywords: [{ keyword: 'Docker', category: 'DevOps', inResume: false, recommendation: 'Add Docker' }],
    bulletImprovements: []
  });

  try {
    const req = { params: { analysisId: 'analysis-1' }, user: { userId: 'user-1' } };
    const res = createMockRes();
    await downloadResumeReport(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Content-Type'], 'text/plain; charset=utf-8');
    assert.ok(res.headers['Content-Disposition'].includes('attachment; filename='));
    assert.ok(res.body.includes('CAREERPILOT AI — ATS RESUME AUDIT REPORT'));
    assert.ok(res.body.includes('OVERALL ATS COMPATIBILITY SCORE: 82 / 100'));
    assert.ok(res.body.includes('DISCLAIMER:'));
  } finally {
    Resume.findOne = originalFindOne;
  }
});

test('Resume Integration - Paginated History retrieval', async () => {
  const originalCount = Resume.countDocuments;
  const originalFind = Resume.find;

  Resume.countDocuments = () => Promise.resolve(25);
  Resume.find = () => ({
    select() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit() {
      return Promise.resolve([
        { _id: 'res-1', originalName: 'Resume1.pdf', atsScore: 80 },
        { _id: 'res-2', originalName: 'Resume2.pdf', atsScore: 75 }
      ]);
    }
  });

  try {
    const req = { query: { page: '2', limit: '10' }, user: { userId: 'user-1' } };
    const res = createMockRes();
    await getResumeHistory(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.history.length, 2);
    assert.equal(res.body.pagination.total, 25);
    assert.equal(res.body.pagination.page, 2);
    assert.equal(res.body.pagination.pages, 3);
  } finally {
    Resume.countDocuments = originalCount;
    Resume.find = originalFind;
  }
});
