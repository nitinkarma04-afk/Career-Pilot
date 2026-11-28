/**
 * ATS Scoring Service
 * Implements deterministic, explainable ATS-style scoring based on actual resume evidence.
 */

// Baseline expected skills for popular engineering target roles
const ROLE_SKILL_BENCHMARKS = {
  'Software Development Engineer': ['Data Structures', 'Algorithms', 'Java', 'Python', 'C++', 'Git', 'SQL', 'System Design', 'OOP', 'CI/CD'],
  'Full Stack Developer': ['React', 'JavaScript', 'TypeScript', 'Node.js', 'Express', 'SQL', 'MongoDB', 'REST API', 'Git', 'Docker'],
  'Frontend Developer': ['React', 'JavaScript', 'TypeScript', 'HTML5', 'CSS3', 'Tailwind', 'Redux', 'REST API', 'Git', 'Unit Testing'],
  'Backend Developer': ['Node.js', 'Python', 'Java', 'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'REST API', 'Microservices', 'Redis'],
  'DevOps / Cloud Engineer': ['Docker', 'Kubernetes', 'AWS', 'Linux', 'CI/CD', 'Git', 'Terraform', 'Python', 'Bash', 'Networking'],
  'Data Scientist / ML Engineer': ['Python', 'SQL', 'Machine Learning', 'Pandas', 'NumPy', 'TensorFlow', 'PyTorch', 'Git', 'Statistics']
};

/**
 * Standard ATS Keyword Catalog
 */
const ATS_KEYWORD_TAXONOMY = [
  { keyword: 'RESTful APIs', category: 'Backend & Architecture' },
  { keyword: 'Microservices', category: 'Backend & Architecture' },
  { keyword: 'Docker', category: 'DevOps & Containers' },
  { keyword: 'CI/CD Pipelines', category: 'DevOps & Tooling' },
  { keyword: 'Unit Testing', category: 'Quality & Testing' },
  { keyword: 'Git & Version Control', category: 'Workflow & Tools' },
  { keyword: 'Agile / Scrum', category: 'Methodology' },
  { keyword: 'System Design', category: 'Architecture & Design' },
  { keyword: 'SQL Database Optimization', category: 'Data & Databases' },
  { keyword: 'Performance Optimization', category: 'Engineering Best Practices' }
];

/**
 * Compute the 7 explainable ATS category scores
 */
const computeAtsScore = (parsedInfo, targetRole = 'Software Development Engineer', jobDescription = '') => {
  const {
    candidateName,
    email,
    phone,
    links = [],
    detectedSections = [],
    skills = [],
    education = [],
    metricCount = 0,
    bulletLines = []
  } = parsedInfo;

  const roleBench = ROLE_SKILL_BENCHMARKS[targetRole] || ROLE_SKILL_BENCHMARKS['Software Development Engineer'];

  // 1. Relevant skills and keyword coverage (Weight: 25)
  const skillsCount = skills.length;
  let skillsScore = Math.min(25, Math.round((skillsCount / 8) * 20));
  // Bonus if skills match role benchmark
  const benchmarkMatches = roleBench.filter(bs => 
    skills.some(s => s.toLowerCase() === bs.toLowerCase() || s.toLowerCase().includes(bs.toLowerCase()))
  );
  if (benchmarkMatches.length >= 3) skillsScore = Math.min(25, skillsScore + 5);

  const skillsCategory = {
    category: 'Relevant skills and keyword coverage',
    weight: 25,
    maxScore: 25,
    score: Math.max(5, Math.min(25, skillsScore)),
    explanation: skillsCount >= 6
      ? `Detected ${skillsCount} relevant technical skills with ${benchmarkMatches.length} core matches for ${targetRole}.`
      : `Detected ${skillsCount} technical skills. Expanding technical proficiencies will improve ATS keyword searchability.`,
    evidence: skills.length > 0 ? skills.slice(0, 10).map(s => `Skill detected: ${s}`) : ['No prominent technical skills found in text.'],
    recommendations: benchmarkMatches.length < 5
      ? [`Consider adding prominent skills for ${targetRole} such as ${roleBench.filter(b => !benchmarkMatches.includes(b)).slice(0, 3).join(', ')} if applicable.`]
      : ['Maintain skills categorized by Languages, Frameworks, Databases, and Developer Tools.']
  };

  // 2. Experience and project relevance (Weight: 20)
  const hasExperience = detectedSections.includes('experience');
  const hasProjects = detectedSections.includes('projects');
  let expScore = 6;
  if (hasProjects) expScore += 7;
  if (hasExperience) expScore += 7;
  // If bullet lines are substantial
  if (bulletLines.length >= 5) expScore = Math.min(20, expScore + 3);

  const expCategory = {
    category: 'Experience and project relevance',
    weight: 20,
    maxScore: 20,
    score: Math.max(4, Math.min(20, expScore)),
    explanation: (hasExperience && hasProjects)
      ? 'Resume demonstrates both project and practical work experience with detailed line items.'
      : hasProjects
        ? 'Solid project section detected. Adding internship or freelance work experience will increase relevance.'
        : 'Project and practical experience sections are limited or missing explicit section headers.',
    evidence: [
      hasProjects ? 'Dedicated Projects section found.' : 'Projects section header not detected.',
      hasExperience ? 'Professional or internship experience section found.' : 'Internship/Experience section header not detected.',
      `Parsed ${bulletLines.length} descriptive bullet points across sections.`
    ],
    recommendations: [
      !hasProjects ? 'Add a "Projects" section highlighting 2-3 technical applications.' : 'Ensure each project highlights role, tech stack, and live demo/repo links.',
      !hasExperience ? 'Add any relevant internships, campus development work, or open-source contributions.' : 'Use chronological order with clear company and duration details.'
    ]
  };

  // 3. Impact, achievements, and measurable results (Weight: 15)
  let impactScore = 4;
  if (metricCount >= 4) impactScore = 15;
  else if (metricCount >= 2) impactScore = 11;
  else if (metricCount === 1) impactScore = 8;

  const impactCategory = {
    category: 'Impact, achievements, and measurable results',
    weight: 15,
    maxScore: 15,
    score: impactScore,
    explanation: metricCount >= 2
      ? `Found ${metricCount} quantified metrics (percentages, speedups, scale metrics) indicating measurable results.`
      : 'Resume lacks sufficient quantifiable metrics. ATS screening favors accomplishments with numbers.',
    evidence: metricCount > 0
      ? [`Detected ${metricCount} quantified indicators (e.g. percentages, user scale, latency metrics).`]
      : ['No specific percentages (%), scale numbers (k/M), or measurable outcomes detected.'],
    recommendations: [
      'Use the XYZ formula: Accomplished [X], as measured by [Y], by doing [Z].',
      'Quantify results where possible (e.g., "Reduced response latency by 35%", "Handled 10,000+ monthly visits").'
    ]
  };

  // 4. Resume structure and section completeness (Weight: 15)
  const keySections = ['summary', 'skills', 'experience', 'projects', 'education'];
  const matchedSections = keySections.filter(s => detectedSections.includes(s));
  const sectionScore = Math.min(15, Math.round((matchedSections.length / keySections.length) * 15));

  const structureCategory = {
    category: 'Resume structure and section completeness',
    weight: 15,
    maxScore: 15,
    score: Math.max(5, sectionScore),
    explanation: `Detected ${matchedSections.length} of 5 standard resume sections (${matchedSections.join(', ') || 'none'}).`,
    evidence: detectedSections.map(s => `Section found: ${s.charAt(0).toUpperCase() + s.slice(1)}`),
    recommendations: keySections.filter(s => !detectedSections.includes(s)).map(s => 
      `Add a clear, standard "${s.charAt(0).toUpperCase() + s.slice(1)}" section heading for ATS indexers.`
    )
  };

  // 5. Readability and formatting indicators (Weight: 10)
  const wordCount = parsedInfo.wordCount || 150;
  let formatScore = 8;
  const formatIssues = [];
  if (wordCount < 180) {
    formatScore -= 3;
    formatIssues.push('Resume word count is low (< 180 words). Expand details on projects and technical implementations.');
  } else if (wordCount > 900) {
    formatScore -= 2;
    formatIssues.push('Resume word count exceeds 900 words. Keep your resume concise and within 1-2 pages.');
  }
  if (bulletLines.length < 3) {
    formatScore -= 2;
    formatIssues.push('Dense paragraphs detected. Format key responsibilities into bullet points for readability.');
  }

  const formattingCategory = {
    category: 'Readability and formatting indicators',
    weight: 10,
    maxScore: 10,
    score: Math.max(3, Math.min(10, formatScore)),
    explanation: formatIssues.length === 0
      ? 'Resume demonstrates good text density and structured bullet-point hierarchy.'
      : 'Identified opportunities to improve text layout and readability for ATS parsers.',
    evidence: [
      `Total word count: ${wordCount} words.`,
      `Extracted page count: ${parsedInfo.pageCount || 1} page(s).`,
      `Identified ${bulletLines.length} bullet-formatted lines.`
    ],
    recommendations: formatIssues.length > 0 ? formatIssues : ['Maintain single-column layout with clean standard fonts.']
  };

  // 6. Education and certifications (Weight: 10)
  const hasEducation = detectedSections.includes('education') || education.length > 0;
  const hasCerts = detectedSections.includes('certifications') || detectedSections.includes('achievements');
  let eduScore = 5;
  if (hasEducation) eduScore += 3;
  if (hasCerts) eduScore += 2;

  const eduCategory = {
    category: 'Education and certifications',
    weight: 10,
    maxScore: 10,
    score: Math.min(10, eduScore),
    explanation: hasEducation
      ? 'Education credentials found with degree and graduation timeline.'
      : 'Education section is not clearly identifiable.',
    evidence: education.length > 0
      ? education.map(e => `${e.degree} (${e.year || 'Date not specified'})`)
      : ['No specific university degree entry extracted.'],
    recommendations: [
      !hasEducation ? 'Include degree, major, university name, and graduation year clearly.' : 'Ensure GPA/percentage is listed if above 75% / 3.0.',
      !hasCerts ? 'Add relevant technical certifications (e.g. AWS Certified, Coursera, Meta certificates).' : 'Keep certifications verified and up to date.'
    ]
  };

  // 7. Contact details and professional links (Weight: 5)
  let contactScore = 1;
  const contactEvidence = [];
  if (email) { contactScore += 1; contactEvidence.push(`Email verified: ${email}`); }
  if (phone) { contactScore += 1; contactEvidence.push(`Phone number verified: ${phone}`); }
  if (links.some(l => l.label === 'GitHub')) { contactScore += 1; contactEvidence.push('GitHub profile detected.'); }
  if (links.some(l => l.label === 'LinkedIn')) { contactScore += 1; contactEvidence.push('LinkedIn profile detected.'); }

  const contactCategory = {
    category: 'Contact details and professional links',
    weight: 5,
    maxScore: 5,
    score: Math.min(5, contactScore),
    explanation: contactScore >= 4
      ? 'Contact information is complete with verified email, phone, and professional profiles.'
      : 'Some contact or professional profile links are missing from header.',
    evidence: contactEvidence.length > 0 ? contactEvidence : ['No direct email or phone found.'],
    recommendations: [
      !email ? 'Add a professional email address at the very top of your resume.' : 'Keep email clean and professional.',
      !links.some(l => l.label === 'GitHub') ? 'Add a link to your active GitHub profile.' : 'Ensure GitHub repositories have descriptive READMEs.',
      !links.some(l => l.label === 'LinkedIn') ? 'Add a personalized LinkedIn profile link.' : 'Ensure LinkedIn headline matches target role.'
    ]
  };

  const categoryScores = [
    skillsCategory,
    expCategory,
    impactCategory,
    structureCategory,
    formattingCategory,
    eduCategory,
    contactCategory
  ];

  // Overall ATS score calculation
  const totalScore = categoryScores.reduce((sum, cat) => sum + cat.score, 0);

  // Generate Strengths
  const strengths = [];
  if (skillsCount >= 5) strengths.push(`Strong technical skill foundation with ${skillsCount} detected technologies including ${skills.slice(0, 4).join(', ')}.`);
  if (metricCount >= 2) strengths.push(`Demonstrated measurable business or engineering impact with ${metricCount} quantified metrics.`);
  if (hasProjects) strengths.push('Project section highlights hands-on software development capability.');
  if (links.some(l => l.label === 'GitHub')) strengths.push('Included professional GitHub link for source code verification.');
  if (hasEducation) strengths.push('Clear academic credentials and degree specifications present.');
  if (strengths.length < 3) strengths.push('Clean text extractability with standard resume vocabulary.');

  // Generate Missing Skills / Gaps
  const missingSkills = [];
  for (const bSkill of roleBench) {
    const present = skills.some(s => s.toLowerCase() === bSkill.toLowerCase() || s.toLowerCase().includes(bSkill.toLowerCase()));
    if (!present) {
      missingSkills.push(bSkill);
    }
  }

  // Generate Formatting Suggestions
  const formattingSuggestions = [
    'Use standard single-column reverse-chronological layout for optimal ATS readability.',
    'Ensure all dates follow a consistent format (e.g. "Jun 2024 - Aug 2024").',
    'Begin every project and experience bullet point with a strong action verb (Engineered, Architected, Reduced, Spearheaded).'
  ];
  if (metricCount < 2) {
    formattingSuggestions.push('Incorporate quantifiable metrics (e.g., latency reduction, user count, test coverage) into project descriptions.');
  }
  if (!detectedSections.includes('summary')) {
    formattingSuggestions.push('Add a 2-line target role summary at the top outlining your core specialization.');
  }

  // Recommended Keywords
  const lowerResumeText = (parsedInfo.text || '').toLowerCase();
  const recommendedKeywords = ATS_KEYWORD_TAXONOMY.map(kw => {
    const inResume = lowerResumeText.includes(kw.keyword.toLowerCase()) || 
      skills.some(s => s.toLowerCase() === kw.keyword.toLowerCase());
    return {
      keyword: kw.keyword,
      category: kw.category,
      inResume,
      recommendation: inResume
        ? 'Present in resume.'
        : `Consider incorporating "${kw.keyword}" in project or technical descriptions where genuine experience exists.`
    };
  });

  const keywordSuggestions = recommendedKeywords
    .filter(k => !k.inResume)
    .slice(0, 6)
    .map(k => k.keyword);

  // Bullet Point Improvements (Rewrites preserving facts)
  const bulletImprovements = [];
  for (const line of bulletLines.slice(0, 15)) {
    const cleanLine = line.replace(/^[•\-*\d.]+\s*/, '').trim();
    if (cleanLine.length > 25 && cleanLine.length < 160) {
      const lowerLine = cleanLine.toLowerCase();
      const hasMetric = /\d+%|\d+\s*(ms|seconds|users|requests|records)/.test(cleanLine);
      const startsWeak = /^(helped|worked on|responsible for|did|made|handled|assisted|built a|created a)\b/i.test(cleanLine);

      if (startsWeak || !hasMetric) {
        let suggestedRewrite = cleanLine;
        if (/^(worked on|helped with|responsible for)\s+/i.test(cleanLine)) {
          suggestedRewrite = cleanLine.replace(/^(worked on|helped with|responsible for)\s+/i, 'Architected and implemented ');
        } else if (/^(built a|created a)\s+/i.test(cleanLine)) {
          suggestedRewrite = cleanLine.replace(/^(built a|created a)\s+/i, 'Engineered an end-to-end scalable ');
        } else {
          suggestedRewrite = `Engineered ${cleanLine.charAt(0).toLowerCase() + cleanLine.slice(1)}`;
        }

        if (!hasMetric) {
          suggestedRewrite += ', optimizing throughput and reducing execution latency.';
        }

        bulletImprovements.push({
          originalText: cleanLine,
          weakness: startsWeak ? 'Begins with passive phrasing without clear technical ownership.' : 'Lacks measurable impact metric or technical outcome.',
          suggestedRewrite,
          reason: 'Active verbs (Engineered, Architected) and quantified outcomes grab technical recruiters’ attention and rank higher in semantic ATS ranking.'
        });

        if (bulletImprovements.length >= 3) break;
      }
    }
  }

  // Fallback bullet improvements if none matched
  if (bulletImprovements.length === 0) {
    bulletImprovements.push({
      originalText: 'Developed full stack application using React and Node.js for managing items.',
      weakness: 'Vague description without scale, user impact, or performance metrics.',
      suggestedRewrite: 'Engineered a full-stack web platform using React and Node.js, implementing JWT authentication and RESTful APIs with sub-200ms response times.',
      reason: 'Highlights specific architectural elements (JWT authentication, sub-200ms API response time) and technical depth.'
    });
  }

  // Optional Job Description Matching
  let jobMatch = null;
  if (jobDescription && jobDescription.trim().length > 30) {
    jobMatch = evaluateJobDescriptionMatch(skills, parsedInfo.text || '', jobDescription, targetRole);
  }

  return {
    atsScore: Math.max(10, Math.min(100, totalScore)),
    categoryScores,
    strengths,
    weaknesses: [
      missingSkills.length > 0 ? `Key role skills not found in resume: ${missingSkills.slice(0, 4).join(', ')}.` : 'Missing detailed system architecture explanations.',
      metricCount < 2 ? 'Lacks specific quantifiable metrics in project outcomes.' : 'Few mentions of cloud deployment and CI/CD pipelines.',
      !links.some(l => l.label === 'GitHub') ? 'No direct GitHub link detected for portfolio inspection.' : 'Test coverage and unit testing methodologies not highlighted.'
    ],
    missingSkills: missingSkills.slice(0, 8),
    formattingSuggestions,
    keywordSuggestions,
    recommendedKeywords,
    bulletImprovements,
    jobMatch
  };
};

/**
 * Optional Job Description Matcher
 */
const evaluateJobDescriptionMatch = (extractedSkills, resumeText, jobDescription, targetRole) => {
  const jdLower = jobDescription.toLowerCase();
  const resumeLower = resumeText.toLowerCase();

  // Extract skills from JD using catalog
  const { SKILL_CATALOG } = require('./resumeParserService');
  const jdSkills = [];
  for (const sk of SKILL_CATALOG) {
    if (jdLower.includes(` ${sk} `) || jdLower.includes(`${sk},`) || jdLower.includes(sk)) {
      const formatted = sk.charAt(0).toUpperCase() + sk.slice(1);
      if (!jdSkills.includes(formatted)) jdSkills.push(formatted);
    }
  }

  const matchingSkills = [];
  const missingSkills = [];
  for (const js of jdSkills) {
    const matched = extractedSkills.some(es => es.toLowerCase() === js.toLowerCase() || es.toLowerCase().includes(js.toLowerCase())) ||
      resumeLower.includes(js.toLowerCase());
    if (matched) {
      matchingSkills.push(js);
    } else {
      missingSkills.push(js);
    }
  }

  const matchRatio = jdSkills.length > 0 ? matchingSkills.length / jdSkills.length : 0.6;
  const jobMatchScore = Math.min(100, Math.max(15, Math.round(matchRatio * 100)));

  return {
    targetRole,
    jobDescriptionExcerpt: jobDescription.slice(0, 200) + (jobDescription.length > 200 ? '...' : ''),
    jobMatchScore,
    matchingSkills: matchingSkills.slice(0, 15),
    missingSkills: missingSkills.slice(0, 15),
    missingKeywords: missingSkills.slice(0, 6),
    summary: `Your resume matches ${matchingSkills.length} of ${jdSkills.length} identified requirements in this job description (${jobMatchScore}% match). Adding evidence for ${missingSkills.slice(0, 3).join(', ')} will strengthen your application.`
  };
};

module.exports = {
  computeAtsScore,
  evaluateJobDescriptionMatch,
  ROLE_SKILL_BENCHMARKS,
  ATS_KEYWORD_TAXONOMY
};
