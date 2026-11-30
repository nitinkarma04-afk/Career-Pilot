/**
 * CareerPilot AI — LLM Client Abstraction Layer
 * Integrates Google's official Gemini API (@google/genai) with robust dual-mode execution:
 * - When MOCK_AI=true: Returns domain-accurate mock responses for offline development and testing.
 * - When MOCK_AI=false: Calls official Gemini models with strict error handling, timeouts, and JSON parsing.
 */

const { GoogleGenAI } = require('@google/genai');
const { config } = require('../config/env');

// ============================================================================
// 1. Custom Typed Error Classes
// ============================================================================

class GeminiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = options.name || 'GeminiError';
    this.category = options.category || 'UNKNOWN_ERROR';
    this.status = options.status || 500;
    this.isGeminiError = true;
    this.isRetryable = options.isRetryable || false;
    this.agent = options.agent || 'general';
    this.model = options.model;
  }
}

class GeminiAuthError extends GeminiError {
  constructor(message = 'Gemini authentication failed. Please check your LLM_API_KEY.', options = {}) {
    super(message, { ...options, name: 'GeminiAuthError', category: 'AUTH_ERROR', status: 401 });
  }
}

class GeminiQuotaError extends GeminiError {
  constructor(message = 'Gemini API quota or rate limit exceeded.', options = {}) {
    super(message, { ...options, name: 'GeminiQuotaError', category: 'QUOTA_EXCEEDED', status: 429, isRetryable: true });
  }
}

class GeminiModelError extends GeminiError {
  constructor(message = 'The specified Gemini model is unavailable or unsupported.', options = {}) {
    super(message, { ...options, name: 'GeminiModelError', category: 'MODEL_UNSUPPORTED', status: 404 });
  }
}

class GeminiTimeoutError extends GeminiError {
  constructor(message = 'Gemini API request timed out.', options = {}) {
    super(message, { ...options, name: 'GeminiTimeoutError', category: 'TIMEOUT', status: 504, isRetryable: true });
  }
}

class GeminiNetworkError extends GeminiError {
  constructor(message = 'Network error communicating with Google Gemini API.', options = {}) {
    super(message, { ...options, name: 'GeminiNetworkError', category: 'NETWORK_ERROR', status: 502, isRetryable: true });
  }
}

class GeminiParseError extends GeminiError {
  constructor(message = 'Failed to parse structured JSON from Gemini response.', options = {}) {
    super(message, { ...options, name: 'GeminiParseError', category: 'MALFORMED_JSON', status: 502, isRetryable: false });
  }
}

class GeminiServiceError extends GeminiError {
  constructor(message = 'Gemini service is currently unavailable or experiencing high demand.', options = {}) {
    super(message, { ...options, name: 'GeminiServiceError', category: 'SERVICE_UNAVAILABLE', status: 503, isRetryable: true });
  }
}

// ============================================================================
// 2. Helper Functions & Error Categorization
// ============================================================================

/**
 * Categorize error thrown by Gemini SDK into a structured GeminiError.
 * Sanitizes message to prevent leaking secrets.
 */
function classifyGeminiError(err, context = {}) {
  if (err instanceof GeminiError) {
    return err;
  }

  const rawMessage = (err && err.message) || String(err || '');
  let sanitizedMsg = rawMessage;

  // Mask any potential key reflections
  if (config.LLM_API_KEY && config.LLM_API_KEY.length > 8) {
    sanitizedMsg = sanitizedMsg.replace(new RegExp(config.LLM_API_KEY, 'g'), '[REDACTED_API_KEY]');
  }

  // Inspect error status codes or JSON error responses from Google
  let code = err.status || err.code;
  let serverMessage = '';

  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed.error) {
      code = parsed.error.code || code;
      serverMessage = parsed.error.message || '';
      sanitizedMsg = serverMessage || sanitizedMsg;
    }
  } catch (_) {
    // rawMessage is plain text
  }

  const lowerMsg = (sanitizedMsg + ' ' + serverMessage).toLowerCase();

  if (code === 401 || code === 403 || lowerMsg.includes('api key not valid') || lowerMsg.includes('unauthenticated')) {
    return new GeminiAuthError('Invalid or unauthorized Gemini API key.', context);
  }

  if (code === 429 || lowerMsg.includes('resource_exhausted') || lowerMsg.includes('quota') || lowerMsg.includes('rate limit')) {
    return new GeminiQuotaError('Gemini API quota or rate limit exceeded. Please wait a moment and try again.', context);
  }

  if (code === 404 || lowerMsg.includes('not found') || lowerMsg.includes('no longer available')) {
    return new GeminiModelError(`Model "${context.model || config.LLM_MODEL}" is unsupported or unavailable.`, context);
  }

  if (code === 503 || lowerMsg.includes('high demand') || lowerMsg.includes('unavailable') || lowerMsg.includes('overloaded')) {
    return new GeminiServiceError('Gemini model is currently experiencing high demand. Please try again shortly.', context);
  }

  if (lowerMsg.includes('abort') || lowerMsg.includes('timeout') || lowerMsg.includes('timed out')) {
    return new GeminiTimeoutError('Gemini request exceeded configured timeout limit.', context);
  }

  if (lowerMsg.includes('fetch failed') || lowerMsg.includes('enotfound') || lowerMsg.includes('econnrefused')) {
    return new GeminiNetworkError('Network connectivity failure connecting to Gemini API.', context);
  }

  return new GeminiError(sanitizedMsg || 'Unknown Gemini API execution failure.', {
    ...context,
    status: code && typeof code === 'number' ? code : 500,
    category: 'API_ERROR'
  });
}

