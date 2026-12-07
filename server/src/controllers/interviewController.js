const InterviewSession = require('../models/InterviewSession');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Resume = require('../models/Resume');
const Roadmap = require('../models/Roadmap');
const { DSA_PROBLEM_BANK } = require('../data/dsaProblemBank');
const { generateJSON, isMockMode } = require('../ai/llmClient');

const extractUserId = (req) =>
  req.user?._id || req.user?.id || req.user?.userId || req.user?.sub || req.userId;

const getIstGreeting = () => {
  const nowUtc = new Date();
  const istMinutes = nowUtc.getUTCHours() * 60 + nowUtc.getUTCMinutes() + 330;
  const istHour = Math.floor((istMinutes % 1440) / 60);
  if (istHour < 12) return 'Good morning';
  if (istHour < 17) return 'Good afternoon';
  return 'Good evening';
};

const mapDurationToMaxTurns = (durationMinutes) => {
  const mins = Number(durationMinutes) || 15;
  if (mins >= 45) return 9;
  if (mins >= 30) return 7;
  return 5;
};

const normalizeDsaDifficulty = (difficulty = 'Medium') => {
  const d = String(difficulty).toLowerCase();
  if (d === 'entry' || d === 'easy') return 'Easy';
  if (d === 'senior' || d === 'hard') return 'Hard';
  return 'Medium';
};

const computeHiringVerdict = (score) => {
  if (score >= 82) return 'Strong Hire';
  if (score >= 68) return 'Hire';
  if (score >= 52) return 'Lean Hire';
  return 'Needs Prep';
};

/**
 * Resilient Gemini wrapper: tries primary model -> gemini-2.0-flash -> gemini-1.5-flash,
 * and immediately returns `fallbackData` if all models hit 503 High Demand, 429 Quota, or timeout.
 */
const callGeminiWithFallback = async (prompt, options = {}, fallbackData = null) => {
  if (isMockMode()) return fallbackData;
  const models = Array.from(
    new Set([
      process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-flash'
    ])
  );
  for (const model of models) {
    try {
      const result = await generateJSON(prompt, { ...options, model });
      if (result && typeof result === 'object') {
        return result;
      }
    } catch (err) {
      console.warn(
        `[Interview AI] Model "${model}" unavailable (${err?.status || err?.category || err?.message}), falling back...`
      );
    }
  }
  return fallbackData;
};

const ROLE_OPENING_QUESTIONS = {
  'MERN Stack Developer': {
    question:
      'In a MERN application handling concurrent traffic, how do you design JWT refresh-token rotation, prevent MongoDB N+1 queries, and avoid unnecessary React re-renders?',
    expectedConcepts: ['JWT Rotation', 'MongoDB Indexing / Aggregation', 'React Memoization', 'API Rate Limiting']
  },
  'Backend Developer': {
    question:
      'How would you design an idempotent payment or order-processing API with Redis caching, database transactions, and graceful circuit-breaking under downstream latency?',
    expectedConcepts: ['Idempotency Keys', 'ACID Transactions', 'Redis Caching', 'Circuit Breaker']
  },
  'Java Developer': {
    question:
      'Explain how ConcurrentHashMap achieves thread safety in Java 8+, how Spring Boot manages bean scopes and transactions, and how you diagnose JVM memory leaks.',
    expectedConcepts: ['ConcurrentHashMap', 'Spring @Transactional', 'JVM Heap / GC', 'Thread Safety']
  },
  'Frontend Developer': {
    question:
      'Walk me through how the browser Critical Rendering Path works, how you optimize Core Web Vitals (LCP, INP, CLS), and how you structure state management in a large React app.',
    expectedConcepts: ['Critical Rendering Path', 'LCP / INP / CLS', 'Code Splitting', 'State Architecture']
  }
};

const HINGLISH_INSTRUCTION =
  'Respond in natural Indian conversational Hinglish (Roman script only, never Devanagari). Keep Hindi grammar natural and conversational like a real Indian Tech Lead, while keeping all technical terms and daily office words in English (e.g., architecture, database, API, latency, trade-offs, approach, time complexity). Never use pure/textbook Hindi.';

