class DSAAgent {
  analyzePerformance(assessmentData) {
    const weakTopics = [];
    const recommendations = [];

    if (assessmentData.topicBreakdown) {
      assessmentData.topicBreakdown.forEach(item => {
        if (item.percentage < 50) {
          weakTopics.push(item.topic);
          recommendations.push(`Priority Practice: Focus on ${item.topic} concepts and practice 5 standard problems this week.`);
        }
      });
    }

    return {
      weakTopics,
      recommendations
    };
  }
}

module.exports = new DSAAgent();
