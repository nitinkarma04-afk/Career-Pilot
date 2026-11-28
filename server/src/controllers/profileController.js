const StudentProfile = require('../models/StudentProfile');
const SkillGap = require('../models/SkillGap');
const { analyzeSkillGap, getRoleRequirements } = require('../services/skillGapService');

const getProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ userId: req.user.userId }).populate('userId', 'name email onboardingStatus');
    if (!profile) {
      profile = await StudentProfile.create({ userId: req.user.userId });
      profile.calculateCompletion();
      await profile.save();
    }
    res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData.userId; // Prevent userId tampering

    let profile = await StudentProfile.findOne({ userId: req.user.userId });
    if (!profile) {
      profile = new StudentProfile({ userId: req.user.userId });
    }

    // Normalize string education payloads into the structured StudentProfile.education object
    if (typeof updateData.education === 'string') {
      const existingEducation =
        profile.education && typeof profile.education.toObject === 'function'
          ? profile.education.toObject()
          : profile.education && typeof profile.education === 'object'
            ? { ...profile.education }
            : {};

      updateData.education = {
        ...existingEducation,
        degree: updateData.education.trim(),
      };
    } else if (updateData.education && typeof updateData.education === 'object') {
      const existingEducation =
        profile.education && typeof profile.education.toObject === 'function'
          ? profile.education.toObject()
          : profile.education && typeof profile.education === 'object'
            ? { ...profile.education }
            : {};

      updateData.education = {
        ...existingEducation,
        ...updateData.education,
      };
    }

    // Apply allowed updates
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] !== undefined) {
        profile[key] = updateData[key];
      }
    });

    // Synchronize legacy fields if structured education provided
    if (updateData.education && typeof updateData.education === 'object') {
      if (updateData.education.institution) profile.college = updateData.education.institution;
      if (updateData.education.degree) profile.degree = updateData.education.degree;
      if (updateData.education.graduationYear) profile.graduationYear = updateData.education.graduationYear;
    }

    profile.calculateCompletion();
    await profile.save();

    // Refresh SkillGap record when targetRole or skills are updated
    if (updateData.targetRole !== undefined || updateData.skills !== undefined) {
      const effectiveRole = profile.targetRole || 'Software Development Engineer';
      const roleRequirements = getRoleRequirements(effectiveRole);
      const gapResult = analyzeSkillGap(profile.skills || [], roleRequirements, effectiveRole);

      await SkillGap.findOneAndUpdate(
        { userId: req.user.userId },
        {
          $set: {
            targetRole: effectiveRole,
            matchingSkills: gapResult.matchingSkills,
            missingSkills: gapResult.missingSkills,
            gapItems: gapResult.gapItems,
            highPriorityGaps: gapResult.highPriorityGaps,
            mediumPriorityGaps: gapResult.mediumPriorityGaps,
            strongSkills: gapResult.strongSkills,
            analyzedAt: new Date(),
          },
        },
        { new: true, upsert: true }
      );
    }

    res.json({ success: true, message: 'Profile updated successfully', profile });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile
};
