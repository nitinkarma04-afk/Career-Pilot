/**
 * DSA Assessment Feedback Loop Engine
 * Maps DSA performance scores and weak topics (< 50% accuracy) to recommended roadmap tasks & skill gaps.
 */

const processDSAFeedback = (assessmentResult, existingRoadmap) => {
  const weakTopics = [];
  const recommendedActions = [];

  if (assessmentResult.topicBreakdown) {
    assessmentResult.topicBreakdown.forEach(tb => {
      if (tb.percentage < 50) {
        weakTopics.push(tb.topic);
        recommendedActions.push({
          topic: tb.topic,
          score: tb.percentage,
          action: `Complete 5 targeted practice problems in ${tb.topic} this week.`
        });
      }
    });
  }

  // Inject weak topics into roadmap if present
  if (existingRoadmap && existingRoadmap.weeks && weakTopics.length > 0) {
    weakTopics.forEach((topic, idx) => {
      const weekTarget = existingRoadmap.weeks[1] || existingRoadmap.weeks[0]; // inject into Week 2 or Week 1
      if (weekTarget) {
        const taskExists = weekTarget.tasks.some(t => t.title.includes(topic));
        if (!taskExists) {
          weekTarget.tasks.unshift({
            taskId: `dsa-weak-${Date.now()}-${idx}`,
            title: `${topic} Focused Practice`,
            description: `Adaptive Recommendation: Your DSA Assessment showed ${topic} accuracy below 50%. Solve fundamental ${topic} problems.`,
            category: "DSA",
            priority: "High",
            estimatedTime: "3 hours",
            status: "pending",
            completionPercentage: 0
          });
        }
      }
    });
  }

  return {
    weakTopics,
    recommendedActions,
    updatedRoadmap: existingRoadmap
  };
};

module.exports = {
  processDSAFeedback
};
