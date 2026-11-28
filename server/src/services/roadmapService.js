/**
 * Personalized Roadmap Generation & Adaptation Service
 */

const { generateJSON, isMockMode } = require('../ai/llmClient');

const ALLOWED_CATEGORIES = [
  'DSA',
  'Core Tech',
  'System Design',
  'Resume',
  'Interview',
  'Projects',
];

const ALLOWED_PRIORITIES = ['High', 'Medium', 'Low'];

/**
 * Validate and normalize AI-generated roadmap weeks against the Mongoose Roadmap schema.
 *
 * @param {Array<Object>} rawWeeks - Raw weeks array returned by the LLM
 * @returns {Array<Object>} Sanitized weeks array compliant with Roadmap.js
 */
const sanitizeWeeks = (rawWeeks) => {
  if (!Array.isArray(rawWeeks)) {
    return [];
  }

  return rawWeeks
    .filter((week) => week && typeof week === 'object')
    .slice(0, 4)
    .map((week, weekIdx) => {
      const weekNumber = weekIdx + 1;
      const rawTasks = Array.isArray(week.tasks) ? week.tasks : [];

      const sanitizedTasks = rawTasks
        .filter((task) => task && typeof task === 'object')
        .slice(0, 5)
        .map((task, taskIdx) => ({
          taskId: `w${weekNumber}-t${taskIdx + 1}`,
          title:
            typeof task.title === 'string' && task.title.trim()
              ? task.title.trim()
              : `Task ${taskIdx + 1}`,
          description:
            typeof task.description === 'string' ? task.description.trim() : '',
          category: ALLOWED_CATEGORIES.includes(task.category)
            ? task.category
            : 'Core Tech',
          priority: ALLOWED_PRIORITIES.includes(task.priority)
            ? task.priority
            : 'Medium',
          estimatedTime:
            typeof task.estimatedTime === 'string' && task.estimatedTime.trim()
              ? task.estimatedTime.trim()
              : '3 hours',
          status: 'pending',
          completionPercentage: 0,
        }));

      return {
        weekNumber,
        title:
          typeof week.title === 'string' && week.title.trim()
            ? week.title.trim()
            : `Week ${weekNumber}: Career Preparation`,
        description:
          typeof week.description === 'string' ? week.description.trim() : '',
        status: weekNumber === 1 ? 'in_progress' : 'locked',
        tasks: sanitizedTasks,
      };
    });
};

/**
 * Generate a fallback/mock 3-week roadmap dynamically interpolated with the student's target role and skill gaps.
 *
 * @param {string} [targetRole='Software Development Engineer'] - Target job role
 * @param {Array<string>} [highPriorityGaps=['Core Fundamentals', 'System Design']] - Priority skill gaps
 * @returns {{ targetRole: string, overallProgress: number, weeks: Array<Object> }}
 */
const generateDefaultRoadmap = (
  targetRole = 'Software Development Engineer',
  highPriorityGaps = ['Core Fundamentals', 'System Design']
) => {
  const gaps =
    Array.isArray(highPriorityGaps) && highPriorityGaps.length > 0
      ? highPriorityGaps
      : ['Core Fundamentals', 'System Design'];

  const primaryGap = gaps[0];
  const secondaryGap = gaps[1] || gaps[0];
  const gapSummary = gaps.slice(0, 3).join(', ');

  return {
    targetRole,
    overallProgress: 0,
    weeks: [
      {
        weekNumber: 1,
        title: `Week 1: ${targetRole} Foundations & ${primaryGap}`,
        description: `Build core momentum for ${targetRole} by addressing ${primaryGap}, DSA fundamentals, and ATS resume alignment.`,
        status: 'in_progress',
        tasks: [
          {
            taskId: 'w1-t1',
            title: `${primaryGap} Core Concepts & Practice`,
            description: `Master foundational concepts and hands-on exercises in ${primaryGap} for ${targetRole} interviews.`,
            category: 'Core Tech',
            priority: 'High',
            estimatedTime: '4 hours',
            status: 'pending',
            completionPercentage: 0,
          },
          {
            taskId: 'w1-t2',
            title: 'Array & String DSA Practice',
            description:
              'Solve 5 LeetCode-style problems on Two Pointers and Sliding Window.',
            category: 'DSA',
            priority: 'High',
            estimatedTime: '3 hours',
            status: 'pending',
            completionPercentage: 0,
          },
          {
            taskId: 'w1-t3',
            title: `Resume ATS Optimization for ${targetRole}`,
            description: `Incorporate target keywords (${gapSummary}) into quantified project bullets.`,
            category: 'Resume',
            priority: 'Medium',
            estimatedTime: '2 hours',
            status: 'pending',
            completionPercentage: 0,
          },
        ],
      },
      {
        weekNumber: 2,
        title: `Week 2: Applied ${secondaryGap} & Problem Solving`,
        description: `Deepen practical skills in ${secondaryGap}, tree/graph algorithms, and role-specific technical interviews.`,
        status: 'locked',
        tasks: [
          {
            taskId: 'w2-t1',
            title: 'Tree Traversals & BST Operations',
            description:
              'Practice Inorder, Preorder, Postorder, and BST searching patterns.',
            category: 'DSA',
            priority: 'High',
            estimatedTime: '5 hours',
            status: 'pending',
            completionPercentage: 0,
          },
          {
            taskId: 'w2-t2',
            title: `${secondaryGap} Hands-On Project Module`,
            description: `Build a focused mini-project applying ${secondaryGap} in a ${targetRole} workflow.`,
            category: 'Projects',
            priority: 'High',
            estimatedTime: '4 hours',
            status: 'pending',
            completionPercentage: 0,
          },
          {
            taskId: 'w2-t3',
            title: `Technical Mock Interview - ${targetRole}`,
            description: `Complete an AI mock interview focused on ${targetRole} core concepts and problem solving.`,
            category: 'Interview',
            priority: 'Medium',
            estimatedTime: '1 hour',
            status: 'pending',
            completionPercentage: 0,
          },
        ],
      },
      {
        weekNumber: 3,
        title: `Week 3: System Design & ${targetRole} Readiness`,
        description: `Consolidate dynamic programming, architecture patterns, and end-to-end ${targetRole} interview readiness.`,
        status: 'locked',
        tasks: [
          {
            taskId: 'w3-t1',
            title: 'Dynamic Programming Patterns',
            description:
              'Solve 1D/2D DP problems (0/1 Knapsack, Longest Common Subsequence).',
            category: 'DSA',
            priority: 'High',
            estimatedTime: '6 hours',
            status: 'pending',
            completionPercentage: 0,
          },
          {
            taskId: 'w3-t2',
            title: `System Design for ${targetRole}`,
            description:
              'Study scalability, caching strategies, API design, and database trade-offs.',
            category: 'System Design',
            priority: 'Medium',
            estimatedTime: '4 hours',
            status: 'pending',
            completionPercentage: 0,
          },
          {
            taskId: 'w3-t3',
            title: `Full ${targetRole} Technical & Behavioral Interview`,
            description:
              'Complete a comprehensive mock interview assessment.',
            category: 'Interview',
            priority: 'High',
            estimatedTime: '1.5 hours',
            status: 'pending',
            completionPercentage: 0,
          },
        ],
      },
    ],
  };
};