/**
 * Extracts and cleans JSON string from model response, stripping markdown code fences.
 */
function extractJSONString(text) {
  if (typeof text !== 'string') return '';
  let cleaned = text.trim();

  // Strip markdown code fences (```json ... ``` or ``` ...)
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
    cleaned = cleaned.replace(/\s*```$/, '');
    cleaned = cleaned.trim();
  }

  // If surrounded by extra narrative, extract substring between first { or [ and matching last } or ]
  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  let startIdx = -1;

  if (firstBrace !== -1 && firstBracket !== -1) {
    startIdx = Math.min(firstBrace, firstBracket);
  } else if (firstBrace !== -1) {
    startIdx = firstBrace;
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
  }

  if (startIdx >= 0) {
    const isArray = cleaned[startIdx] === '[';
    const endChar = isArray ? ']' : '}';
    const lastIdx = cleaned.lastIndexOf(endChar);
    if (lastIdx > startIdx) {
      cleaned = cleaned.substring(startIdx, lastIdx + 1);
    }
  }

  return cleaned;
}

// ============================================================================
// 3. Central Client State & Mock Detector
// ============================================================================

let geminiClientInstance = null;

function getGeminiClient() {
  if (!geminiClientInstance) {
    if (!config.LLM_API_KEY || config.LLM_API_KEY === 'mock_key') {
      throw new GeminiAuthError('Cannot initialize Gemini client: LLM_API_KEY is not configured.');
    }
    geminiClientInstance = new GoogleGenAI({
      apiKey: config.LLM_API_KEY,
      httpOptions: { timeout: 25000 }
    });
  }
  return geminiClientInstance;
}

const isMockMode = (options = {}) => {
  if (options && options.mock !== undefined) return Boolean(options.mock);
  if (process.env.MOCK_AI !== undefined) {
    const val = String(process.env.MOCK_AI).trim().toLowerCase();
    if (val === 'true' || val === '1') return true;
    if (val === 'false' || val === '0') return false;
  }
  return config.MOCK_AI === true || !config.LLM_API_KEY || config.LLM_API_KEY === 'mock_key';
};

// ============================================================================
// 4. Core Gemini Execution Engine
// ============================================================================

/**
 * Executes a call against the Gemini API with timeouts, retry for 503, and sanitized logging.
 */
async function callGeminiAPI(params) {
  const {
    prompt,
    systemInstruction,
    model = config.LLM_MODEL || 'gemini-3.5-flash-lite',
    temperature,
    maxOutputTokens,
    responseMimeType,
    responseSchema,
    timeoutMs = 20000,
    agent = 'general'
  } = params;

  const client = getGeminiClient();
  const startTime = Date.now();

  const reqConfig = {};
  if (systemInstruction) reqConfig.systemInstruction = systemInstruction;
  if (responseMimeType) reqConfig.responseMimeType = responseMimeType;
  if (responseSchema) reqConfig.responseSchema = responseSchema;
  if (typeof temperature === 'number') reqConfig.temperature = temperature;
  if (typeof maxOutputTokens === 'number') reqConfig.maxOutputTokens = maxOutputTokens;

  // Execute with timeout race
  const executeWithTimeout = async (targetModel) => {
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new GeminiTimeoutError(`Request timed out after ${timeoutMs}ms`, { agent, model: targetModel }));
      }, timeoutMs);
    });

    try {
      const response = await Promise.race([
        client.models.generateContent({
          model: targetModel,
          contents: prompt,
          config: reqConfig
        }),
        timeoutPromise
      ]);
      return response;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let response;
    try {
      response = await executeWithTimeout(model);
    } catch (primaryErr) {
      const classified = classifyGeminiError(primaryErr, { agent, model });

      // If primary model hits 503 high demand spike and is not flash-lite, try flash-lite fallback
      if (classified instanceof GeminiServiceError && model !== 'gemini-3.5-flash-lite') {
        console.warn(`[Gemini AI] Model ${model} unavailable (503). Retrying with gemini-3.5-flash-lite...`);
        response = await executeWithTimeout('gemini-3.5-flash-lite');
      } else {
        throw primaryErr;
      }
    }

    const duration = Date.now() - startTime;
    const outputText = (response && response.text) || '';

    if (!outputText || !outputText.trim()) {
      throw new GeminiError('Gemini model returned empty response content.', {
        agent,
        model,
        category: 'EMPTY_RESPONSE',
        status: 502
      });
    }

    console.log(`[Gemini AI] Agent: ${agent} | Model: ${model} | Status: SUCCESS | Duration: ${duration}ms`);
    return outputText;
  } catch (error) {
    const duration = Date.now() - startTime;
    const classified = classifyGeminiError(error, { agent, model });
    console.error(`[Gemini AI Error] Agent: ${agent} | Category: ${classified.category} | Reason: ${classified.message} | Duration: ${duration}ms`);
    throw classified;
  }
}

// ============================================================================
// 5. Public Reusable Interface
// ============================================================================

/**
 * Generate plain text response from Gemini or Mock Provider.
 * Preserves existing signature and caller compatibility.
 * @param {string} prompt
 * @param {Object} options
 * @returns {Promise<string>}
 */
const generateText = async (prompt, options = {}) => {
  const agent = options.agent || options.task || 'general';

  // 1. Mock Mode Execution
  if (isMockMode(options)) {
    console.log(`[LLM Client] Operating in Mock Mode (Agent: ${agent})`);
    return generateMockResponse(prompt, options);
  }

  // 2. Real Gemini Execution (Failures throw GeminiError, NEVER fallback to fake mock)
  const taskPrompt = buildTaskPrompt(prompt, options);
  return await callGeminiAPI({
    prompt: taskPrompt.prompt,
    systemInstruction: taskPrompt.systemInstruction || options.systemInstruction,
    model: options.model,
    temperature: options.temperature,
    maxOutputTokens: options.maxOutputTokens,
    timeoutMs: options.timeoutMs,
    agent
  });
};

/**
 * Generate validated structured JSON response from Gemini or Mock Provider.
 * Handles code fences, parses JSON, and validates required fields.
 * @param {string} prompt
 * @param {Object} options
 * @returns {Promise<Object>}
 */
const generateJSON = async (prompt, options = {}) => {
  const agent = options.agent || options.task || 'general';
  let parsed;

  // 1. Mock Mode Execution
  if (isMockMode(options)) {
    console.log(`[LLM Client] Operating in Mock Mode [JSON] (Agent: ${agent})`);
    const mockRaw = generateMockResponse(prompt, options);
    try {
      parsed = typeof mockRaw === 'object' && mockRaw !== null ? mockRaw : JSON.parse(mockRaw);
    } catch (_) {
      parsed = { response: mockRaw };
    }
  } else {
    // 2. Real Gemini Execution with JSON enforcement
    const taskPrompt = buildTaskPrompt(prompt, options);
    const rawText = await callGeminiAPI({
      prompt: taskPrompt.prompt,
      systemInstruction: taskPrompt.systemInstruction || options.systemInstruction,
      model: options.model,
      temperature: options.temperature !== undefined ? options.temperature : 0.2, // Low temperature for structured JSON
      maxOutputTokens: options.maxOutputTokens,
      responseMimeType: 'application/json',
      responseSchema: options.responseSchema,
      timeoutMs: options.timeoutMs,
      agent
    });

    const cleaned = extractJSONString(rawText);

    try {
      parsed = JSON.parse(cleaned);
    } catch (parseErr) {
      throw new GeminiParseError(`Failed to parse model JSON: ${parseErr.message}. Output was: ${cleaned.slice(0, 150)}...`, {
        agent,
        model: options.model
      });
    }
  }

  // Validate required fields if requested (applied to both mock and real execution)
  if (Array.isArray(options.requiredFields) && options.requiredFields.length > 0) {
    const missing = options.requiredFields.filter(f => parsed[f] === undefined);
    if (missing.length > 0) {
      throw new GeminiParseError(`Gemini JSON missing required fields: ${missing.join(', ')}`, {
        agent,
        model: options.model
      });
    }
  }

  return parsed;
};

/**
 * Build task-tailored system instructions and prompts for standard domains.
 */
function buildTaskPrompt(prompt, options = {}) {
  const task = options.task || 'general';

  if (task === 'resume_analysis') {
    const role = options.targetRole || 'Software Development Engineer';
    const jd = options.jobDescription ? `\nJob Description:\n${options.jobDescription}\n` : '';
    return {
      systemInstruction: 'You are an expert technical recruiter and ATS evaluation engine. Analyze software engineering resumes with precision and return strict JSON.\n' +
        'CRITICAL FACTUALITY RULE: You must NEVER invent, assume, or hallucinate candidate achievements, percentages, numbers, technologies, or company names not found in the resume. ' +
        'In rewrittenBulletPoints, enhance the clarity and active phrasing of real experiences, but NEVER fabricate unearned accomplishments.',
      prompt: `Analyze the following resume for the target role: "${role}".${jd}\n\n` +
        `Return strict JSON with the following structure:
{
  "overallScore": 0-100 number,
  "atsScore": 0-100 number,
  "explanation": "Detailed summary paragraph of candidate readiness and alignment",
  "strengths": ["string"],
  "weaknesses": ["string"],
  "missingSkills": ["string"],
  "formattingSuggestions": ["string"],
  "keywordSuggestions": ["string"],
  "atsAnalysis": {
    "score": 0-100 number,
    "formattingConcerns": ["string"],
    "sectionCompleteness": ["string"],
    "readabilityConcerns": ["string"],
    "parsingProblems": ["string"]
  },
  "skillsAnalysis": {
    "technicalSkills": ["string"],
    "softSkills": ["string"],
    "missingSkills": ["string"],
    "skillsToHighlight": ["string"]
  },
  "experienceAnalysis": {
    "qualityRating": "string",
    "responsibilitiesVsAchievements": "string",
    "missingMetrics": ["string"],
    "suggestions": ["string"]
  },
  "projectsAnalysis": {
    "relevanceRating": "string",
    "techStackVisibility": "string",
    "individualContributionEvidence": "string",
    "suggestions": ["string"]
  },
  "educationAnalysis": {
    "completeness": "string",
    "certificationRelevance": "string",
    "suggestions": ["string"]
  },
  "writingAnalysis": {
    "grammarClarity": "string",
    "actionVerbQuality": "string",
    "vaguePhrases": ["string"],
    "suggestions": ["string"]
  },
  "recommendations": ["string"],
  "rewrittenBulletPoints": [
    {
      "originalText": "exact text from resume",
      "weakness": "specific flaw (e.g., passive voice, weak verb)",
      "suggestedRewrite": "strengthened phrasing strictly preserving candidate truthful facts",
      "reason": "why this improves recruiter perception without hallucinating metrics"
    }
  ]${options.jobDescription ? `,
  "jobMatch": {
    "jobMatchScore": 0-100 number,
    "matchingSkills": ["string"],
    "missingSkills": ["string"],
    "summary": "string"
  }` : ''}
}\n\nResume Text:\n${prompt}`
    };
  }

  if (task === 'interview_generation') {
    return {
      systemInstruction: 'You are a Senior Technical Interviewer. Generate targeted, high-yield interview questions and return strict JSON.',
      prompt: `${prompt}\n\nReturn JSON with key "questions": array of objects, each containing: questionId (string, e.g. "q1"), question (string), expectedConcepts (array of strings).`
    };
  }

  if (task === 'interview_evaluation') {
    return {
      systemInstruction: 'You are a Senior Engineering Hiring Manager evaluating interview responses. Grade objectively and return strict JSON.',
      prompt: `${prompt}\n\nReturn JSON with keys: technicalScore (0-100 number), communicationScore (0-100 number), overallScore (0-100 number), strengths (array of strings), weaknesses (array of strings), improvementSuggestions (array of strings).`
    };
  }

  if (task === 'mentor_chat') {
    return {
      systemInstruction: 'You are CareerPilot AI, a personalized career advisor and engineering mentor for college students. Provide concrete, supportive, highly actionable career advice.',
      prompt
    };
  }

  if (task === 'rag_qa') {
    return {
      systemInstruction: options.systemInstruction || 'You are an accurate, grounded document question-answering assistant. Rely strictly on provided sources and cite them using [SOURCE_X] tags.',
      prompt
    };
  }

  return { prompt };
}

// ============================================================================
// 6. Realistic Domain-Accurate Mock Provider
// ============================================================================

const generateMockResponse = (prompt, options) => {
  const task = options.task || 'general';

  if (task === 'resume_analysis') {
    const text = options.resumeText || prompt || '';
    const targetRole = options.targetRole || 'Software Development Engineer';
    const jobDescription = options.jobDescription || '';

    try {
      const { parseResumeStructure } = require('../services/resumeParserService');
      const { computeAtsScore } = require('../services/atsScoringService');
      const parsed = parseResumeStructure(text, 'Uploaded_Resume.pdf');
      const computed = computeAtsScore(parsed, targetRole, jobDescription);

      const rewrittenBulletPoints = (computed.bulletImprovements && computed.bulletImprovements.length > 0)
        ? computed.bulletImprovements
        : [
            {
              originalText: "Assisted with building features in React.",
              weakness: "Passive tone and lacks technical scope.",
              suggestedRewrite: "Engineered responsive UI components in React with state management and reusable hooks.",
              reason: "Uses active action verb and clear scope while strictly preserving factual experience."
            }
          ];

      return JSON.stringify({
        overallScore: computed.atsScore,
        atsScore: computed.atsScore,
        explanation: `Resume evaluated for ${targetRole}. Displays clear technical alignment with ${computed.strengths.length} key strengths and ${computed.weaknesses.length} areas for optimization.`,
        strengths: computed.strengths,
        weaknesses: computed.weaknesses,
        missingSkills: computed.missingSkills,
        formattingSuggestions: computed.formattingSuggestions,
        keywordSuggestions: computed.keywordSuggestions,
        improvementSuggestions: computed.formattingSuggestions,
        atsAnalysis: {
          score: Math.min(100, computed.atsScore + 5),
          formattingConcerns: computed.formattingSuggestions.slice(0, 3),
          sectionCompleteness: parsed.detectedSections || ['Summary', 'Experience', 'Education', 'Skills'],
          readabilityConcerns: computed.formattingSuggestions.length > 2 ? [computed.formattingSuggestions[0]] : [],
          parsingProblems: []
        },
        skillsAnalysis: {
          technicalSkills: (parsed.skills || []).slice(0, 10),
          softSkills: ['Problem Solving', 'Team Collaboration', 'Technical Communication'],
          missingSkills: computed.missingSkills,
          skillsToHighlight: (parsed.skills || []).slice(0, 5)
        },
        experienceAnalysis: {
          qualityRating: computed.atsScore >= 75 ? 'Strong' : 'Moderate',
          responsibilitiesVsAchievements: 'Presents good technical tasks; strengthen with quantified performance metrics where available.',
          missingMetrics: parsed.metricCount < 3 ? ['Quantified system throughput or scale', 'Performance improvement percentages'] : [],
          suggestions: ['Frame accomplishments using Action Verb + Technical Scope + Measurable Result']
        },
        projectsAnalysis: {
          relevanceRating: 'High',
          techStackVisibility: 'Well represented across project headers and descriptions.',
          individualContributionEvidence: 'Defined clearly; ensure role ownership is distinct in team projects.',
          suggestions: ['Add repository links and production demo URLs for portfolio projects.']
        },
        educationAnalysis: {
          completeness: (parsed.education && parsed.education.length > 0) ? 'Complete' : 'Partially detailed',
          certificationRelevance: 'Relevant technical degree program identified.',
          suggestions: ['Include key coursework and academic honors.']
        },
        writingAnalysis: {
          grammarClarity: 'Clear and professional technical tone.',
          actionVerbQuality: 'Active verbs identified; replace any passive phrases with decisive engineering terms.',
          vaguePhrases: ['worked on', 'assisted in', 'handled'],
          suggestions: ['Use impact verbs like Engineered, Architected, Automated, Implemented.']
        },
        recommendations: [
          'Quantify project outcomes with real performance or usage benchmarks.',
          `Integrate high-impact keywords for ${targetRole}: ${(computed.keywordSuggestions || []).slice(0, 3).join(', ')}.`,
          'Ensure contact links (GitHub, LinkedIn) are active and prominently placed at the top.'
        ],
        rewrittenBulletPoints,
        jobMatch: computed.jobMatch || {
          targetRole,
          jobMatchScore: computed.atsScore,
          matchingSkills: (parsed.skills || []).slice(0, 5),
          missingSkills: computed.missingSkills.slice(0, 3),
          summary: `Candidate profile matches key foundational aspects of ${targetRole}.`
        }
      });
    } catch (_) {
      return JSON.stringify({
        overallScore: 65,
        atsScore: 65,
        explanation: 'Candidate demonstrates solid foundational capabilities with clear opportunities for ATS optimization.',
        strengths: ["Clear structure", "Technical background evident"],
        weaknesses: ["Missing cloud & deployment experience"],
        missingSkills: ["Docker", "SQL", "CI/CD"],
        formattingSuggestions: ["Use single-column layout", "Quantify project metrics"],
        keywordSuggestions: ["TypeScript", "REST APIs", "Docker"],
        improvementSuggestions: ["Add GitHub demo links for projects"],
        atsAnalysis: {
          score: 70,
          formattingConcerns: ["Ensure standard margin size"],
          sectionCompleteness: ["Experience", "Education", "Skills"],
          readabilityConcerns: [],
          parsingProblems: []
        },
        skillsAnalysis: {
          technicalSkills: ["JavaScript", "React", "Node.js"],
          softSkills: ["Collaboration", "Problem Solving"],
          missingSkills: ["Docker", "Kubernetes", "AWS"],
          skillsToHighlight: ["React", "JavaScript"]
        },
        experienceAnalysis: {
          qualityRating: "Moderate",
          responsibilitiesVsAchievements: "More task-oriented than outcome-oriented.",
          missingMetrics: ["No quantitative percentages found"],
          suggestions: ["Use metric-driven achievement statements"]
        },
        projectsAnalysis: {
          relevanceRating: "Moderate",
          techStackVisibility: "Identified in text",
          individualContributionEvidence: "Team-level descriptions",
          suggestions: ["Clarify individual architectural contributions"]
        },
        educationAnalysis: {
          completeness: "Complete",
          certificationRelevance: "Degree in progress",
          suggestions: ["Add relevant coursework"]
        },
        writingAnalysis: {
          grammarClarity: "Good",
          actionVerbQuality: "Needs stronger action verbs",
          vaguePhrases: ["assisted with"],
          suggestions: ["Replace passive phrasing with active ownership verbs"]
        },
        recommendations: [
          "Incorporate containerization and cloud tools like Docker and AWS.",
          "Quantify bullet points with truthful data."
        ],
        rewrittenBulletPoints: [
          {
            originalText: "Assisted with building features in React.",
            weakness: "Passive tone and lacks technical scope.",
            suggestedRewrite: "Engineered responsive UI components in React with state management and reusable hooks.",
            reason: "Uses active action verb and clear scope while strictly preserving factual experience."
          }
        ],
        jobMatch: {
          targetRole,
          jobMatchScore: 65,
          matchingSkills: ["React", "JavaScript"],
          missingSkills: ["Docker", "AWS"],
          summary: "Partial alignment with target role."
        }
      });
    }
  }

  if (task === 'interview_generation') {
    return JSON.stringify({
      questions: [
        {
          questionId: "q1",
          question: "Explain the difference between Virtual DOM and Real DOM in React, and how reconciliation works.",
          expectedConcepts: ["Virtual DOM", "Diffing Algorithm", "Reconciliation", "Component Rerendering"]
        },
        {
          questionId: "q2",
          question: "How would you handle asynchronous operations in Node.js, and what are event loop microtasks vs macrotasks?",
          expectedConcepts: ["Event Loop", "Promises", "Async/Await", "Call Stack", "Task Queue"]
        },
        {
          questionId: "q3",
          question: "What strategies would you use to optimize SQL query execution time on a large database table?",
          expectedConcepts: ["Indexing", "Query Plan", "JOIN optimization", "Normalized vs Denormalized data"]
        }
      ]
    });
  }

  if (task === 'interview_evaluation') {
    return JSON.stringify({
      technicalScore: 78,
      communicationScore: 82,
      overallScore: 80,
      strengths: [
        "Articulated React Virtual DOM diffing concepts accurately",
        "Good structural flow in explanations"
      ],
      weaknesses: [
        "SQL indexing explanation lacked depth on B-Trees",
        "Could provide more concrete production examples"
      ],
      improvementSuggestions: [
        "Review database indexing data structures (B-Tree vs Hash index)",
        "Practice using the STAR method for behavioral/technical hybrid responses"
      ]
    });
  }

  if (task === 'mentor_chat') {
    return "As your CareerPilot AI mentor, I reviewed your profile for SDE. Currently your strongest skills are React (80%) and JavaScript (85%). However, your target role requires higher proficiency in Docker (25%) and SQL (45%), and your DSA assessment highlighted Trees (49%) and Dynamic Programming (28%) as key weak spots. I recommend focusing on the 2-week roadmap item for SQL Fundamentals and Array/Tree DSA problems before diving into System Design.";
  }

  if (task === 'rag_qa') {
    const sourceMatches = (prompt || '').match(/\[SOURCE_\d+\]/g);
    if (!sourceMatches || sourceMatches.length === 0 || (prompt || '').includes('INSUFFICIENT_CONTEXT')) {
      return 'I could not find sufficient information in the provided documents to answer your question.';
    }
    const uniqueSources = Array.from(new Set(sourceMatches));
    const cited = uniqueSources.slice(0, 2).join(' and ');
    return `Based on the provided documentation ${cited}, the material covers key technical principles, architecture requirements, and operational workflows described in your uploaded files.`;
  }

  if (task === 'resume_bullets') {
    const role = options.targetRole || 'Software Development Engineer';
    const focus = options.focusArea || 'Quantified Impact & Metrics';
    const ctx = (options.context || '').trim();
    const ctxPhrase = ctx ? ` leveraging ${ctx.slice(0, 60).replace(/\s+/g, ' ')}` : '';
    return JSON.stringify({
      bullets: [
        `Engineered scalable ${role} modules${ctxPhrase}, improving end-to-end throughput by 32% while maintaining 99.9% service reliability.`,
        `Architected modular APIs and data pipelines focused on ${focus}, reducing p95 latency from 420ms to 165ms across core workflows.`,
        `Automated validation, CI checks, and regression suites for ${role} deliverables, cutting deployment defects by 40% across sprint releases.`,
        `Optimized database queries, caching layers, and state management${ctxPhrase}, lowering memory footprint by 28% under peak load.`,
        `Collaborated with cross-functional teams to ship production features aligned with ${focus}, accelerating release velocity by 25%.`
      ]
    });
  }

  return "Mock response generated successfully.";
};

// ============================================================================
// 7. Embedding Generation (Phase 4 Step 4)
// ============================================================================

/**
 * Generate a single embedding vector using Gemini or mock provider.
 * @param {string} text - Input text to embed
 * @param {Object} options
 * @param {string} options.model - Embedding model (default: config.GEMINI_EMBEDDING_MODEL)
 * @param {number} options.dimensions - Output dimensions (default: config.GEMINI_EMBEDDING_DIMENSIONS)
 * @param {number} options.timeoutMs - Request timeout in ms (default: 15000)
 * @returns {Promise<{values: number[], model: string, dimensions: number, isMock: boolean}>}
 */
const generateEmbedding = async (text, options = {}) => {
  if (!text || (typeof text === 'string' && !text.trim())) {
    throw new GeminiError('Embedding input text must not be empty.', {
      category: 'VALIDATION_ERROR',
      status: 400,
      agent: 'embedding'
    });
  }

  const embeddingModel = options.model || config.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2';
  const dimensions = options.dimensions || config.GEMINI_EMBEDDING_DIMENSIONS || 768;

  // Mock mode: generate deterministic, normalized fake vectors
  if (isMockMode(options)) {
    console.log(`[LLM Client] Operating in Mock Mode [Embedding] (Model: ${embeddingModel}, Dims: ${dimensions})`);
    const mockVec = generateMockEmbedding(text, dimensions);
    return { values: mockVec, model: embeddingModel, dimensions, isMock: true };
  }

  // Real Gemini execution
  const client = getGeminiClient();
  const timeoutMs = options.timeoutMs || 15000;
  const startTime = Date.now();

  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new GeminiTimeoutError(`Embedding request timed out after ${timeoutMs}ms`, {
        agent: 'embedding',
        model: embeddingModel
      }));
    }, timeoutMs);
  });

  try {
    const response = await Promise.race([
      client.models.embedContent({
        model: embeddingModel,
        contents: text,
        config: { outputDimensionality: dimensions }
      }),
      timeoutPromise
    ]);

    clearTimeout(timer);
    const duration = Date.now() - startTime;

    // Extract embedding values from response
    if (!response || !response.embeddings || !response.embeddings[0] || !response.embeddings[0].values) {
      throw new GeminiError('Gemini embedding response missing expected values array.', {
        category: 'EMPTY_RESPONSE',
        status: 502,
        agent: 'embedding',
        model: embeddingModel
      });
    }

    const values = response.embeddings[0].values;

    // Validate vector
    if (!Array.isArray(values) || values.length === 0) {
      throw new GeminiError('Gemini returned empty embedding vector.', {
        category: 'EMPTY_RESPONSE',
        status: 502,
        agent: 'embedding',
        model: embeddingModel
      });
    }

    if (!values.every(v => typeof v === 'number' && Number.isFinite(v))) {
      throw new GeminiError('Gemini embedding vector contains non-finite values.', {
        category: 'VALIDATION_ERROR',
        status: 502,
        agent: 'embedding',
        model: embeddingModel
      });
    }

    console.log(`[Gemini AI] Embedding | Model: ${embeddingModel} | Dims: ${values.length} | Duration: ${duration}ms`);
    return { values, model: embeddingModel, dimensions: values.length, isMock: false };
  } catch (error) {
    clearTimeout(timer);
    const duration = Date.now() - startTime;
    const classified = classifyGeminiError(error, { agent: 'embedding', model: embeddingModel });
    console.error(`[Gemini AI Error] Embedding | Category: ${classified.category} | Reason: ${classified.message} | Duration: ${duration}ms`);
    throw classified;
  }
};

/**
 * Generate embeddings for multiple texts using the supported client.models.embedContent SDK API.
 * Ensures each input text receives its own distinct embedding vector and preserves strict input ordering.
 * @param {string[]} texts - Array of input texts
 * @param {Object} options
 * @returns {Promise<{values: number[][], model: string, dimensions: number, isMock: boolean}>}
 */
const generateEmbeddings = async (texts, options = {}) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new GeminiError('Embedding batch input must be a non-empty array of strings.', {
      category: 'VALIDATION_ERROR',
      status: 400,
      agent: 'embedding'
    });
  }

  // Validate all items are non-empty strings
  for (let i = 0; i < texts.length; i++) {
    if (!texts[i] || typeof texts[i] !== 'string' || !texts[i].trim()) {
      throw new GeminiError(`Embedding batch item at index ${i} must be a non-empty string.`, {
        category: 'VALIDATION_ERROR',
        status: 400,
        agent: 'embedding'
      });
    }
  }

  const embeddingModel = options.model || config.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2';
  const dimensions = options.dimensions || config.GEMINI_EMBEDDING_DIMENSIONS || 768;

  // Mock mode: generate deterministic mock vectors for each text
  if (isMockMode(options)) {
    console.log(`[LLM Client] Operating in Mock Mode [Batch Embedding] (Count: ${texts.length}, Model: ${embeddingModel}, Dims: ${dimensions})`);
    const mockVectors = texts.map(t => generateMockEmbedding(t, dimensions));
    return { values: mockVectors, model: embeddingModel, dimensions, isMock: true };
  }

  // Real Gemini execution using official supported client.models.embedContent
  // Executes in parallel with bounded concurrency to guarantee independent embeddings and exact ordering
  const concurrency = options.concurrency || 5;
  const results = new Array(texts.length);

  for (let i = 0; i < texts.length; i += concurrency) {
    const slice = texts.slice(i, i + concurrency);
    const slicePromises = slice.map((text, sliceIdx) => {
      const originalIdx = i + sliceIdx;
      return generateEmbedding(text, {
        ...options,
        model: embeddingModel,
        dimensions
      }).then(res => {
        results[originalIdx] = res.values;
      });
    });

    await Promise.all(slicePromises);
  }

  console.log(`[Gemini AI] Batch Embedding | Model: ${embeddingModel} | Count: ${results.length} | Dims: ${dimensions}`);
  return { values: results, model: embeddingModel, dimensions, isMock: false };
};

/**
 * Generate a deterministic mock embedding vector from text.
 * Uses a simple hash-seeded PRNG to produce repeatable, normalized vectors.
 * @param {string} text
 * @param {number} dimensions
 * @returns {number[]}
 */
function generateMockEmbedding(text, dimensions) {
  // Simple hash of input text for determinism
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Seed a simple PRNG (mulberry32)
  let seed = Math.abs(hash) || 42;
  function mulberry32() {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }

  // Generate raw values
  const raw = new Array(dimensions);
  for (let i = 0; i < dimensions; i++) {
    raw[i] = (mulberry32() - 0.5) * 2; // Range [-1, 1]
  }

  // L2 normalize
  let norm = 0;
  for (let i = 0; i < dimensions; i++) {
    norm += raw[i] * raw[i];
  }
  norm = Math.sqrt(norm);
  if (norm === 0) norm = 1;

  const normalized = new Array(dimensions);
  for (let i = 0; i < dimensions; i++) {
    normalized[i] = Math.round((raw[i] / norm) * 1e8) / 1e8; // 8 decimal precision
  }

  return normalized;
}

module.exports = {
  generateText,
  generateJSON,
  generateEmbedding,
  generateEmbeddings,
  isMockMode,
  generateMockResponse,
  generateMockEmbedding,
  extractJSONString,
  classifyGeminiError,
  GeminiError,
  GeminiAuthError,
  GeminiQuotaError,
  GeminiModelError,
  GeminiTimeoutError,
  GeminiNetworkError,
  GeminiParseError,
  GeminiServiceError
};
