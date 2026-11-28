const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const User = require('../src/models/User');
const StudentProfile = require('../src/models/StudentProfile');
const { register, login, getMe } = require('../src/controllers/authController');
const {
  getOnboardingState,
  saveOnboardingProgress,
  completeOnboarding
} = require('../src/controllers/onboardingController');

// Helper to create mock Express response
const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
  return res;
};

test('Auth Controller - Registration validation rejects short name', async () => {
  const req = {
    body: {
      name: 'A',
      email: 'test@example.com',
      password: 'password123',
      passwordConfirm: 'password123'
    }
  };
  const res = createMockRes();

  await register(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('at least 2 characters'));
});

test('Auth Controller - Registration validation rejects invalid email', async () => {
  const req = {
    body: {
      name: 'John Doe',
      email: 'invalid-email-format',
      password: 'password123',
      passwordConfirm: 'password123'
    }
  };
  const res = createMockRes();

  await register(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('valid email address'));
});

test('Auth Controller - Registration validation rejects password mismatch', async () => {
  const req = {
    body: {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      passwordConfirm: 'different_password'
    }
  };
  const res = createMockRes();

  await register(req, res, () => {});

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.message.includes('Passwords do not match'));
});

test('Auth Controller - Registration rejects duplicate email', async () => {
  const origFindOne = User.findOne;
  User.findOne = (query) => {
    if (query.email === 'duplicate@example.com') {
      return Promise.resolve({ _id: 'existing-id', email: 'duplicate@example.com' });
    }
    return Promise.resolve(null);
  };

  try {
    const req = {
      body: {
        name: 'Jane Doe',
        email: 'duplicate@example.com',
        password: 'password123',
        passwordConfirm: 'password123'
      }
    };
    const res = createMockRes();

    await register(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes('already exists'));
  } finally {
    User.findOne = origFindOne;
  }
});

test('Auth Controller - Registration succeeds, hashes password, signs token, and omits password', async () => {
  const origFindOne = User.findOne;
  const origUserCreate = User.create;
  const origProfileCreate = StudentProfile.create;

  let createdUserPayload = null;
  User.findOne = () => Promise.resolve(null);
  User.create = (doc) => {
    createdUserPayload = doc;
    return Promise.resolve({
      _id: 'new-user-789',
      name: doc.name,
      email: doc.email,
      role: 'student',
      onboardingStatus: doc.onboardingStatus,
      onboardingStep: doc.onboardingStep
    });
  };

  StudentProfile.create = () => Promise.resolve({
    calculateCompletion() {},
    save() { return Promise.resolve(this); }
  });

  try {
    const rawPass = 'Secret123!';
    const req = {
      body: {
        name: 'New Student',
        email: 'newstudent@example.com',
        password: rawPass,
        passwordConfirm: rawPass,
        acceptTerms: true
      }
    };
    const res = createMockRes();

    await register(req, res, () => {});

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.token);

    // Verify token expiration matches configured interval
    const jwt = require('jsonwebtoken');
    const { config } = require('../src/config/env');
    const decoded = jwt.verify(res.body.token, config.JWT_SECRET);
    assert.equal(decoded.userId, 'new-user-789');
    assert.equal(decoded.email, 'newstudent@example.com');
    assert.equal(decoded.exp - decoded.iat, 7 * 24 * 60 * 60);

    // Verify password was hashed before DB insertion
    assert.ok(createdUserPayload.password.startsWith('$2a$10$'));
    assert.equal(await bcrypt.compare(rawPass, createdUserPayload.password), true);

    // Verify password is never returned to client
    assert.equal(res.body.user.password, undefined);
    assert.equal(JSON.stringify(res.body).includes(rawPass), false);
  } finally {
    User.findOne = origFindOne;
    User.create = origUserCreate;
    StudentProfile.create = origProfileCreate;
  }
});

test('Auth Controller - Login rejects nonexistent user', async () => {
  const origFindOne = User.findOne;
  User.findOne = () => Promise.resolve(null);

  try {
    const req = {
      body: {
        email: 'nonexistent@example.com',
        password: 'password123'
      }
    };
    const res = createMockRes();

    await login(req, res, () => {});

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes('Invalid email or password'));
  } finally {
    User.findOne = origFindOne;
  }
});

test('Auth Controller - Login rejects incorrect password', async () => {
  const origFindOne = User.findOne;
  const hashedPassword = await bcrypt.hash('correct_password', 10);
  User.findOne = () => Promise.resolve({
    _id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    password: hashedPassword,
    role: 'student',
    onboardingStatus: 'completed'
  });

  try {
    const req = {
      body: {
        email: 'test@example.com',
        password: 'wrong_password'
      }
    };
    const res = createMockRes();

    await login(req, res, () => {});

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes('Invalid email or password'));
  } finally {
    User.findOne = origFindOne;
  }
});

