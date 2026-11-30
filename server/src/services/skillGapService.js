/**
 * Skill Gap Analysis Engine Service
 */

const SKILL_ALIASES = {
  node: 'node.js',
  nodejs: 'node.js',
  'node.js': 'node.js',
  express: 'express.js',
  expressjs: 'express.js',
  'express.js': 'express.js',
  react: 'react',
  reactjs: 'react',
  'react.js': 'react',
  next: 'next.js',
  nextjs: 'next.js',
  'next.js': 'next.js',
  ts: 'typescript',
  typescript: 'typescript',
  js: 'javascript',
  javascript: 'javascript',
  git: 'git & github',
  github: 'git & github',
  'git & github': 'git & github',
  postgres: 'postgresql',
  postgresql: 'postgresql',
  mysql: 'mysql',
  mongodb: 'mongodb',
  mongo: 'mongodb',
  rest: 'rest apis',
  'rest api': 'rest apis',
  'rest apis': 'rest apis',
  'restful api': 'rest apis',
  'restful apis': 'rest apis',
  ml: 'machine learning',
  'machine learning': 'machine learning',
  dl: 'deep learning',
  'deep learning': 'deep learning',
  genai: 'generative ai',
  'generative ai': 'generative ai',
  tailwind: 'tailwind css',
  'tailwind css': 'tailwind css',
  cicd: 'ci/cd',
  'ci/cd': 'ci/cd',
  k8s: 'kubernetes',
  kubernetes: 'kubernetes',
};

const SQL_EQUIVALENTS = ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite'];

const EXTRA_INDUSTRY_SKILLS = [
  'TypeScript',
  'Docker',
  'Kubernetes',
  'Redis',
  'AWS',
  'CI/CD',
  'Jest',
  'GraphQL',
  'Next.js',
  'Tailwind CSS',
  'System Design',
  'Microservices',
];

const normalizeSkillName = (skill = '') => {
  const lower = typeof skill === 'string' ? skill.trim().toLowerCase() : '';
  if (!lower) return '';
  return SKILL_ALIASES[lower] || lower;
};

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Extract real technical skills from a raw job description string.
 * Falls back to getRoleRequirements(targetRole) if fewer than 2 skills are detected.
 */
const extractSkillsFromJobDescription = (jdText = '', targetRole = '') => {
  const text = typeof jdText === 'string' ? jdText.trim() : '';
  if (!text) return getRoleRequirements(targetRole);

  // Build ordered unique catalog of canonical skills
  const catalog = [];
  const seenCatalog = new Set();
  const addCatalog = (skill) => {
    const key = skill.toLowerCase();
    if (!seenCatalog.has(key)) {
      seenCatalog.add(key);
      catalog.push(skill);
    }
  };

  Object.values(ROLE_SKILL_MATRIX).forEach((entry) => {
    entry.requiredSkills.forEach(addCatalog);
    entry.preferredSkills.forEach(addCatalog);
  });
  EXTRA_INDUSTRY_SKILLS.forEach(addCatalog);

  // Map canonical skill -> all searchable tokens/aliases
  const aliasMap = new Map();
  catalog.forEach((skill) => {
    const norm = normalizeSkillName(skill);
    const terms = new Set([skill.toLowerCase(), norm]);
    Object.entries(SKILL_ALIASES).forEach(([alias, canonical]) => {
      if (canonical === norm) terms.add(alias);
    });
    aliasMap.set(skill, Array.from(terms));
  });

  const lowerText = text.toLowerCase();
  const extracted = [];
  const extractedNorms = new Set();

  for (const skill of catalog) {
    const terms = aliasMap.get(skill) || [skill.toLowerCase()];
    const matched = terms.some((term) => {
      if (!term) return false;
      const pattern = new RegExp(`(^|[^a-z0-9+])${escapeRegExp(term)}([^a-z0-9+]|$)`, 'i');
      return pattern.test(lowerText);
    });
    const norm = normalizeSkillName(skill);
    if (matched && !extractedNorms.has(norm)) {
      extractedNorms.add(norm);
      extracted.push(skill);
    }
  }

  if (extracted.length >= 2) {
    return {
      requiredSkills: extracted.slice(0, 6),
      preferredSkills: extracted.slice(6, 10),
    };
  }

  return getRoleRequirements(targetRole);
};

