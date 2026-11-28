const Roadmap = require('../models/Roadmap');
const SkillGap = require('../models/SkillGap');
const StudentProfile = require('../models/StudentProfile');
const { generateDefaultRoadmap } = require('../services/roadmapService');

const getRoadmap = async (req, res, next) => {
  try {
    let roadmap = await Roadmap.findOne({ userId: req.user.userId });
    if (!roadmap) {
      const profile = await StudentProfile.findOne({ userId: req.user.userId });
      const skillGap = await SkillGap.findOne({ userId: req.user.userId });
      const targetRole = profile ? profile.targetRole : 'Software Development Engineer';
      const highGaps = skillGap ? skillGap.highPriorityGaps : ['SQL', 'Docker'];

      const defaultData = generateDefaultRoadmap(targetRole, highGaps);
      roadmap = await Roadmap.create({
        userId: req.user.userId,
        targetRole,
        overallProgress: defaultData.overallProgress,
        weeks: defaultData.weeks
      });
    }
    res.json({ success: true, roadmap });
  } catch (error) {
    next(error);
  }
};

const updateTaskStatus = async (req, res, next) => {
  try {
    const { taskId, status } = req.body;
    const roadmap = await Roadmap.findOne({ userId: req.user.userId });
    if (!roadmap) {
      return res.status(404).json({ success: false, message: 'Roadmap not found' });
    }

    let totalTasks = 0;
    let completedTasks = 0;

    roadmap.weeks.forEach(week => {
      week.tasks.forEach(task => {
        if (task.taskId === taskId) {
          task.status = status;
          task.completionPercentage = status === 'completed' ? 100 : (status === 'in_progress' ? 50 : 0);
        }
        totalTasks += 1;
        if (task.status === 'completed') {
          completedTasks += 1;
        }
      });
    });

    roadmap.overallProgress = Math.round((completedTasks / Math.max(1, totalTasks)) * 100);
    await roadmap.save();

    res.json({ success: true, message: 'Task status updated', roadmap });
  } catch (error) {
    next(error);
  }
};

const generateRoadmap = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ userId: req.user.userId });
    const skillGap = await SkillGap.findOne({ userId: req.user.userId });
    const targetRole = profile ? profile.targetRole : 'Software Development Engineer';
    const highGaps = skillGap ? skillGap.highPriorityGaps : ['SQL', 'Docker'];

    const newRoadmapData = generateDefaultRoadmap(targetRole, highGaps);
    const roadmap = await Roadmap.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          targetRole,
          overallProgress: 0,
          weeks: newRoadmapData.weeks
        }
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
  generateRoadmap
};