const buildFallbackOpeningQuestion = ({
  type,
  targetRole,
  companyMode,
  experience,
  resumeContext,
  languageMode = 'English'
}) => {
  const projectObj = resumeContext?.projects?.[0];
  const rawProjTitle =
    typeof projectObj === 'string' ? projectObj : projectObj?.title || projectObj?.name || '';
  const hasRealProject = Boolean(rawProjTitle && String(rawProjTitle).trim().length > 1);
  const projectPhrase = hasRealProject
    ? `"${String(rawProjTitle).trim()}"`
    : 'your recent full-stack web application';
  const primarySkill = resumeContext?.skills?.[0] || 'Node.js / React';

  if (languageMode === 'Hinglish') {
    if (type === 'Project-Based') {
      return {
        questionId: 'q_1',
        question: `Maine dekha tumne ${primarySkill} aur ${projectPhrase} par kaam kiya hai. Toh batao, iski end-to-end architecture, database schema decisions, aur sabse tough production bottleneck jo tumne solve kiya woh kya tha?`,
        questionCategory: 'Project Architecture',
        expectedConcepts: ['System Architecture', 'Database Indexing', 'Bottleneck Resolution', 'Trade-offs']
      };
    }
    if (type === 'HR / Behavioral' || type === 'Behavioral') {
      return {
        questionId: 'q_1',
        question: `Mujhe ek aisa high-pressure deadline ya technical disagreement batao jo tumne ${companyMode} style project mein face kiya ho. STAR format mein batao ki tumne team ko align karke kaise deliver kiya?`,
        questionCategory: 'Behavioral / STAR',
        expectedConcepts: ['Situation', 'Task', 'Action', 'Measurable Result']
      };
    }
    return {
      questionId: 'q_1',
      question: `${targetRole} (${companyMode}) role ke hisaab se batao—agar ek API par high concurrent traffic aa jaye, toh tum authentication, caching, aur error resilience kaise design karoge?`,
      questionCategory: `Technical • ${targetRole}`,
      expectedConcepts: ['JWT / Auth', 'Caching Strategy', 'Error Handling', 'Scalability']
    };
  }

  if (type === 'Project-Based') {
    return {
      questionId: 'q_1',
      question: `Looking at your background with ${primarySkill} and ${projectPhrase}, walk me through the end-to-end architecture, database schema decisions, and the toughest production bottleneck you solved.`,
      questionCategory: 'Project Architecture',
      expectedConcepts: ['System Architecture', 'Database Indexing', 'Bottleneck Resolution', 'Trade-offs']
    };
  }
  if (type === 'HR / Behavioral' || type === 'Behavioral') {
    return {
      questionId: 'q_1',
      question: `Tell me about a high-pressure deadline or technical disagreement during a project for ${companyMode}. Using the STAR framework, how did you align the team and deliver?`,
      questionCategory: 'Behavioral / STAR',
      expectedConcepts: ['Situation', 'Task', 'Action', 'Measurable Result']
    };
  }

  const roleBank = ROLE_OPENING_QUESTIONS[targetRole] || ROLE_OPENING_QUESTIONS['MERN Stack Developer'];
  return {
    questionId: 'q_1',
    question: `As a ${experience} candidate targeting ${targetRole} (${companyMode}): ${roleBank.question}`,
    questionCategory: `Technical • ${targetRole}`,
    expectedConcepts: roleBank.expectedConcepts
  };
};