const ROLE_SKILL_MATRIX = {
  'Software Development Engineer': {
    requiredSkills: ['DSA', 'JavaScript', 'SQL', 'OOP', 'Git & GitHub'],
    preferredSkills: ['System Design', 'Docker', 'AWS', 'REST APIs'],
  },
  'Full Stack Developer': {
    requiredSkills: ['React', 'Node.js', 'JavaScript', 'SQL', 'MongoDB', 'REST APIs'],
    preferredSkills: ['TypeScript', 'Docker', 'AWS', 'System Design'],
  },
  'Frontend Developer': {
    requiredSkills: ['React', 'JavaScript', 'TypeScript', 'HTML', 'CSS'],
    preferredSkills: ['Next.js', 'Tailwind CSS', 'REST APIs', 'Git & GitHub'],
  },
  'Backend Developer': {
    requiredSkills: ['Node.js', 'Express.js', 'SQL', 'MongoDB', 'REST APIs', 'DSA'],
    preferredSkills: ['Docker', 'Redis', 'AWS', 'System Design'],
  },
  'Java Developer': {
    requiredSkills: ['Java', 'Spring Boot', 'SQL', 'OOP', 'DSA'],
    preferredSkills: ['Docker', 'Microservices', 'AWS', 'System Design'],
  },
  'Data Analyst': {
    requiredSkills: ['SQL', 'Python', 'Data Analysis', 'Excel', 'Statistics'],
    preferredSkills: ['Power BI', 'Tableau', 'Pandas', 'Machine Learning'],
  },
  'Data Scientist': {
    requiredSkills: ['Python', 'SQL', 'Machine Learning', 'Data Analysis', 'Statistics'],
    preferredSkills: ['Deep Learning', 'TensorFlow', 'PyTorch', 'Docker'],
  },
  'DevOps Engineer': {
    requiredSkills: ['Docker', 'Linux', 'CI/CD', 'AWS', 'Git & GitHub'],
    preferredSkills: ['Kubernetes', 'Terraform', 'Azure', 'Python'],
  },
  'Machine Learning Engineer': {
    requiredSkills: ['Python', 'Machine Learning', 'Deep Learning', 'DSA', 'SQL'],
    preferredSkills: ['PyTorch', 'TensorFlow', 'Docker', 'Generative AI', 'AWS'],
  },
};

const ROLE_KEYWORD_MATCHERS = [
  { keywords: ['mern', 'full stack', 'fullstack'], role: 'Full Stack Developer' },
  { keywords: ['frontend', 'front-end', 'react'], role: 'Frontend Developer' },
  { keywords: ['backend', 'back-end', 'node'], role: 'Backend Developer' },
  { keywords: ['devops', 'cloud', 'sre', 'site reliability'], role: 'DevOps Engineer' },
  { keywords: ['machine learning', 'ml ', ' ml', 'deep learning', 'ai engineer', 'generative ai'], role: 'Machine Learning Engineer' },
  { keywords: ['data scientist'], role: 'Data Scientist' },
  { keywords: ['data analyst', 'data'], role: 'Data Analyst' },
];

/**
 * Resolve role-specific required and preferred skills using case-insensitive partial matching.
 *
 * @param {string} [targetRole=''] - Student's target job role
 * @returns {{ requiredSkills: string[], preferredSkills: string[] }}
 */
const getRoleRequirements = (targetRole = '') => {
  const normalized = typeof targetRole === 'string' ? targetRole.trim().toLowerCase() : '';

  if (normalized) {
    // Check exact case-insensitive matrix key match first
    const exactKey = Object.keys(ROLE_SKILL_MATRIX).find(
      (key) => key.toLowerCase() === normalized
    );
    if (exactKey) {
      return {
        requiredSkills: [...ROLE_SKILL_MATRIX[exactKey].requiredSkills],
        preferredSkills: [...ROLE_SKILL_MATRIX[exactKey].preferredSkills],
      };
    }

    // Check Java separately so "JavaScript" does not match "Java Developer"
    if (/\bjava\b/.test(normalized)) {
      return {
        requiredSkills: [...ROLE_SKILL_MATRIX['Java Developer'].requiredSkills],
        preferredSkills: [...ROLE_SKILL_MATRIX['Java Developer'].preferredSkills],
      };
    }

    if (normalized === 'ml' || normalized === 'ai') {
      return {
        requiredSkills: [...ROLE_SKILL_MATRIX['Machine Learning Engineer'].requiredSkills],
        preferredSkills: [...ROLE_SKILL_MATRIX['Machine Learning Engineer'].preferredSkills],
      };
    }

    for (const matcher of ROLE_KEYWORD_MATCHERS) {
      if (matcher.keywords.some((kw) => normalized.includes(kw))) {
        const matched = ROLE_SKILL_MATRIX[matcher.role];
        return {
          requiredSkills: [...matched.requiredSkills],
          preferredSkills: [...matched.preferredSkills],
        };
      }
    }
  }

  const fallback = ROLE_SKILL_MATRIX['Software Development Engineer'];
  return {
    requiredSkills: [...fallback.requiredSkills],
    preferredSkills: [...fallback.preferredSkills],
  };
};

/**
 * Analyze student skills against job or role requirements and compute prioritized skill gaps.
 *
 * @param {Array<Object>} [studentSkills=[]] - Student's current skills with proficiencyLevel
 * @param {Object} [targetJobRequirements={}] - Optional explicit requiredSkills and preferredSkills
 * @param {string} [targetRole='Software Development Engineer'] - Target role used when explicit requirements are absent
 * @returns {Object} Skill gap analysis summary and score
 */
