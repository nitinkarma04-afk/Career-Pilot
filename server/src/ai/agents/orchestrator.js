const resumeAgent = require('./resumeAgent');
const dsaAgent = require('./dsaAgent');
const interviewAgent = require('./interviewAgent');
const { generateText } = require('../llmClient');

class AIOrchestrator {
  async routeRequest(domain, payload) {
    switch (domain) {
      case 'resume':
        return await resumeAgent.analyzeResume(payload.text, payload.targetRole, payload.jobDescription);
      case 'dsa':
        return dsaAgent.analyzePerformance(payload);
      case 'interview_generate':
        return await interviewAgent.generateQuestions(payload.targetRole, payload.type, payload.difficulty);
      case 'interview_evaluate':
        return await interviewAgent.evaluateAnswers(payload);
      case 'mentor':
        const prompt = `Student Profile & Analytics Context:\n${JSON.stringify(payload.context, null, 2)}\n\nStudent Message:\n${payload.message}`;
        return await generateText(prompt, { task: 'mentor_chat', agent: 'mentor_advisor' });
      default:
        throw new Error(`Unknown AI domain: ${domain}`);
    }
  }
}

module.exports = new AIOrchestrator();