/**
 * Generate a personalized 3-week learning roadmap using Gemini AI (or default fallback in mock mode).
 *
 * @param {Object} params - Student profile and gap context
 * @param {string} [params.targetRole='Software Development Engineer'] - Student's target job role
 * @param {Array<string|Object>} [params.studentSkills=[]] - Current skills possessed by the student
 * @param {Array<string>} [params.highPriorityGaps=[]] - High-priority missing or weak skills
 * @param {Array<string>} [params.dsaWeakTopics=[]] - Weak DSA topics from assessments
 * @returns {Promise<{ targetRole: string, overallProgress: number, weeks: Array<Object> }>}
 */
const generatePersonalizedRoadmap = async ({
  targetRole = 'Software Development Engineer',
  studentSkills = [],
  highPriorityGaps = [],
  dsaWeakTopics = [],
} = {}) => {
  if (isMockMode()) {
    return generateDefaultRoadmap(targetRole, highPriorityGaps);
  }

  const formattedSkills = Array.isArray(studentSkills)
    ? studentSkills
        .map((skill) => (typeof skill === 'string' ? skill : skill?.name))
        .filter(Boolean)
    : [];

  const formattedGaps = Array.isArray(highPriorityGaps)
    ? highPriorityGaps.filter(Boolean)
    : [];

  const formattedWeakTopics = Array.isArray(dsaWeakTopics)
    ? dsaWeakTopics.filter(Boolean)
    : [];

  const prompt = `Create a personalized 3-week career preparation roadmap for an engineering student targeting the role of "${targetRole}".

Student Context:
- Target Role: ${targetRole}
- Current Skills: ${formattedSkills.length > 0 ? formattedSkills.join(', ') : 'None specified'}
- High-Priority Skill Gaps: ${formattedGaps.length > 0 ? formattedGaps.join(', ') : 'None specified'}
- DSA Weak Topics: ${formattedWeakTopics.length > 0 ? formattedWeakTopics.join(', ') : 'None specified'}

Requirements:
1. Return a JSON object with a single top-level key "weeks" containing an array of exactly 3 week objects.
2. Each week object must have:
   - "weekNumber" (1, 2, or 3)
   - "title" (concise week title tailored to ${targetRole})
   - "description" (1-2 sentence summary of the week's focus)
   - "tasks" (array of 3 to 5 concrete, actionable tasks)
3. Each task object must have:
   - "title" (specific, actionable task title)
   - "description" (clear instructions and measurable outcome)
   - "category" (MUST be one of: "DSA", "Core Tech", "System Design", "Resume", "Interview", "Projects")
   - "priority" (MUST be one of: "High", "Medium", "Low")
   - "estimatedTime" (e.g., "3 hours", "4 hours")
4. Prioritize closing the student's high-priority skill gaps and DSA weak topics while building toward ${targetRole} interview readiness.`;

  const aiResult = await generateJSON(prompt, {
    task: 'roadmap_generation',
    agent: 'roadmap',
    systemInstruction:
      'You are an expert technical career coach. Return only valid JSON matching the requested 3-week roadmap schema.',
    requiredFields: ['weeks'],
    temperature: 0.3,
  });

  const sanitizedWeeks = sanitizeWeeks(aiResult?.weeks);

  if (sanitizedWeeks.length === 0) {
    throw new Error('AI returned an empty or invalid roadmap weeks array.');
  }

  return {
    targetRole,
    overallProgress: 0,
    weeks: sanitizedWeeks,
  };
};

module.exports = {
  generateDefaultRoadmap,
  generatePersonalizedRoadmap,
  sanitizeWeeks,
};