const analyzeSkillGap = (
  studentSkills = [],
  targetJobRequirements = {},
  targetRole = 'Software Development Engineer'
) => {
  const roleDefaults = getRoleRequirements(targetRole);

  const targetRequired =
    Array.isArray(targetJobRequirements?.requiredSkills) &&
    targetJobRequirements.requiredSkills.length > 0
      ? targetJobRequirements.requiredSkills
      : roleDefaults.requiredSkills;

  const targetPreferred =
    Array.isArray(targetJobRequirements?.preferredSkills) &&
    targetJobRequirements.preferredSkills.length > 0
      ? targetJobRequirements.preferredSkills
      : roleDefaults.preferredSkills;

  const studentSkillMap = new Map();
  studentSkills.forEach((s) => {
    if (s && typeof s.name === 'string') {
      const raw = s.name.trim().toLowerCase();
      const canonical = normalizeSkillName(s.name);
      const prof = s.proficiencyLevel || 0;
      if (raw) {
        studentSkillMap.set(raw, Math.max(studentSkillMap.get(raw) || 0, prof));
      }
      if (canonical) {
        studentSkillMap.set(canonical, Math.max(studentSkillMap.get(canonical) || 0, prof));
      }
    }
  });

  const lookupProficiency = (targetSkill) => {
    const raw = targetSkill.trim().toLowerCase();
    const canonical = normalizeSkillName(targetSkill);
    let best = Math.max(
      studentSkillMap.get(raw) || 0,
      studentSkillMap.get(canonical) || 0
    );
    if (canonical === 'sql') {
      SQL_EQUIVALENTS.forEach((sqlAlias) => {
        best = Math.max(best, studentSkillMap.get(sqlAlias) || 0);
      });
    }
    return best;
  };

  const matchingSkills = [];
  const missingSkills = [];
  const gapItems = [];
  const highPriorityGaps = [];
  const mediumPriorityGaps = [];
  const strongSkills = [];

  // Evaluate Required Skills
  targetRequired.forEach((reqSkill) => {
    const currentProf = lookupProficiency(reqSkill);
    const requiredProf = 80;

    if (currentProf >= 70) {
      matchingSkills.push(reqSkill);
      strongSkills.push(reqSkill);
      gapItems.push({
        skill: reqSkill,
        currentProficiency: currentProf,
        requiredProficiency: requiredProf,
        priority: 'Strong',
        category: 'Required',
      });
    } else if (currentProf >= 40) {
      matchingSkills.push(reqSkill);
      mediumPriorityGaps.push(reqSkill);
      gapItems.push({
        skill: reqSkill,
        currentProficiency: currentProf,
        requiredProficiency: requiredProf,
        priority: 'Medium',
        category: 'Required',
      });
    } else {
      missingSkills.push(reqSkill);
      highPriorityGaps.push(reqSkill);
      gapItems.push({
        skill: reqSkill,
        currentProficiency: currentProf,
        requiredProficiency: requiredProf,
        priority: 'High',
        category: 'Required',
      });
    }
  });

  // Evaluate Preferred Skills
  targetPreferred.forEach((prefSkill) => {
    const currentProf = lookupProficiency(prefSkill);
    const requiredProf = 60;

    if (currentProf >= 60) {
      if (!matchingSkills.includes(prefSkill)) matchingSkills.push(prefSkill);
      strongSkills.push(prefSkill);
      gapItems.push({
        skill: prefSkill,
        currentProficiency: currentProf,
        requiredProficiency: requiredProf,
        priority: 'Strong',
        category: 'Preferred',
      });
    } else if (currentProf > 0) {
      mediumPriorityGaps.push(prefSkill);
      gapItems.push({
        skill: prefSkill,
        currentProficiency: currentProf,
        requiredProficiency: requiredProf,
        priority: 'Medium',
        category: 'Preferred',
      });
    } else {
      missingSkills.push(prefSkill);
      highPriorityGaps.push(prefSkill);
      gapItems.push({
        skill: prefSkill,
        currentProficiency: currentProf,
        requiredProficiency: requiredProf,
        priority: 'High',
        category: 'Preferred',
      });
    }
  });

  // Overall skill match percentage score
  const totalTargetSkills = targetRequired.length + targetPreferred.length;
  const matchedScore = Math.round(
    (matchingSkills.length / Math.max(1, totalTargetSkills)) * 100
  );

  return {
    skillScore: matchedScore,
    matchingSkills,
    missingSkills,
    gapItems,
    highPriorityGaps,
    mediumPriorityGaps,
    strongSkills,
  };
};

module.exports = {
  analyzeSkillGap,
  getRoleRequirements,
  extractSkillsFromJobDescription,
  normalizeSkillName,
  SKILL_ALIASES,
  ROLE_SKILL_MATRIX,
};
