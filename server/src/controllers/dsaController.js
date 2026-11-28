const DSAProblem = require('../models/DSAProblem');
const DSAAssessment = require('../models/DSAAssessment');
const Roadmap = require('../models/Roadmap');
const { processDSAFeedback } = require('../services/dsaFeedbackService');

const getProblems = async (req, res, next) => {
  try {
    const problems = await DSAProblem.find({});
    res.json({ success: true, count: problems.length, problems });
  } catch (error) {
    next(error);
  }
};

const submitAssessment = async (req, res, next) => {
  try {
    const { answers } = req.body; // Array of { problemId, selectedOption }
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: 'Answers array is required' });
    }

    const problemIds = answers.map(a => a.problemId);
    const problems = await DSAProblem.find({ problemId: { $in: problemIds } });
    const problemMap = new Map(problems.map(p => [p.problemId, p]));

    let correctCount = 0;
    const evaluatedAnswers = [];
    const topicStats = {};

    answers.forEach(ans => {
      const prob = problemMap.get(ans.problemId);
      const topic = prob ? prob.topic : 'General';
      const isCorrect = prob ? ans.selectedOption === prob.correctOptionIndex : false;

      if (isCorrect) correctCount += 1;

      evaluatedAnswers.push({
        problemId: ans.problemId,
        selectedOption: ans.selectedOption,
        isCorrect,
        topic
      });

      if (!topicStats[topic]) {
        topicStats[topic] = { total: 0, correct: 0 };
      }
      topicStats[topic].total += 1;
      if (isCorrect) topicStats[topic].correct += 1;
    });

    const topicBreakdown = Object.keys(topicStats).map(t => ({
      topic: t,
      total: topicStats[t].total,
      correct: topicStats[t].correct,
      percentage: Math.round((topicStats[t].correct / topicStats[t].total) * 100)
    }));

    const totalQuestions = answers.length;
    const score = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);

    const assessmentRecord = await DSAAssessment.create({
      userId: req.user.userId,
      score,
      totalQuestions,
      correctAnswers: correctCount,
      answers: evaluatedAnswers,
      topicBreakdown,
      weakTopics: topicBreakdown.filter(tb => tb.percentage < 50).map(tb => tb.topic)
    });

    // Trigger DSA Feedback Loop onto Roadmap
    const existingRoadmap = await Roadmap.findOne({ userId: req.user.userId });
    const feedbackResult = processDSAFeedback(assessmentRecord, existingRoadmap);

    if (existingRoadmap && feedbackResult.weakTopics.length > 0) {
      await existingRoadmap.save();
    }

    res.status(201).json({
      success: true,
      message: 'DSA Assessment completed',
      assessment: assessmentRecord,
      weakTopics: feedbackResult.weakTopics,
      recommendedActions: feedbackResult.recommendedActions
    });
  } catch (error) {
    next(error);
  }
};

const getAssessmentHistory = async (req, res, next) => {
  try {
    const history = await DSAAssessment.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json({ success: true, history });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProblems,
  submitAssessment,
  getAssessmentHistory
};