const NON_SUBSTANTIVE_REGEX =
  /^(pata\s*nahi|nahi\s*pata|idk|i\s*don'?t\s*know|no\s*idea|not\s*sure|skip|pass|yes|no|ok|okay|hello|hi|test|testing|nothing|none|na|n\/a)$/i;

const isUnmodifiedStarterCode = (code = '', starterCodeByLang = {}) => {
  const trimmed = String(code || '').trim();
  if (!trimmed) return true;
  const normCode = trimmed.replace(/\s+/g, '');
  const templates = Object.values(starterCodeByLang || {});
  for (const tpl of templates) {
    if (tpl && String(tpl).replace(/\s+/g, '') === normCode) {
      return true;
    }
  }
  if (/\/\/\s*(Optimal|Write your solution)|#\s*(Optimal|Write your solution)/i.test(trimmed)) {
    const stripped = trimmed
      .replace(/\/\/.*$/gm, '')
      .replace(/#.*$/gm, '')
      .replace(/\s+/g, '');
    if (stripped.length < 75 && /return(0|false|null|\[\]|\{\}|newint\[\]\{\}|None|False)?[;}]?$/i.test(stripped)) {
      return true;
    }
  }
  return false;
};

const isNonSubstantiveAnswer = (answer = '', code = '', starterCodeByLang = {}, minWords = 3) => {
  const hasSubstantiveCode =
    Boolean(String(code || '').trim()) &&
    !isUnmodifiedStarterCode(code, starterCodeByLang) &&
    String(code || '').trim().length > 25;
  if (hasSubstantiveCode) return false;
  const cleaned = String(answer || '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return true;
  if (NON_SUBSTANTIVE_REGEX.test(cleaned)) return true;
  const words = cleaned.split(' ').filter((w) => w.length > 1);
  return words.length < minWords;
};

const REASONING_MARKERS = [
  'because',
  'since',
  'trade-off',
  'tradeoff',
  'complexity',
  'o(',
  'index',
  'cache',
  'redis',
  'async',
  'jwt',
  'token',
  'transaction',
  'acid',
  'latency',
  'scale',
  'bottleneck',
  'situation',
  'result',
  'edge case',
  'kyunki',
  'isliye',
  'matlab',
  'approach'
];

const buildFallbackTurnEvaluation = (turn, session) => {
  const answer = String(turn.studentAnswer || '').trim();
  const code = String(turn.codeSubmitted || '').trim();
  const execSummary = String(turn.executionSummary || '').trim();
  const expected = Array.isArray(turn.expectedConcepts) ? turn.expectedConcepts : [];
  const starterMap = session.codingProblem?.starterCodeByLang || {};
  const isDsaTurn = session.type === 'DSA Coding' || turn.questionCategory === 'Live DSA Coding';

  const idealAnswer = isDsaTurn
    ? `Explain the optimal ${session.codingProblem?.topic || 'DSA'} algorithm, justify Time & Space complexity, handle boundary cases, and pass all test cases.`
    : `Provide a structured explanation covering ${expected.join(', ') || 'core architecture, trade-offs, and edge cases'} with a concrete example.`;

  if (isNonSubstantiveAnswer(answer, code, starterMap, isDsaTurn ? 5 : 3)) {
    return {
      score: 0,
      feedback: isDsaTurn
        ? 'No solution code or algorithmic explanation was submitted.'
        : 'No substantive technical or behavioral explanation was provided. Try explaining the core concept or walking through your thought process.',
      idealAnswer,
      missedConcepts: expected
    };
  }

  const hasSubstantiveCode =
    Boolean(code) && !isUnmodifiedStarterCode(code, starterMap) && code.length > 25;
  const lowerAns = `${answer} ${hasSubstantiveCode ? code : ''}`.toLowerCase();
  const words = answer ? answer.split(/\s+/).filter(Boolean) : [];
  const matchedConcepts = expected.filter((c) => {
    const tokens = String(c)
      .toLowerCase()
      .split(/[\s/]+/)
      .filter((t) => t.length > 2);
    return tokens.some((tok) => lowerAns.includes(tok));
  });
  const missedConcepts = expected.filter((c) => !matchedConcepts.includes(c));
  const reasoningHits = REASONING_MARKERS.filter((m) => lowerAns.includes(m)).length;

  let score = 10;
  if (matchedConcepts.length === 0 && reasoningHits === 0 && words.length < 15 && !hasSubstantiveCode) {
    score = Math.min(15, 5 + words.length);
  } else {
    const conceptRatio = expected.length > 0 ? matchedConcepts.length / expected.length : 0.4;
    const depthBonus = Math.min(25, reasoningHits * 6) + Math.min(18, Math.floor(words.length / 3));
    score = Math.round(25 + conceptRatio * 45 + depthBonus);
  }

  if (isDsaTurn && hasSubstantiveCode) {
    if (/passed|3\/3|all passed/i.test(execSummary)) score = Math.max(score, 85);
    else if (code.length > 60) score = Math.max(score, 62);
  }

  score = Math.max(0, Math.min(95, score));

  const feedback =
    score < 25
      ? `Your response ("${answer.slice(0, 60)}${answer.length > 60 ? '...' : ''}") did not address the expected concepts (${expected.slice(0, 3).join(', ')}).`
      : score < 65
      ? `Partial coverage: you touched on ${matchedConcepts.join(', ') || 'the general area'}, but missed ${missedConcepts.slice(0, 2).join(' and ') || 'concrete trade-offs'}.`
      : `Strong engineering response covering ${matchedConcepts.join(', ') || 'key concepts'} with clear technical reasoning.`;

  return { score, feedback, idealAnswer, missedConcepts };
};

const buildFallbackFollowUp = (session, prevTurn, nextIdx, languageMode = 'English') => {
  const nextId = `q_${nextIdx}`;
  if (languageMode === 'Hinglish') {
    if (session.type === 'DSA Coding') {
      const prompts = [
        `Ab "${session.codingProblem?.title}" ka code editor mein implement karo, sample tests run karo, aur batao edge cases kaise handle kar rahe ho.`,
        `Tumhare solution ki exact Time aur Space complexity kya hai? Kya hum auxiliary memory ko aur optimize kar sakte hain?`,
        `Agar input size 10^6 elements tak scale ho jaye ya stream mein aaye, toh tumhara approach kaise change hoga?`
      ];
      return {
        questionId: nextId,
        question: prompts[(nextIdx - 2) % prompts.length],
        questionCategory: 'DSA Complexity & Edge Cases',
        expectedConcepts: ['Time Complexity', 'Space Complexity', 'Edge Cases', 'Optimization']
      };
    }
    if (session.type === 'Project-Based') {
      const prompts = [
        'Tumne is project mein authentication secure kaise kiya, inputs validate kaise kiye, aur N+1 query bottlenecks kaise prevent kiye?',
        'Agar kal traffic 10x spike ho jaye, toh tumhare project ka kaunsa component sabse pehle bottleneck banega aur tum usse kaise redesign karoge?',
        'Production deployment se pehle regressions catch karne ke liye tumne kaunse tests ya monitoring add kiye?'
      ];
      return {
        questionId: nextId,
        question: prompts[(nextIdx - 2) % prompts.length],
        questionCategory: 'Project Deep-Dive',
        expectedConcepts: ['Security', 'Database Indexing', 'Scalability', 'Observability']
      };
    }
    if (session.type === 'HR / Behavioral' || session.type === 'Behavioral') {
      const prompts = [
        'Kisi mentor ya teammate se mila sabse tough feedback kya tha, aur uske baad tumne apni kaunsi habit improve ki?',
        'Ek aisi situation batao jab tumhe deadline meet karne ke liye koi nayi technology jaldi seekhni padi—tumhara approach kya tha?',
        'Yeh role aur company track tumhare career goals ke saath kaise align hota hai, aur pehle 90 days mein tum kya impact create karna chahoge?'
      ];
      return {
        questionId: nextId,
        question: prompts[(nextIdx - 2) % prompts.length],
        questionCategory: 'Behavioral Follow-Up',
        expectedConcepts: ['Ownership', 'Adaptability', 'Communication', 'Impact']
      };
    }
    const prompts = [
      `Tumhare previous point ko aage badhate hue: ${session.targetRole} systems mein distributed race conditions, idempotency, aur retries kaise handle karoge?`,
      'High-write analytics workload ke liye SQL vs NoSQL indexing trade-offs compare karo. Tum kaunsa choose karoge aur kyun?',
      'Production mein memory leaks ya slow event-loop / render cycles ko tum kaise profile aur fix karte ho?'
    ];
    return {
      questionId: nextId,
      question: prompts[(nextIdx - 2) % prompts.length],
      questionCategory: 'Adaptive Cross-Question',
      expectedConcepts: ['Idempotency', 'Indexing', 'Performance Profiling', 'Trade-offs']
    };
  }

  if (session.type === 'DSA Coding') {
    const prompts = [
      `Now implement your solution for "${session.codingProblem?.title}" in the editor, run the sample tests, and explain how your code handles edge cases.`,
      `Walk me through the exact Time and Space complexity of your implementation. Can you optimize auxiliary memory further?`,
      `What if the input size scales to 10^6 elements or arrives as a continuous stream? How would your approach change?`
    ];
    return {
      questionId: nextId,
      question: prompts[(nextIdx - 2) % prompts.length],
      questionCategory: 'DSA Complexity & Edge Cases',
      expectedConcepts: ['Time Complexity', 'Space Complexity', 'Edge Cases', 'Optimization']
    };
  }

  if (session.type === 'Project-Based') {
    const prompts = [
      'How did you secure authentication, validate inputs, and prevent N+1 query bottlenecks in that project?',
      'If traffic spiked 10x tomorrow, which single component of your project would fail first and how would you redesign it?',
      'What automated tests or monitoring/logging did you put in place to catch regressions before deployment?'
    ];
    return {
      questionId: nextId,
      question: prompts[(nextIdx - 2) % prompts.length],
      questionCategory: 'Project Deep-Dive',
      expectedConcepts: ['Security', 'Database Indexing', 'Scalability', 'Observability']
    };
  }

  if (session.type === 'HR / Behavioral' || session.type === 'Behavioral') {
    const prompts = [
      'What was the hardest feedback you received from a mentor or teammate, and what specific habit did you change afterward?',
      'Describe a time you had to learn an unfamiliar technology quickly to unblock a deliverable. What was your approach?',
      'Why this role and company track, and what impact do you want to create in your first 90 days?'
    ];
    return {
      questionId: nextId,
      question: prompts[(nextIdx - 2) % prompts.length],
      questionCategory: 'Behavioral Follow-Up',
      expectedConcepts: ['Ownership', 'Adaptability', 'Communication', 'Impact']
    };
  }

  const prompts = [
    `Following up on your previous point: how would you handle distributed race conditions, idempotency, or retries in ${session.targetRole} systems?`,
    'Compare SQL vs NoSQL indexing trade-offs for a high-write analytics workload. Which would you pick and why?',
    'How do you profile and eliminate memory leaks or slow event-loop / render cycles in production?'
  ];
  return {
    questionId: nextId,
    question: prompts[(nextIdx - 2) % prompts.length],
    questionCategory: 'Adaptive Cross-Question',
    expectedConcepts: ['Idempotency', 'Indexing', 'Performance Profiling', 'Trade-offs']
  };
};

const startSession = async (req, res, next) => {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const {
      targetRole = 'MERN Stack Developer',
      companyMode = 'TCS NQT / Digital / Prime',
      experience = 'Fresher',
      difficulty = 'Medium',
      type = 'Technical',
      languageMode = 'English',
      durationMinutes = 15
    } = req.body;

    const normalizedLangMode = languageMode === 'Hinglish' ? 'Hinglish' : 'English';
    const maxTurns = mapDurationToMaxTurns(durationMinutes);

    const [userDoc, profile, latestResume] = await Promise.all([
      User.findById(userId).select('name').lean(),
      StudentProfile.findOne({ userId }).lean(),
      Resume.findOne({ userId }).sort({ createdAt: -1 }).lean()
    ]);

    const rawName = userDoc?.name || profile?.fullName || 'Candidate';
    const firstName = String(rawName).trim().split(/\s+/)[0] || 'Candidate';
    const greeting = getIstGreeting();
    const isHr = type === 'HR / Behavioral' || type === 'Behavioral';
    const personaIntro = isHr ? 'Ananya Nair, HR Lead' : 'Aarav Verma, Principal Engineer';
    const openingPrefix =
      normalizedLangMode === 'Hinglish'
        ? `${greeting} ${firstName}! Main ${personaIntro} ${isHr ? 'bol rahi hoon' : 'bol raha hoon'}. Maine tumhara profile review kiya hai—chalo start karte hain. `
        : `${greeting} ${firstName}! I'm ${personaIntro}. I've reviewed your profile—let's kick things off. `;

    const resumeContext = {
      skills: latestResume?.parsedSkills || profile?.skills?.map((s) => s.name) || ['JavaScript', 'React', 'Node.js'],
      projects: latestResume?.projects || []
    };

    let codingProblem = undefined;
    let firstTurn;

    if (type === 'DSA Coding' || type === 'Full Placement Loop') {
      const targetDiff = normalizeDsaDifficulty(difficulty);
      const candidates = DSA_PROBLEM_BANK.filter((p) => p.difficulty === targetDiff);
      const pool = candidates.length > 0 ? candidates : DSA_PROBLEM_BANK;
      const picked = pool[Math.floor(Math.random() * Math.min(pool.length, 25))];

      codingProblem = {
        problemId: picked.problemId,
        title: picked.title,
        difficulty: picked.difficulty,
        topic: picked.topic,
        statement: picked.description,
        examples: picked.examples || [],
        constraints: picked.constraints || [],
        optimalComplexity: picked.optimalComplexity || '',
        starterCodeByLang: picked.starterCodeByLang,
        testCases: picked.testCases
      };
    }

    if (type === 'DSA Coding') {
      firstTurn = {
        questionId: 'q_1',
        question:
          normalizedLangMode === 'Hinglish'
            ? `${openingPrefix}Aaj ka coding problem hai "${codingProblem.title}" (${codingProblem.difficulty} • ${codingProblem.topic}). Code likhne se pehle apna approach aur Time & Space complexity explain karo.`
            : `${openingPrefix}Today's coding challenge is "${codingProblem.title}" (${codingProblem.difficulty} • ${codingProblem.topic}). Before coding, walk me through your approach and expected Time & Space complexity.`,
        questionCategory: `DSA • ${codingProblem.topic}`,
        expectedConcepts: [codingProblem.topic, 'Time Complexity', 'Space Complexity', 'Edge Cases']
      };
    } else {
      const effectiveOpeningType =
        type === 'Full Placement Loop' || type === 'Project & Architecture'
          ? 'Project-Based'
          : type === 'Core CS & Behavioral'
          ? 'Technical'
          : type;

      firstTurn = buildFallbackOpeningQuestion({
        type: effectiveOpeningType,
        targetRole,
        companyMode,
        experience,
        resumeContext,
        languageMode: normalizedLangMode
      });

      const prompt = `You are ${personaIntro} conducting a ${type} mock interview for ${firstName} (${experience}, targeting ${targetRole} at ${companyMode}).
Candidate skills: ${resumeContext.skills.slice(0, 8).join(', ')}.
Candidate projects: ${JSON.stringify(resumeContext.projects.slice(0, 2))}.
${normalizedLangMode === 'Hinglish' ? HINGLISH_INSTRUCTION : ''}
Generate Turn 1 (one crisp, conversational opening question, without repeating the greeting). Return JSON: { "question": string, "questionCategory": string, "expectedConcepts": string[] }.`;
      const aiRes = await callGeminiWithFallback(
        prompt,
        {
          task: 'interview_turn_start',
          agent: 'interview_conductor',
          requiredFields: ['question']
        },
        null
      );
      if (aiRes?.question) {
        firstTurn = {
          questionId: 'q_1',
          question: aiRes.question,
          questionCategory: aiRes.questionCategory || type,
          expectedConcepts: Array.isArray(aiRes.expectedConcepts)
            ? aiRes.expectedConcepts
            : firstTurn.expectedConcepts
        };
      }
      firstTurn.question = `${openingPrefix}${firstTurn.question}`;
    }

    const session = await InterviewSession.create({
      userId,
      targetRole,
      companyMode,
      experience,
      type,
      languageMode: normalizedLangMode,
      difficulty,
      durationMinutes: Number(durationMinutes) || 15,
      maxTurns,
      codingProblem,
      questions: [firstTurn],
      status: 'in_progress'
    });

    res.status(201).json({ success: true, session });
  } catch (error) {
    next(error);
  }
};

const respondToTurn = async (req, res, next) => {
  try {
    const userId = extractUserId(req);
    const {
      sessionId,
      questionId,
      action = 'answer',
      languageMode,
      studentAnswer = '',
      codeSubmitted = '',
      language = 'java',
      executionSummary = ''
    } = req.body;

    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Interview session not found' });
    }
    if (String(session.userId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Unauthorized session access' });
    }

    const effectiveLangMode =
      languageMode === 'Hinglish' || languageMode === 'English'
        ? languageMode
        : session.languageMode || 'English';
    if (languageMode && session.languageMode !== effectiveLangMode) {
      session.languageMode = effectiveLangMode;
    }

    const turnIdx = session.questions.findIndex((q) => q.questionId === questionId);
    const activeTurn = turnIdx >= 0 ? session.questions[turnIdx] : session.questions[session.questions.length - 1];
    if (!activeTurn) {
      return res.status(400).json({ success: false, message: 'Active question not found' });
    }

    if (action === 'hint') {
      const concepts = (activeTurn.expectedConcepts || []).slice(0, 2).join(' aur ') || session.type;
      const fallbackHint =
        effectiveLangMode === 'Hinglish'
          ? `Chhota sa hint deta hoon: ${concepts} par focus karo. Pehle core mechanism explain karo, phir ek edge case ya trade-off mention karo.`
          : `Here's a quick nudge: anchor your answer around ${(activeTurn.expectedConcepts || []).slice(0, 2).join(' and ') || session.type}. Start with the core mechanism, then mention one concrete trade-off or edge case.`;
      const aiHint = await callGeminiWithFallback(
        `Candidate is stuck on: "${activeTurn.question}". ${
          effectiveLangMode === 'Hinglish' ? HINGLISH_INSTRUCTION : ''
        } Give one concise, encouraging 1-2 sentence hint without giving away the entire answer. Return JSON: { "hintText": string }.`,
        { task: 'interview_hint', agent: 'interview_conductor', requiredFields: ['hintText'] },
        { hintText: fallbackHint }
      );
      return res.json({
        success: true,
        session,
        hintText: aiHint?.hintText || fallbackHint,
        isFinalTurn: false
      });
    }

    const needFollowUp = session.questions.length < session.maxTurns;

    if (action === 'auto_advance') {
      const concepts = (activeTurn.expectedConcepts || [session.type]).slice(0, 3).join(', ');
      const fallbackBrief =
        effectiveLangMode === 'Hinglish'
          ? `Iska core idea ${concepts} par based hai. Production systems mein hum reliability aur clean trade-offs maintain karne ke liye yeh pattern use karte hain.`
          : `The core concept centers on ${concepts}. In production systems, we apply this pattern to preserve reliability, scalability, and clean trade-offs.`;

      const aiBrief = await callGeminiWithFallback(
        `The candidate stayed silent on: "${activeTurn.question}". ${
          effectiveLangMode === 'Hinglish' ? HINGLISH_INSTRUCTION : ''
        } Provide a crisp 2-sentence briefAnswer explaining the key concept${
          needFollowUp ? ' and generate 1 next adaptive interview question' : ''
        }. Return JSON: { "briefAnswer": string${
          needFollowUp
            ? ', "nextQuestion": string, "nextCategory": string, "nextExpectedConcepts": string[]'
            : ''
        } }.`,
        {
          task: 'interview_auto_advance',
          agent: 'interview_conductor',
          requiredFields: ['briefAnswer']
        },
        null
      );

      const briefAnswer = aiBrief?.briefAnswer || fallbackBrief;
      activeTurn.studentAnswer = '[Timed out after 20s — AI shared brief answer]';
      activeTurn.score = 0;
      activeTurn.feedback = 'Timed out after 20s without a candidate response.';
      activeTurn.idealAnswer = briefAnswer;
      activeTurn.missedConcepts = activeTurn.expectedConcepts || [];

      if (needFollowUp) {
        const fallbackNext = buildFallbackFollowUp(
          session,
          activeTurn,
          session.questions.length + 1,
          effectiveLangMode
        );
        const rawNextQ = aiBrief?.nextQuestion || fallbackNext.question;
        const transitionPrefix =
          effectiveLangMode === 'Hinglish'
            ? `Koi baat nahi, momentum maintain rakhte hain. Briefly iska answer hai: ${briefAnswer} Chalo next question dekhte hain: `
            : `Okay, no worries—let's keep the momentum going. Briefly: ${briefAnswer} Now let's look at the next question: `;
        session.questions.push({
          questionId: `q_${session.questions.length + 1}`,
          question: `${transitionPrefix}${rawNextQ}`,
          questionCategory: aiBrief?.nextCategory || fallbackNext.questionCategory,
          expectedConcepts: Array.isArray(aiBrief?.nextExpectedConcepts)
            ? aiBrief.nextExpectedConcepts
            : fallbackNext.expectedConcepts
        });
      }

      await session.save();
      return res.json({
        success: true,
        session,
        briefAnswer,
        isFinalTurn: !needFollowUp
      });
    }

    if (action === 'skip') {
      activeTurn.studentAnswer = '[Moved to next question]';
      activeTurn.score = 0;
      activeTurn.feedback = 'Question skipped by candidate.';
      activeTurn.idealAnswer = `Focus on ${(activeTurn.expectedConcepts || [session.type]).join(', ')}.`;
      activeTurn.missedConcepts = activeTurn.expectedConcepts || [];

      if (needFollowUp) {
        const nextQ = buildFallbackFollowUp(
          session,
          activeTurn,
          session.questions.length + 1,
          effectiveLangMode
        );
        nextQ.question =
          effectiveLangMode === 'Hinglish'
            ? `Koi baat nahi, chalo next topic par move karte hain. ${nextQ.question}`
            : `No problem at all—let's move on to the next topic. ${nextQ.question}`;
        session.questions.push(nextQ);
      }

      await session.save();
      return res.json({
        success: true,
        session,
        isFinalTurn: !needFollowUp
      });
    }

    activeTurn.studentAnswer = studentAnswer;
    activeTurn.codeSubmitted = codeSubmitted;
    activeTurn.language = language;
    activeTurn.executionSummary = executionSummary;

    let evalResult = buildFallbackTurnEvaluation(activeTurn, session);
    let followUpTurn = needFollowUp
      ? buildFallbackFollowUp(session, activeTurn, session.questions.length + 1, effectiveLangMode)
      : null;

    if (followUpTurn && effectiveLangMode === 'Hinglish') {
      followUpTurn.question =
        evalResult.score === 0
          ? `Koi baat nahi, chalo aage badhte hain. ${followUpTurn.question}`
          : `Samajh gaya, achha point cover kiya tumne. ${followUpTurn.question}`;
    } else if (followUpTurn) {
      followUpTurn.question =
        evalResult.score === 0
          ? `No problem—let's keep moving forward. ${followUpTurn.question}`
          : `Got it, thanks for walking through that. ${followUpTurn.question}`;
    }

    // Only invoke Gemini if the candidate provided a substantive answer or code
    const isDsaActive = session.type === 'DSA Coding' || activeTurn.questionCategory === 'Live DSA Coding';
    if (!isNonSubstantiveAnswer(studentAnswer, codeSubmitted, session.codingProblem?.starterCodeByLang, isDsaActive ? 5 : 3)) {
      const prompt = `You are a Principal Interviewer (${session.companyMode}, ${session.targetRole}, ${session.type}).
Question: "${activeTurn.question}"
Expected Concepts: ${(activeTurn.expectedConcepts || []).join(', ')}
Candidate Answer: "${studentAnswer}"
${codeSubmitted ? `Submitted Code (${language}):\n${codeSubmitted}\nExecution: ${executionSummary}` : ''}
${effectiveLangMode === 'Hinglish' ? HINGLISH_INSTRUCTION : ''}
Grade strictly on this 0-100 rubric:
- 0-20: Off-topic, factually wrong, or bluffing.
- 21-49: Surface-level buzzwords without explaining how or why.
- 50-74: Correct core concept, but missed edge cases, complexity, or trade-offs.
- 75-95: Clear, structured engineering explanation with concrete trade-offs/examples.
${
  needFollowUp
    ? 'Also provide a 1-sentence natural acknowledgment reacting to what they said, plus 1 sharp followUpQuestion digging deeper.'
    : 'Do not generate a follow-up.'
}
Return JSON: { "score": number, "feedback": string, "idealAnswer": string, "missedConcepts": string[]${
        needFollowUp
          ? ', "acknowledgment": string, "followUpQuestion": string, "followUpCategory": string, "followUpExpectedConcepts": string[]'
          : ''
      } }.`;

      const aiRes = await callGeminiWithFallback(
        prompt,
        {
          task: 'interview_turn_respond',
          agent: 'interview_conductor',
          requiredFields: ['score', 'feedback']
        },
        null
      );

      if (aiRes) {
        if (typeof aiRes.score === 'number') {
          evalResult = {
            score: Math.max(0, Math.min(100, Math.round(aiRes.score))),
            feedback: aiRes.feedback || evalResult.feedback,
            idealAnswer: aiRes.idealAnswer || evalResult.idealAnswer,
            missedConcepts: Array.isArray(aiRes.missedConcepts) ? aiRes.missedConcepts : []
          };
        }
        if (needFollowUp && aiRes.followUpQuestion) {
          const ack = aiRes.acknowledgment ? `${String(aiRes.acknowledgment).trim()} ` : '';
          followUpTurn = {
            questionId: `q_${session.questions.length + 1}`,
            question: `${ack}${aiRes.followUpQuestion}`,
            questionCategory: aiRes.followUpCategory || 'Adaptive Follow-Up',
            expectedConcepts: Array.isArray(aiRes.followUpExpectedConcepts)
              ? aiRes.followUpExpectedConcepts
              : ['Technical Depth', 'Edge Cases']
          };
        }
      }
    }

    if (followUpTurn && session.type === 'Full Placement Loop' && session.questions.length === 1 && session.codingProblem) {
      followUpTurn = {
        questionId: `q_${session.questions.length + 1}`,
        question:
          effectiveLangMode === 'Hinglish'
            ? `Ab live coding round par aate hain: "${session.codingProblem.title}" (${session.codingProblem.difficulty}) solve karo aur apni Time & Space complexity explain karo.`
            : `Let's transition to the live coding stage: implement "${session.codingProblem.title}" (${session.codingProblem.difficulty}) in the CoderPad editor and explain your Time & Space complexity.`,
        questionCategory: 'Live DSA Coding',
        expectedConcepts: [session.codingProblem.topic, 'Time Complexity', 'Space Complexity', 'Edge Cases']
      };
    }

    activeTurn.score = evalResult.score;
    activeTurn.feedback = evalResult.feedback;
    activeTurn.idealAnswer = evalResult.idealAnswer;
    activeTurn.missedConcepts = evalResult.missedConcepts;

    if (followUpTurn) {
      session.questions.push(followUpTurn);
    }

    await session.save();

    const lastTurn = session.questions[session.questions.length - 1];
    const isFinalTurn =
      session.questions.length >= session.maxTurns && Boolean(lastTurn?.studentAnswer || lastTurn?.codeSubmitted);

    res.json({
      success: true,
      session,
      lastEvaluatedTurn: activeTurn,
      isFinalTurn
    });
  } catch (error) {
    next(error);
  }
};

const submitSessionAnswers = async (req, res, next) => {
  try {
    const userId = extractUserId(req);
    const { sessionId, answers = [], pendingTurn } = req.body;

    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Interview session not found' });
    }
    if (String(session.userId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Unauthorized session access' });
    }

    if (pendingTurn?.questionId) {
      const q = session.questions.find((item) => item.questionId === pendingTurn.questionId);
      if (q) {
        if (pendingTurn.studentAnswer !== undefined) q.studentAnswer = pendingTurn.studentAnswer;
        if (pendingTurn.codeSubmitted !== undefined) q.codeSubmitted = pendingTurn.codeSubmitted;
        if (pendingTurn.language) q.language = pendingTurn.language;
        if (pendingTurn.executionSummary !== undefined) q.executionSummary = pendingTurn.executionSummary;
      }
    }

    if (Array.isArray(answers) && answers.length > 0) {
      const answerMap = new Map(answers.map((a) => [a.questionId, a.studentAnswer]));
      session.questions.forEach((q) => {
        if (answerMap.has(q.questionId)) {
          q.studentAnswer = answerMap.get(q.questionId);
        }
      });
    }

    const isIgnoredAnswer = (ans) =>
      !ans ||
      ans === '[Moved to next question]' ||
      ans === '[Timed out after 20s — AI shared brief answer]';

    // Evaluate any ungraded turns
    const starterMap = session.codingProblem?.starterCodeByLang || {};
    session.questions.forEach((q) => {
      const ans = String(q.studentAnswer || '').trim();
      const code = String(q.codeSubmitted || '').trim();
      const hasRealCode = Boolean(code && !isUnmodifiedStarterCode(code, starterMap));
      const hasRealAnswer = !isIgnoredAnswer(ans) || hasRealCode;
      if (!q.feedback || !q.idealAnswer) {
        if (!hasRealAnswer) {
          q.score = 0;
          q.feedback = q.feedback || 'No solution code or algorithmic explanation was submitted.';
          q.idealAnswer =
            q.idealAnswer ||
            `Structure your response around ${(q.expectedConcepts || [session.type]).join(', ')}.`;
          q.missedConcepts = q.expectedConcepts || [];
        } else {
          const ev = buildFallbackTurnEvaluation(q, session);
          q.score = ev.score;
          q.feedback = ev.feedback;
          q.idealAnswer = ev.idealAnswer;
          q.missedConcepts = ev.missedConcepts;
        }
      }
    });

    const validAttemptCount = session.questions.filter((q) => (q.score || 0) > 0).length;

    if (validAttemptCount === 0) {
      session.technicalScore = 0;
      session.communicationScore = 0;
      session.problemSolvingScore = 0;
      session.codeQualityScore = 0;
      session.projectDepthScore = 0;
      session.overallScore = 0;
      session.hiringVerdict = 'Needs Prep';
      session.executiveSummary = 'No code or verbal answers were submitted during this session.';
      session.strengths = [];
      session.weaknesses = ['No solution code or verbal responses were submitted'];
      session.improvementSuggestions = [
        'Write a working solution or explain your approach and complexity to receive a full rubric evaluation.'
      ];
      session.roadmapSyncTopics = [];
      session.status = 'completed';
      session.completedAt = new Date();
      await session.save();
      return res.json({ success: true, message: 'Interview session evaluated', session });
    }

    // Factor in skipped / timed-out turns as 0 across all session turns for honest scoring
    const totalEvaluatedTurns = Math.max(1, session.questions.length);
    const avgTurnScore = Math.round(
      session.questions.reduce((sum, q) => sum + (q.score || 0), 0) / totalEvaluatedTurns
    );

    const technicalScore = Math.max(0, Math.min(100, avgTurnScore));
    const communicationScore = Math.max(0, Math.min(100, Math.round(avgTurnScore * 0.95 + 5)));
    const problemSolvingScore = Math.max(0, Math.min(100, Math.round(avgTurnScore * 0.98 + 2)));
    const codeQualityScore =
      session.type === 'DSA Coding'
        ? Math.max(0, Math.min(100, Math.round(avgTurnScore * 0.96 + 3)))
        : technicalScore;
    const projectDepthScore =
      session.type === 'Project-Based'
        ? Math.max(0, Math.min(100, Math.round(avgTurnScore * 1.02)))
        : Math.max(0, Math.min(100, Math.round(avgTurnScore * 0.92 + 4)));

    const overallScore = Math.round(
      technicalScore * 0.3 +
        problemSolvingScore * 0.25 +
        communicationScore * 0.2 +
        codeQualityScore * 0.15 +
        projectDepthScore * 0.1
    );

    const hiringVerdict = computeHiringVerdict(overallScore);

    const allMissed = Array.from(
      new Set(session.questions.flatMap((q) => q.missedConcepts || []))
    ).slice(0, 4);

    session.technicalScore = technicalScore;
    session.communicationScore = communicationScore;
    session.problemSolvingScore = problemSolvingScore;
    session.codeQualityScore = codeQualityScore;
    session.projectDepthScore = projectDepthScore;
    session.overallScore = overallScore;
    session.hiringVerdict = hiringVerdict;
    session.executiveSummary =
      overallScore >= 75
        ? `Strong ${session.type} performance for ${session.targetRole} (${session.companyMode}). Clear structured reasoning across ${validAttemptCount} turns.`
        : `Completed ${validAttemptCount} turns in ${session.type} (${session.companyMode}). Focus on deepening trade-offs and edge-case precision.`;
    const strongTurns = session.questions.filter((q) => (q.score || 0) >= 65);
    session.strengths =
      strongTurns.length > 0
        ? strongTurns
            .slice(0, 3)
            .map((q) => `Strong explanation on ${q.questionCategory || session.type} (${q.score}%)`)
        : ['Completed the interview workflow; focus on building deeper technical explanations'];
    session.weaknesses =
      allMissed.length > 0
        ? allMissed
        : overallScore < 65
        ? ['Answers lacked concrete trade-offs, edge cases, and implementation depth']
        : ['Continue refining edge-case articulation under time pressure'];
    session.improvementSuggestions = [
      `Review ${allMissed[0] || session.type} patterns and practice articulating time/space trade-offs aloud.`,
      'Use concrete metrics and failure-mode examples when defending architecture choices.'
    ];
    session.roadmapSyncTopics = overallScore < 75 ? allMissed.slice(0, 3) : [];
    session.status = 'completed';
    session.completedAt = new Date();

    await session.save();

    // Closed-loop Roadmap sync (best-effort)
    if (session.roadmapSyncTopics.length > 0) {
      try {
        const roadmap = await Roadmap.findOne({ userId });
        if (roadmap && Array.isArray(roadmap.weeks) && roadmap.weeks.length > 0) {
          const targetWeek = roadmap.weeks[0];
          const existingTitles = new Set((targetWeek.tasks || []).map((t) => t.title));
          for (const topic of session.roadmapSyncTopics) {
            const taskTitle = `Interview Focus: ${topic}`;
            if (!existingTitles.has(taskTitle)) {
              targetWeek.tasks.push({
                taskId: `int_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                title: taskTitle,
                description: `Auto-synced from ${session.type} Mock Interview (${overallScore}%).`,
                category: session.type === 'DSA Coding' ? 'DSA' : 'Core CS',
                completed: false
              });
            }
          }
          await roadmap.save();
        }
      } catch {
        // Never fail interview submission on roadmap sync
      }
    }

    res.json({ success: true, message: 'Interview session evaluated', session });
  } catch (error) {
    next(error);
  }
};

const getSessions = async (req, res, next) => {
  try {
    const userId = extractUserId(req);
    const sessions = await InterviewSession.find({ userId }).sort({ createdAt: -1 }).lean();
    const completed = sessions.filter((s) => s.status === 'completed');
    const averageScore =
      completed.length > 0
        ? Math.round(completed.reduce((sum, s) => sum + (s.overallScore || 0), 0) / completed.length)
        : 0;
    const latestScore = completed[0]?.overallScore ?? 0;

    const verdictRank = { 'Strong Hire': 4, Hire: 3, 'Lean Hire': 2, 'Needs Prep': 1 };
    let bestVerdict = '';
    for (const s of completed) {
      if ((verdictRank[s.hiringVerdict] || 0) > (verdictRank[bestVerdict] || 0)) {
        bestVerdict = s.hiringVerdict;
      }
    }

    const weakTopics = Array.from(
      new Set(completed.flatMap((s) => s.roadmapSyncTopics || s.weaknesses || []))
    ).slice(0, 5);

    res.json({
      success: true,
      sessions,
      stats: {
        totalSessions: completed.length,
        averageScore,
        latestScore,
        bestVerdict: bestVerdict || 'Pending',
        weakTopics
      }
    });
  } catch (error) {
    next(error);
  }
};

const synthesizeSpeech = async (req, res) => {
  try {
    const { text = '', personaRole = '' } = req.body || {};
    const cleanText = String(text)
      .replace(/[`*_#>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 900);

    if (!cleanText) {
      return res.json({ success: false, fallbackBrowserTTS: true });
    }

    const isFemale = /ananya|hr|people|culture/i.test(String(personaRole));
    const voice = isFemale ? 'en-IN-NeerjaNeural' : 'en-IN-PrabhatNeural';

    const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const audioBuffer = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('TTS timeout')), 6000);
      const { audioStream } = tts.toStream(cleanText, { rate: '-3%', pitch: '+0Hz' });
      const chunks = [];
      audioStream.on('data', (chunk) => chunks.push(chunk));
      audioStream.on('end', () => {
        clearTimeout(timeout);
        resolve(Buffer.concat(chunks));
      });
      audioStream.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    if (!audioBuffer || audioBuffer.length === 0) {
      return res.json({ success: false, fallbackBrowserTTS: true });
    }

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length,
      'Cache-Control': 'no-store'
    });
    return res.send(audioBuffer);
  } catch (err) {
    console.warn('[Interview TTS] Neural TTS unavailable, falling back to browser speech:', err?.message);
    return res.json({ success: false, fallbackBrowserTTS: true });
  }
};

module.exports = {
  startSession,
  respondToTurn,
  submitSessionAnswers,
  getSessions,
  synthesizeSpeech
};
