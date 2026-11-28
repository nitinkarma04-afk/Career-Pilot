const StudentProfile = require('../models/StudentProfile');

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

    res.json({ success: true, message: 'Profile updated successfully', profile });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile
};
