const StudentProfile = require('../models/StudentProfile');
const JobDescription = require('../models/JobDescription');
const SkillGap = require('../models/SkillGap');
const { analyzeSkillGap } = require('../services/skillGapService');

const analyzeSkills = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ userId: req.user.userId });
    const job = await JobDescription.findOne({ userId: req.user.userId });

    const studentSkills = profile ? profile.skills : [];
    const targetRequirements = {
      requiredSkills: job ? job.requiredSkills : ['React', 'JavaScript', 'SQL', 'DSA'],
      preferredSkills: job ? job.preferredSkills : ['Docker', 'AWS', 'System Design']
    };

    const gapResult = analyzeSkillGap(studentSkills, targetRequirements);

    const skillGapRecord = await SkillGap.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          targetRole: profile ? profile.targetRole : 'Software Development Engineer',
          matchingSkills: gapResult.matchingSkills,
          missingSkills: gapResult.missingSkills,
          gapItems: gapResult.gapItems,
          highPriorityGaps: gapResult.highPriorityGaps,
          mediumPriorityGaps: gapResult.mediumPriorityGaps,
          strongSkills: gapResult.strongSkills,
          analyzedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      message: 'Skill gap analysis completed',
      skillGap: skillGapRecord,
      skillScore: gapResult.skillScore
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
  getSkillGap
};
