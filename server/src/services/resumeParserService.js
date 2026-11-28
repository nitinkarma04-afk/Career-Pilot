/**
 * Resume Parser Service
 * Handles safe PDF text extraction, scanned PDF detection, and structured information parsing.
 */

const { PDFParse } = require('pdf-parse');

// Common technical skills dictionary for engineering / SDE roles
const SKILL_CATALOG = [
  // Programming Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'c', 'golang', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'sql', 'html', 'css', 'html5', 'css3', 'sass', 'r',
  // Frontend
  'react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'vue', 'vue.js', 'angular', 'redux', 'zustand', 'tailwind', 'tailwindcss', 'bootstrap', 'material-ui', 'webpack', 'vite',
  // Backend & APIs
  'node.js', 'nodejs', 'express', 'express.js', 'nestjs', 'django', 'fastapi', 'flask', 'spring boot', 'graphql', 'rest api', 'restful api', 'microservices', 'socket.io',
  // Databases & Storage
  'mongodb', 'postgresql', 'postgres', 'mysql', 'sqlite', 'redis', 'elasticsearch', 'prisma', 'mongoose', 'dynamodb', 'firebase',
  // Cloud & DevOps
  'docker', 'kubernetes', 'aws', 'amazon web services', 'gcp', 'google cloud', 'azure', 'ci/cd', 'git', 'github', 'gitlab', 'github actions', 'terraform', 'nginx', 'linux',
  // Core CS & Architecture
  'data structures', 'algorithms', 'dsa', 'system design', 'object-oriented programming', 'oop', 'operating systems', 'dbms', 'computer networks', 'unit testing', 'jest', 'cypress', 'mocha'
];

/**
 * Validate PDF header signature (magic bytes: %PDF-)
 */
const isValidPdfBuffer = (buffer) => {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  // %PDF- in ASCII: 0x25, 0x50, 0x44, 0x46, 0x2D
  return (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  );
};

/**
 * Extract raw text and metadata from a PDF buffer
 */
const extractTextFromBuffer = async (buffer) => {
  if (!isValidPdfBuffer(buffer)) {
    throw new Error('Invalid PDF format: File header does not match PDF signature.');
  }

  let parser = null;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    
    const rawText = result && typeof result.text === 'string' ? result.text : '';
    const pageCount = result?.total || result?.pages?.length || 1;

    // Clean up internal parser resources
    if (typeof parser.destroy === 'function') {
      try {
        await parser.destroy();
      } catch (e) {
        // Ignore destroy error
      }
    }

    // Normalize text: remove page header/footer markers like '-- 1 of 1 --'
    const cleanedText = rawText
      .replace(/--\s*\d+\s*of\s*\d+\s*--/gi, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .trim();

    // Check for scanned / image-only PDF
    const words = cleanedText.split(/\s+/).filter(w => w.length > 0);
    if (cleanedText.length < 80 || words.length < 20) {
      const err = new Error(
        'This PDF appears to be a scanned image or contains insufficient extractable text. Please upload a text-based PDF resume so our ATS parser can accurately evaluate your profile.'
      );
      err.code = 'INSUFFICIENT_TEXT';
      throw err;
    }

    return {
      text: cleanedText,
      pageCount,
      wordCount: words.length
    };
  } catch (error) {
    if (error.code === 'INSUFFICIENT_TEXT') {
      throw error;
    }
    // Handle password-protected or corrupt PDFs
    const msg = error.message || '';
    if (msg.toLowerCase().includes('password') || msg.toLowerCase().includes('encrypted')) {
      const err = new Error('The uploaded PDF is password-protected. Please upload an unprotected PDF.');
      err.code = 'PASSWORD_PROTECTED';
      throw err;
    }
    const err = new Error(`Failed to parse PDF document: ${error.message}`);
    err.code = 'CORRUPT_PDF';
    throw err;
  }
};

/**
 * Extract structured resume sections and metadata from normalized text
 */
