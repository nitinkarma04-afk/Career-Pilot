const InterviewSession = require('../models/InterviewSession');
const StudentProfile = require('../models/StudentProfile');
const aiOrchestrator = require('../ai/agents/orchestrator');

const startSession = async (req, res, next) => {
  try {
    const { targetRole, type, difficulty } = req.body;
    const profile = await StudentProfile.findOne({ userId: req.user.userId });
    const selectedRole = targetRole || (profile ? profile.targetRole : 'Software Development Engineer');

    const generatedQuestions = await aiOrchestrator.routeRequest('interview_generate', {
      targetRole: selectedRole,
      type: type || 'Technical',
      difficulty: difficulty || 'Entry'
    });

    const session = await InterviewSession.create({
      userId: req.user.userId,
      targetRole: selectedRole,
      type: type || 'Technical',
      difficulty: difficulty || 'Entry',
      questions: generatedQuestions,
      status: 'in_progress'
    });

    res.status(201).json({ success: true, session });
  } catch (error) {
    next(error);
  }
};

const submitSessionAnswers = async (req, res, next) => {
  try {
    const { sessionId, answers } = req.body; // answers = [{ questionId, studentAnswer }]
    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Interview session not found' });
    }

    const answerMap = new Map(answers.map(a => [a.questionId, a.studentAnswer]));
    session.questions.forEach(q => {
      if (answerMap.has(q.questionId)) {
        q.studentAnswer = answerMap.get(q.questionId);
      }
    });

    // Run AI Evaluation
    const evaluation = await aiOrchestrator.routeRequest('interview_evaluate', session);

    session.technicalScore = evaluation.technicalScore || 75;
    session.communicationScore = evaluation.communicationScore || 80;
    session.overallScore = evaluation.overallScore || 78;
    session.strengths = evaluation.strengths || ['Clear responses'];
    session.weaknesses = evaluation.weaknesses || ['Could give more technical depth'];
    session.improvementSuggestions = evaluation.improvementSuggestions || ['Practice explaining system trade-offs'];
    session.status = 'completed';
    session.completedAt = new Date();

    await session.save();

    res.json({ success: true, message: 'Interview session evaluated', session });
  } catch (error) {
    next(error);
  }
};

const getSessions = async (req, res, next) => {
  try {
    const sessions = await InterviewSession.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json({ success: true, sessions });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  startSession,
  submitSessionAnswers,
  getSessions
};
