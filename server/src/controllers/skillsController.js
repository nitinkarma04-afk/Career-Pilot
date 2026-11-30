const StudentProfile = require('../models/StudentProfile');
const JobDescription = require('../models/JobDescription');
const Resume = require('../models/Resume');
const SkillGap = require('../models/SkillGap');
const {
  analyzeSkillGap,
  getRoleRequirements,
  extractSkillsFromJobDescription,
  normalizeSkillName,
} = require('../services/skillGapService');

const analyzeSkills = async (req, res, next) => {
  try {
    const bodyRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim() : '';
    const bodyJd = typeof req.body?.jobDescription === 'string' ? req.body.jobDescription.trim() : '';

    const [profile, job, latestResume] = await Promise.all([
      StudentProfile.findOne({ userId: req.user.userId }),
      JobDescription.findOne({ userId: req.user.userId }),
      Resume.findOne({ userId: req.user.userId, status: 'completed' }).sort({ createdAt: -1 }),
    ]);

    const targetRole = bodyRole || profile?.targetRole || 'Software Development Engineer';

    // Merge StudentProfile skills + latest Resume parsed skills (baseline 70% for resume-verified skills)
    const mergedSkills = [];
    const seenNorms = new Set();

    if (profile && Array.isArray(profile.skills)) {
      profile.skills.forEach((skill) => {
        if (skill && typeof skill.name === 'string' && skill.name.trim()) {
          const norm = normalizeSkillName(skill.name);
          seenNorms.add(norm);
          mergedSkills.push({
            name: skill.name.trim(),
            proficiencyLevel: typeof skill.proficiencyLevel === 'number' ? skill.proficiencyLevel : 60,
          });
        }
      });
    }

    const resumeSkills = latestResume?.parsedData?.skills;
    if (Array.isArray(resumeSkills)) {
      resumeSkills.forEach((rawName) => {
        if (typeof rawName === 'string' && rawName.trim()) {
          const norm = normalizeSkillName(rawName);
          if (norm && !seenNorms.has(norm)) {
            seenNorms.add(norm);
            mergedSkills.push({
              name: rawName.trim(),
              proficiencyLevel: 70,
            });
          }
        }
      });
    }

    const jobRoleTitle = (job?.jobTitle || job?.title || job?.role || '').trim().toLowerCase();
    const jobMatchesTargetRole = Boolean(
      job && jobRoleTitle && jobRoleTitle === targetRole.trim().toLowerCase()
    );

    let targetRequirements;
    if (bodyJd) {
      targetRequirements = extractSkillsFromJobDescription(bodyJd, targetRole);
    } else if (jobMatchesTargetRole && job?.description) {
      targetRequirements = extractSkillsFromJobDescription(job.description, targetRole);
    } else if (
      jobMatchesTargetRole &&
      Array.isArray(job?.requiredSkills) &&
      job.requiredSkills.length > 0
    ) {
      targetRequirements = {
        requiredSkills: job.requiredSkills,
        preferredSkills: Array.isArray(job.preferredSkills) ? job.preferredSkills : [],
      };
    } else {
      targetRequirements = getRoleRequirements(targetRole);
    }

    const gapResult = analyzeSkillGap(mergedSkills, targetRequirements, targetRole);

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
      syncedFromResume: Boolean(latestResume),
    });
  } catch (error) {
    next(error);
  }
};

const getSkillGap = async (req, res, next) => {
  try {
    const [skillGap, latestResume] = await Promise.all([
      SkillGap.findOne({ userId: req.user.userId }),
      Resume.findOne({ userId: req.user.userId, status: 'completed' }).sort({ createdAt: -1 }),
    ]);

    const total = skillGap?.gapItems?.length || 0;
    const matched = skillGap?.matchingSkills?.length || 0;
    const skillScore = total > 0 ? Math.round((matched / total) * 100) : 0;

    res.json({
      success: true,
      skillGap,
      skillScore,
      syncedFromResume: Boolean(latestResume),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeSkills,
  getSkillGap,
};
