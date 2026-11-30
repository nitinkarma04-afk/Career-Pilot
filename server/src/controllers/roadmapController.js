const Roadmap = require('../models/Roadmap');
const SkillGap = require('../models/SkillGap');
const StudentProfile = require('../models/StudentProfile');
const DSAAssessment = require('../models/DSAAssessment');
const Resume = require('../models/Resume');
const { generatePersonalizedRoadmap } = require('../services/roadmapService');

const ALLOWED_TASK_STATUSES = ['pending', 'in_progress', 'completed'];

/**
 * Fetch student profile, skill gaps, and latest DSA weak topics for roadmap generation.
 *
 * @param {string} userId - Authenticated user's ObjectId
 * @returns {Promise<{ targetRole: string, studentSkills: Array, highPriorityGaps: Array<string>, dsaWeakTopics: Array<string> }>}
 */
const getStudentRoadmapContext = async (userId) => {
  const [profile, skillGap, latestDsa, latestResume] = await Promise.all([
    StudentProfile.findOne({ userId }),
    SkillGap.findOne({ userId }),
    DSAAssessment.findOne({ userId }).sort({ createdAt: -1 }),
    Resume.findOne({ userId, status: 'completed' }).sort({ createdAt: -1 }),
  ]);

  // Merge profile skills + latest resume parsed skills (deduplicated)
  const mergedSkills = [];
  const seenSkills = new Set();

  (profile?.skills || []).forEach((s) => {
    const name = typeof s === 'string' ? s.trim() : s?.name?.trim();
    if (name && !seenSkills.has(name.toLowerCase())) {
      seenSkills.add(name.toLowerCase());
      mergedSkills.push(typeof s === 'string' ? { name, proficiencyLevel: 60 } : s);
    }
  });

  (latestResume?.parsedData?.skills || []).forEach((raw) => {
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (name && !seenSkills.has(name.toLowerCase())) {
      seenSkills.add(name.toLowerCase());
      mergedSkills.push({ name, proficiencyLevel: 70 });
    }
  });

  // Combine highPriorityGaps + mediumPriorityGaps (deduplicated, high priority first)
  const combinedGaps = [];
  const seenGaps = new Set();
  [
    ...(skillGap?.highPriorityGaps || []),
    ...(skillGap?.mediumPriorityGaps || []),
  ].forEach((gap) => {
    const label = typeof gap === 'string' ? gap.trim() : '';
    if (label && !seenGaps.has(label.toLowerCase())) {
      seenGaps.add(label.toLowerCase());
      combinedGaps.push(label);
    }
  });

  return {
    targetRole: profile?.targetRole || skillGap?.targetRole || 'Software Development Engineer',
    studentSkills: mergedSkills,
    highPriorityGaps: combinedGaps,
    dsaWeakTopics: latestDsa?.weakTopics || [],
  };
};

/**
 * Retrieve the user's roadmap, generating and persisting a personalized one if none exists.
 */
const getRoadmap = async (req, res, next) => {
  try {
    let roadmap = await Roadmap.findOne({ userId: req.user.userId });
    if (!roadmap) {
      const context = await getStudentRoadmapContext(req.user.userId);
      const generated = await generatePersonalizedRoadmap(context);

      roadmap = await Roadmap.create({
        userId: req.user.userId,
        targetRole: context.targetRole,
        overallProgress: 0,
        weeks: generated.weeks,
      });
    }
    res.json({ success: true, roadmap });
  } catch (error) {
    next(error);
  }
};

/**
 * Update a single task's status, auto-unlock subsequent weeks on completion, and recalculate progress.
 */
const updateTaskStatus = async (req, res, next) => {
  try {
    const { taskId, status } = req.body;

    if (!taskId || typeof taskId !== 'string' || !ALLOWED_TASK_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid taskId and status (pending, in_progress, completed) are required',
      });
    }

    const roadmap = await Roadmap.findOne({ userId: req.user.userId });
    if (!roadmap) {
      return res.status(404).json({ success: false, message: 'Roadmap not found' });
    }

    let taskFound = false;
    let totalTasks = 0;
    let completedTasks = 0;

    for (let i = 0; i < roadmap.weeks.length; i += 1) {
      const week = roadmap.weeks[i];

      for (let j = 0; j < week.tasks.length; j += 1) {
        const task = week.tasks[j];
        if (task.taskId === taskId) {
          taskFound = true;
          task.status = status;
          task.completionPercentage =
            status === 'completed' ? 100 : status === 'in_progress' ? 50 : 0;
        }
        totalTasks += 1;
        if (task.status === 'completed') {
          completedTasks += 1;
        }
      }
    }

    if (!taskFound) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Update week statuses and auto-unlock the next week when all tasks in a week are completed
    for (let i = 0; i < roadmap.weeks.length; i += 1) {
      const week = roadmap.weeks[i];
      const allTasksCompleted =
        week.tasks.length > 0 && week.tasks.every((task) => task.status === 'completed');

      if (allTasksCompleted) {
        week.status = 'completed';
        const nextWeek = roadmap.weeks[i + 1];
        if (nextWeek && nextWeek.status === 'locked') {
          nextWeek.status = 'in_progress';
        }
      } else if (week.status === 'completed') {
        week.status = 'in_progress';
      }
    }

    roadmap.overallProgress = Math.round((completedTasks / Math.max(1, totalTasks)) * 100);
    await roadmap.save();

    res.json({ success: true, message: 'Task status updated', roadmap });
  } catch (error) {
    next(error);
  }
};

/**
 * Regenerate and persist a fresh AI-personalized roadmap for the authenticated user.
 */
const generateRoadmap = async (req, res, next) => {
  try {
    const context = await getStudentRoadmapContext(req.user.userId);
    const generated = await generatePersonalizedRoadmap(context);

    const roadmap = await Roadmap.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          targetRole: context.targetRole,
          overallProgress: 0,
          weeks: generated.weeks,
        },
      },
      { new: true, upsert: true }
    );

    res.json({ success: true, message: 'Personalized roadmap generated', roadmap });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRoadmap,
  updateTaskStatus,
  generateRoadmap,
};
