const StudentProfile = require('../models/StudentProfile');
const JobDescription = require('../models/JobDescription');
const SkillGap = require('../models/SkillGap');
const { analyzeSkillGap, getRoleRequirements } = require('../services/skillGapService');

const analyzeSkills = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ userId: req.user.userId });
    const job = await JobDescription.findOne({ userId: req.user.userId });

    const targetRole = profile?.targetRole || 'Software Development Engineer';
    const studentSkills = profile ? profile.skills : [];
    const roleDefaults = getRoleRequirements(targetRole);

    const jobRoleTitle = (job?.jobTitle || job?.title || job?.role || '').trim().toLowerCase();
    const jobMatchesTargetRole = Boolean(job && jobRoleTitle && jobRoleTitle === targetRole.trim().toLowerCase());

    const targetRequirements = {
      requiredSkills:
        jobMatchesTargetRole && Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0
          ? job.requiredSkills
          : roleDefaults.requiredSkills,
      preferredSkills:
        jobMatchesTargetRole && Array.isArray(job.preferredSkills) && job.preferredSkills.length > 0
          ? job.preferredSkills
          : roleDefaults.preferredSkills,
    };

    const gapResult = analyzeSkillGap(studentSkills, targetRequirements, targetRole);

    const skillGapRecord = await SkillGap.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          targetRole,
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

    res.json({
      success: true,
      message: 'Skill gap analysis completed',
      skillGap: skillGapRecord,
      skillScore: gapResult.skillScore,
    });
  } catch (error) {
    next(error);
  }
};

const getSkillGap = async (req, res, next) => {
  try {
    const skillGap = await SkillGap.findOne({ userId: req.user.userId });
    res.json({ success: true, skillGap });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeSkills,
  getSkillGap,
};
