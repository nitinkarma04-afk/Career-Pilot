const ChatMessage = require('../models/ChatMessage');
const StudentProfile = require('../models/StudentProfile');
const Resume = require('../models/Resume');
const SkillGap = require('../models/SkillGap');
const DSAAssessment = require('../models/DSAAssessment');
const InterviewSession = require('../models/InterviewSession');
const Roadmap = require('../models/Roadmap');
const { calculateReadinessScore } = require('../services/readinessScoreService');
const aiOrchestrator = require('../ai/agents/orchestrator');

const getChatHistory = async (req, res, next) => {
  try {
    let messages = await ChatMessage.find({ userId: req.user.userId }).sort({ createdAt: 1 });
    if (messages.length === 0) {
      const initialGreeting = await ChatMessage.create({
        userId: req.user.userId,
        role: 'assistant',
        content: 'Hello! I am your personalized CareerPilot AI Mentor. I have full context of your student profile, resume, skill gaps, DSA results, and learning roadmap. How can I help guide your career path today?'
      });
      messages = [initialGreeting];
    }
    res.json({ success: true, messages });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    // Save user message
    const userMsg = await ChatMessage.create({
      userId: req.user.userId,
      role: 'user',
      content: message
    });

    // Gather full contextual snapshot
    const profile = await StudentProfile.findOne({ userId: req.user.userId });
    const resume = await Resume.findOne({ userId: req.user.userId }).sort({ createdAt: -1 });
    const skillGap = await SkillGap.findOne({ userId: req.user.userId });
    const latestDsa = await DSAAssessment.findOne({ userId: req.user.userId }).sort({ createdAt: -1 });
    const latestInterview = await InterviewSession.findOne({ userId: req.user.userId, status: 'completed' }).sort({ createdAt: -1 });
    const roadmap = await Roadmap.findOne({ userId: req.user.userId });

    const resumeScore = resume ? resume.atsScore : 70;
    const skillScore = skillGap ? (skillGap.strongSkills.length * 20) : 60;
    const dsaScore = latestDsa ? latestDsa.score : 50;
    const interviewScore = latestInterview ? latestInterview.overallScore : 70;
    const roadmapScore = roadmap ? roadmap.overallProgress : 30;

    const readiness = calculateReadinessScore({
      resumeScore,
      skillScore,
      dsaScore,
      interviewScore,
      roadmapScore
    });

    const context = {
      targetRole: profile ? profile.targetRole : 'Software Development Engineer',
      readinessScore: readiness.totalScore,
      skills: profile ? profile.skills : [],
      resumeScore,
      topGaps: skillGap ? skillGap.highPriorityGaps : ['SQL', 'Docker'],
      dsaWeakTopics: latestDsa ? latestDsa.weakTopics : ['Trees', 'DP'],
      roadmapProgress: roadmapScore
    };

    // Route to AI Mentor orchestrator
    const aiReply = await aiOrchestrator.routeRequest('mentor', {
      message,
      context
    });

    // Save assistant message
    const assistantMsg = await ChatMessage.create({
      userId: req.user.userId,
      role: 'assistant',
      content: aiReply,
      contextSnapshot: {
        targetRole: context.targetRole,
        readinessScore: context.readinessScore,
        topGaps: context.topGaps
      }
    });

    res.status(201).json({
      success: true,
      userMessage: userMsg,
      replyMessage: assistantMsg
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getChatHistory,
  sendMessage
};
