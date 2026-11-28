const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { config } = require('../config/env');

/**
 * Register a new user account (Step 1 of Onboarding)
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, passwordConfirm, acceptTerms, targetRole } = req.body;

    // 1. Validation
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    if (passwordConfirm && password !== passwordConfirm) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    // 2. Check for existing user
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.'
      });
    }

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create user record with initial onboarding status
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      termsAccepted: !!acceptTerms,
      termsAcceptedAt: acceptTerms ? new Date() : undefined,
      onboardingStatus: 'not_started',
      onboardingStep: 2
    });

    // 5. Create associated initial student career profile
    const initialRole = targetRole || 'Software Development Engineer';
    const profile = await StudentProfile.create({
      userId: user._id,
      targetRole: initialRole,
      careerGoals: {
        primaryGoal: 'Get my first software development job',
        secondaryGoals: []
      },
      skills: []
    });
    profile.calculateCompletion();
    await profile.save();

    // 6. Sign JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      config.JWT_SECRET,
      { expiresIn: config.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully. Welcome to CareerPilot AI!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        onboardingStatus: user.onboardingStatus,
        onboardingStep: user.onboardingStep
      },
      profile
    });
  } catch (error) {
    // Handle MongoDB duplicate key error code 11000 safely
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.'
      });
    }
    next(error);
  }
};

/**
 * Log in to an existing account
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      config.JWT_SECRET,
      { expiresIn: config.JWT_EXPIRES_IN }
    );

    // Fetch user profile
    let profile = await StudentProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = await StudentProfile.create({ userId: user._id });
      profile.calculateCompletion();
      await profile.save();
    }

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        onboardingStatus: user.onboardingStatus,
        onboardingStep: user.onboardingStep,
        onboardingCompletedAt: user.onboardingCompletedAt
      },
      profile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get the currently authenticated user and profile
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let profile = await StudentProfile.findOne({ userId: req.user.userId });
    if (!profile) {
      profile = await StudentProfile.create({ userId: user._id });
      profile.calculateCompletion();
      await profile.save();
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        onboardingStatus: user.onboardingStatus,
        onboardingStep: user.onboardingStep,
        onboardingCompletedAt: user.onboardingCompletedAt
      },
      profile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Log out
 * POST /api/auth/logout
 */
const logout = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

module.exports = {
  register,
  login,
  getMe,
  logout
};
