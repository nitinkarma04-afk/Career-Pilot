/**
 * Onboarding Controller
 * Handles multi-step career profile collection, partial progress saving, and onboarding completion.
 */

const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');

/**
 * Get current onboarding state and profile data
 * GET /api/onboarding
 */
const getOnboardingState = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('name email onboardingStatus onboardingStep onboardingCompletedAt');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let profile = await StudentProfile.findOne({ userId: req.user.userId });
    if (!profile) {
      profile = await StudentProfile.create({ userId: req.user.userId });
      profile.calculateCompletion();
      await profile.save();
    }

    res.json({
      success: true,
      onboardingStatus: user.onboardingStatus,
      onboardingStep: user.onboardingStep,
      onboardingCompletedAt: user.onboardingCompletedAt,
      profile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Save partial onboarding step progress
 * PATCH /api/onboarding
 */
const saveOnboardingProgress = async (req, res, next) => {
  try {
    const {
      step,
      educationStatus,
      qualification,
      education,
      careerGoals,
      targetRole,
      secondaryTargetRoles,
      isCustomTargetRole,
      employmentPreferences,
      salaryPreferences,
      experienceLevel,
      skills,
      experienceSummary,
      professionalLinks,
      bio
    } = req.body;

    let profile = await StudentProfile.findOne({ userId: req.user.userId });
    if (!profile) {
      profile = new StudentProfile({ userId: req.user.userId });
    }

    // Update education fields if provided
    if (educationStatus) profile.educationStatus = educationStatus;
    if (qualification) profile.qualification = qualification;
    if (education) {
      profile.education = {
        ...profile.education?.toObject(),
        ...education
      };
      // Keep legacy fields in sync for compatibility
      if (education.institution) profile.college = education.institution;
      if (education.degree) profile.degree = education.degree;
      if (education.graduationYear) profile.graduationYear = education.graduationYear;
    }

    // Update career goals & target role
    if (careerGoals) {
      profile.careerGoals = {
        ...profile.careerGoals?.toObject(),
        ...careerGoals
      };
    }
    if (targetRole) profile.targetRole = targetRole.trim();
    if (Array.isArray(secondaryTargetRoles)) profile.secondaryTargetRoles = secondaryTargetRoles;
    if (typeof isCustomTargetRole === 'boolean') profile.isCustomTargetRole = isCustomTargetRole;

    // Update preferences
    if (employmentPreferences) {
      profile.employmentPreferences = {
        ...profile.employmentPreferences?.toObject(),
        ...employmentPreferences
      };
    }
    if (salaryPreferences) {
      profile.salaryPreferences = {
        ...profile.salaryPreferences?.toObject(),
        ...salaryPreferences
      };
    }

    // Update skills & experience
    if (experienceLevel) {
      profile.experienceLevel = experienceLevel;
      profile.experience = experienceLevel;
    }
    if (Array.isArray(skills)) {
      profile.skills = skills.map(s => ({
        name: typeof s === 'string' ? s.trim() : (s.name || '').trim(),
        category: s.category || 'Other',
        proficiency: s.proficiency || 'Intermediate',
        proficiencyLevel: typeof s.proficiencyLevel === 'number'
          ? s.proficiencyLevel
          : (s.proficiency === 'Advanced' ? 85 : s.proficiency === 'Beginner' ? 40 : 65),
        yearsOfExperience: s.yearsOfExperience || 0
      })).filter(s => s.name.length > 0);
    }
    if (experienceSummary) {
      profile.experienceSummary = {
        ...profile.experienceSummary?.toObject(),
        ...experienceSummary
      };
    }
    if (professionalLinks) {
      profile.professionalLinks = {
        ...profile.professionalLinks?.toObject(),
        ...professionalLinks
      };
    }
    if (bio !== undefined) profile.bio = bio;

    profile.calculateCompletion();
    await profile.save();

    // Advance user onboarding step and set in_progress if not yet completed
    const user = await User.findById(req.user.userId);
    if (user) {
      if (user.onboardingStatus === 'not_started') {
        user.onboardingStatus = 'in_progress';
      }
      if (typeof step === 'number' && step >= 1) {
        user.onboardingStep = Math.max(user.onboardingStep || 1, Math.min(5, step + 1));
      }
      await user.save();
    }

    res.json({
      success: true,
      message: 'Onboarding progress saved successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        onboardingStatus: user.onboardingStatus,
        onboardingStep: user.onboardingStep
      },
      profile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Validate required fields and mark onboarding complete
 * POST /api/onboarding/complete
 */
const completeOnboarding = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ userId: req.user.userId });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found. Please start onboarding.' });
    }

    // Required Field Validations
    const errors = [];
    if (!profile.educationStatus) {
      errors.push('Education status is required');
    }
    if (!profile.careerGoals?.primaryGoal) {
      errors.push('Primary career goal is required');
    }
    if (!profile.targetRole) {
      errors.push('Target job role is required');
    }
    if (!profile.experienceLevel) {
      errors.push('Experience level is required');
    }
    if (!profile.skills || profile.skills.length === 0) {
      errors.push('Please select at least one technical skill');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required fields before finishing onboarding.',
        errors
      });
    }

    // Update user onboarding state
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      {
        $set: {
          onboardingStatus: 'completed',
          onboardingStep: 5,
          onboardingCompletedAt: new Date()
        }
      },
      { new: true }
    ).select('-password');

    profile.calculateCompletion();
    await profile.save();

    res.json({
      success: true,
      message: 'Onboarding completed successfully! Welcome to your personalized dashboard.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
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

module.exports = {
  getOnboardingState,
  saveOnboardingProgress,
  completeOnboarding
};
