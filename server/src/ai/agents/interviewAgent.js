const { generateJSON, isMockMode } = require('../llmClient');

class InterviewAgent {
  async generateQuestions(targetRole, type, difficulty) {
    const prompt = `Generate 3 ${difficulty} level ${type} interview questions for target role: ${targetRole}`;
    try {
      const result = await generateJSON(prompt, {
        task: 'interview_generation',
        agent: 'interview_generator',
        requiredFields: ['questions']
      });
      return result.questions;
    } catch (err) {
      if (isMockMode()) {
        return [
          {
            questionId: "q1",
            question: "Explain the virtual DOM concept in React.",
            expectedConcepts: ["Virtual DOM", "Diffing"]
          }
        ];
      }
      throw err;
    }
  }

  async evaluateAnswers(sessionData) {
    const prompt = `Evaluate student answers for interview session: ${JSON.stringify(sessionData)}`;
    try {
      const result = await generateJSON(prompt, {
        task: 'interview_evaluation',
        agent: 'interview_evaluator',
        requiredFields: ['technicalScore', 'communicationScore', 'overallScore']
      });
      return result;
    } catch (err) {
      if (isMockMode()) {
        return {
          technicalScore: 75,
          communicationScore: 80,
          overallScore: 77,
          strengths: ["Clear answers"],
          weaknesses: ["Needs more technical depth"],
          improvementSuggestions: ["Practice system design fundamentals"]
        };
      }
      throw err;
    }
  }
}

module.exports = new InterviewAgent();