const parseResumeStructure = (text, originalName = 'resume.pdf') => {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  // 1. Contact Details
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i;
  const phoneRegex = /(?:(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d{10,13})/;
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|github\.com\/[a-zA-Z0-9_-]+|linkedin\.com\/in\/[a-zA-Z0-9_-]+)/gi;

  const emailMatch = text.match(emailRegex);
  const email = emailMatch ? emailMatch[1].toLowerCase() : null;

  const phoneMatch = text.match(phoneRegex);
  const phone = phoneMatch ? phoneMatch[0] : null;

  const links = [];
  const linkMatches = text.match(urlRegex) || [];
  const seenUrls = new Set();
  for (const rawUrl of linkMatches) {
    const cleanUrl = rawUrl.replace(/[.,;:)]$/, '');
    if (!seenUrls.has(cleanUrl.toLowerCase())) {
      seenUrls.add(cleanUrl.toLowerCase());
      let label = 'Portfolio / Link';
      if (cleanUrl.includes('github.com')) label = 'GitHub';
      else if (cleanUrl.includes('linkedin.com')) label = 'LinkedIn';
      else if (cleanUrl.includes('leetcode.com')) label = 'LeetCode';
      links.push({ label, url: cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}` });
    }
  }

  // 2. Candidate Name extraction (first few lines)
  let candidateName = null;
  const reservedWords = ['resume', 'curriculum', 'vitae', 'cv', 'page', 'profile', 'summary', 'contact', 'education', 'skills'];
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    // Check if line looks like a person's name (2 to 4 words, letters only, no symbols/emails)
    if (!emailRegex.test(line) && !phoneRegex.test(line) && !line.includes('/') && !line.includes('@')) {
      const words = line.split(/\s+/);
      const isReserved = words.some(w => reservedWords.includes(w.toLowerCase()));
      if (!isReserved && words.length >= 2 && words.length <= 4 && /^[a-zA-Z\s.'-]+$/.test(line) && line.length < 40) {
        candidateName = line;
        break;
      }
    }
  }
  if (!candidateName) {
    // Fallback: derive clean name from filename
    const baseName = originalName.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ').trim();
    if (baseName.length > 2 && !baseName.toLowerCase().includes('resume')) {
      candidateName = baseName.replace(/\b\w/g, c => c.toUpperCase());
    } else {
      candidateName = 'Engineering Candidate';
    }
  }

  // 3. Section Segmentation
  const sectionKeywords = {
    summary: ['summary', 'professional summary', 'objective', 'about me', 'career objective'],
    skills: ['technical skills', 'skills', 'technologies', 'core competencies', 'skills & tools', 'proficiencies'],
    experience: ['experience', 'work experience', 'employment history', 'internships', 'professional experience'],
    projects: ['projects', 'academic projects', 'personal projects', 'key projects'],
    education: ['education', 'academic background', 'academics', 'qualifications'],
    certifications: ['certifications', 'certificates', 'licenses & certifications'],
    achievements: ['achievements', 'awards', 'honors', 'extracurricular', 'publications']
  };

  const detectedSections = [];
  const lowerText = text.toLowerCase();

  for (const [sectionKey, keywords] of Object.entries(sectionKeywords)) {
    for (const kw of keywords) {
      const pattern = new RegExp(`(^|\\n)\\s*${kw}\\s*(\\n|:|$)`, 'i');
      if (pattern.test(lowerText) || lowerText.includes(kw)) {
        if (!detectedSections.includes(sectionKey)) {
          detectedSections.push(sectionKey);
        }
        break;
      }
    }
  }

  // 4. Extract Skills
  const CANONICAL_SKILL_NAMES = {
    'typescript': 'TypeScript',
    'javascript': 'JavaScript',
    'node.js': 'Node.js',
    'nodejs': 'Node.js',
    'react': 'React',
    'react.js': 'React',
    'reactjs': 'React',
    'next.js': 'Next.js',
    'nextjs': 'Next.js',
    'vue': 'Vue.js',
    'vue.js': 'Vue.js',
    'angular': 'Angular',
    'postgresql': 'PostgreSQL',
    'postgres': 'PostgreSQL',
    'mongodb': 'MongoDB',
    'mysql': 'MySQL',
    'sqlite': 'SQLite',
    'redis': 'Redis',
    'graphql': 'GraphQL',
    'rest api': 'REST API',
    'restful api': 'REST API',
    'tailwind': 'Tailwind CSS',
    'tailwindcss': 'Tailwind CSS',
    'html': 'HTML',
    'html5': 'HTML5',
    'css': 'CSS',
    'css3': 'CSS3',
    'aws': 'AWS',
    'amazon web services': 'AWS',
    'gcp': 'GCP',
    'google cloud': 'GCP',
    'azure': 'Azure',
    'ci/cd': 'CI/CD',
    'dsa': 'DSA',
    'data structures': 'Data Structures',
    'algorithms': 'Algorithms',
    'system design': 'System Design',
    'oop': 'OOP',
    'dbms': 'DBMS',
    'sql': 'SQL',
    'python': 'Python',
    'docker': 'Docker',
    'kubernetes': 'Kubernetes',
    'git': 'Git',
    'github': 'GitHub',
    'gitlab': 'GitLab',
    'github actions': 'GitHub Actions',
    'unit testing': 'Unit Testing'
  };

  const detectedSkills = [];
  const normalizedLowerText = ` ${lowerText.replace(/[^a-zA-Z0-9#+.]/g, ' ')} `;
  for (const skill of SKILL_CATALOG) {
    const paddedSkill = ` ${skill} `;
    if (normalizedLowerText.includes(paddedSkill) || lowerText.includes(skill)) {
      const canonical = CANONICAL_SKILL_NAMES[skill.toLowerCase()];
      const formatted = canonical || skill
        .split(' ')
        .map(w => w === 'api' || w === 'apis' || w === 'dsa' || w === 'oop' || w === 'dbms' || w === 'aws' || w === 'gcp' || w === 'sql' || w === 'css' || w === 'html'
          ? w.toUpperCase()
          : w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      if (!detectedSkills.includes(formatted)) {
        detectedSkills.push(formatted);
      }
    }
  }

  // 5. Extract Education Entries
  const degreeKeywords = ['b.tech', 'btech', 'bachelor', 'b.e', 'b.s', 'm.tech', 'mtech', 'master', 'm.s', 'mca', 'bca', 'ph.d', 'diploma', 'computer science', 'information technology'];
  const education = [];
  for (const line of lines) {
    const lineLower = line.toLowerCase();
    if (degreeKeywords.some(deg => lineLower.includes(deg))) {
      education.push({
        degree: line.slice(0, 80),
        institution: 'University / Institute',
        year: line.match(/\b(20\d{2}|19\d{2})\b/)?.[0] || 'Present'
      });
      if (education.length >= 3) break;
    }
  }

  // 6. Detect Quantified Accomplishments / Metrics
  const metricRegex = /(?:\b\d+(?:\.\d+)?%|\$\d+(?:,\d+)*(?:\.\d+)?|\b\d+[kmbx]\b|\b\d+\s*(?:ms|seconds|users|requests|queries|stars|downloads|clients|records|tests)\b|increased|decreased|improved|reduced|optimized by \d+%?)/gi;
  const metricMatches = text.match(metricRegex) || [];
  const metricCount = metricMatches.length;

  // 7. Project & Bullet point detection
  const bulletLines = lines.filter(l => 
    l.startsWith('•') || l.startsWith('-') || l.startsWith('*') || /^\d+\./.test(l) || l.length > 30
  );

  return {
    candidateName,
    email,
    phone,
    links,
    detectedSections,
    skills: detectedSkills,
    education: education.length > 0 ? education : [{ degree: 'Degree in Computer Science / Engineering', year: '2026' }],
    metricCount,
    bulletLines: bulletLines.slice(0, 30)
  };
};

module.exports = {
  isValidPdfBuffer,
  extractTextFromBuffer,
  parseResumeStructure,
  SKILL_CATALOG
};