test('Auth Controller - Login succeeds with valid credentials', async () => {
  const origFindOne = User.findOne;
  const origProfileFindOne = StudentProfile.findOne;

  const hashedPassword = await bcrypt.hash('valid_pass_123', 10);
  User.findOne = () => Promise.resolve({
    _id: 'user-123',
    name: 'Verified User',
    email: 'verified@example.com',
    password: hashedPassword,
    role: 'student',
    onboardingStatus: 'completed',
    onboardingStep: 5
  });

  StudentProfile.findOne = () => Promise.resolve({
    userId: 'user-123',
    targetRole: 'Full Stack Developer',
    profileCompletion: 85
  });

  try {
    const req = {
      body: {
        email: 'verified@example.com',
        password: 'valid_pass_123'
      }
    };
    const res = createMockRes();

    await login(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.token);
    assert.equal(res.body.user.name, 'Verified User');
    assert.equal(res.body.user.email, 'verified@example.com');
    assert.equal(res.body.user.onboardingStatus, 'completed');
  } finally {
    User.findOne = origFindOne;
    StudentProfile.findOne = origProfileFindOne;
  }
});

test('Onboarding Controller - GET /api/onboarding returns current step & profile', async () => {
  const origUserFind = User.findById;
  const origProfileFind = StudentProfile.findOne;

  User.findById = () => ({
    select() {
      return Promise.resolve({
        _id: 'user-456',
        name: 'Sarah Connor',
        email: 'sarah@example.com',
        onboardingStatus: 'in_progress',
        onboardingStep: 3
      });
    }
  });

  StudentProfile.findOne = () => Promise.resolve({
    userId: 'user-456',
    educationStatus: 'Undergraduate student',
    targetRole: 'Backend Developer'
  });

  try {
    const req = { user: { userId: 'user-456' } };
    const res = createMockRes();

    await getOnboardingState(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.onboardingStatus, 'in_progress');
    assert.equal(res.body.onboardingStep, 3);
    assert.equal(res.body.profile.targetRole, 'Backend Developer');
  } finally {
    User.findById = origUserFind;
    StudentProfile.findOne = origProfileFind;
  }
});

test('Onboarding Controller - Complete onboarding validates missing required fields', async () => {
  const origProfileFind = StudentProfile.findOne;

  // Mock incomplete profile (missing skills and targetRole)
  StudentProfile.findOne = () => Promise.resolve({
    userId: 'user-789',
    educationStatus: 'Undergraduate student',
    careerGoals: { primaryGoal: 'Find an internship' },
    targetRole: '', // Missing
    experienceLevel: 'Fresher / entry-level',
    skills: [] // Missing
  });

  try {
    const req = { user: { userId: 'user-789' } };
    const res = createMockRes();

    await completeOnboarding(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.errors.length >= 2);
    assert.ok(res.body.errors.some(e => e.includes('Target job role')));
    assert.ok(res.body.errors.some(e => e.includes('technical skill')));
  } finally {
    StudentProfile.findOne = origProfileFind;
  }
});

test('Onboarding Controller - Complete onboarding succeeds with valid fields', async () => {
  const origProfileFind = StudentProfile.findOne;
  const origUserFindAndUpdate = User.findByIdAndUpdate;

  const mockProfile = {
    userId: 'user-789',
    educationStatus: 'Undergraduate student',
    careerGoals: { primaryGoal: 'Find an internship' },
    targetRole: 'Software Development Engineer',
    experienceLevel: 'Fresher / entry-level',
    skills: [{ name: 'React', proficiency: 'Intermediate', proficiencyLevel: 70 }],
    calculateCompletion() { this.profileCompletion = 80; },
    save() { return Promise.resolve(this); }
  };

  StudentProfile.findOne = () => Promise.resolve(mockProfile);
  User.findByIdAndUpdate = () => ({
    select() {
      return Promise.resolve({
        _id: 'user-789',
        name: 'Alex Johnson',
        email: 'alex.j@example.com',
        onboardingStatus: 'completed',
        onboardingStep: 5,
        onboardingCompletedAt: new Date()
      });
    }
  });

  try {
    const req = { user: { userId: 'user-789' } };
    const res = createMockRes();

    await completeOnboarding(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.onboardingStatus, 'completed');
    assert.ok(res.body.user.onboardingCompletedAt);
  } finally {
    StudentProfile.findOne = origProfileFind;
    User.findByIdAndUpdate = origUserFindAndUpdate;
  }
});
