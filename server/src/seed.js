const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { config } = require('./config/env');
const { connectDB } = require('./config/db');

const User = require('./models/User');
const StudentProfile = require('./models/StudentProfile');
const Resume = require('./models/Resume');
const JobDescription = require('./models/JobDescription');
const SkillGap = require('./models/SkillGap');
const Roadmap = require('./models/Roadmap');
const DSAProblem = require('./models/DSAProblem');
const DSAAssessment = require('./models/DSAAssessment');
const InterviewSession = require('./models/InterviewSession');
const ChatMessage = require('./models/ChatMessage');
const Course = require('./models/Course');

const seedData = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await User.deleteMany({});
    await StudentProfile.deleteMany({});
    await Resume.deleteMany({});
    await JobDescription.deleteMany({});
    await SkillGap.deleteMany({});
    await Roadmap.deleteMany({});
    await DSAProblem.deleteMany({});
    await DSAAssessment.deleteMany({});
    await InterviewSession.deleteMany({});
    await ChatMessage.deleteMany({});
    await Course.deleteMany({});

    console.log('Cleared existing database documents.');

    // 1. Create Demo User
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await User.create({
      name: 'Alex Sharma',
      email: 'alex@example.com',
      password: hashedPassword,
      role: 'student'
    });
    console.log(`Created user: ${user.name} (${user.email})`);

    // 2. Create Student Profile
    const profile = await StudentProfile.create({
      userId: user._id,
      education: 'Bachelor of Technology in Computer Science',
      college: 'Indian Institute of Technology',
      degree: 'B.Tech CSE',
      graduationYear: '2026',
      targetRole: 'Software Development Engineer',
      experience: 'Fresher / Final Year Student',
      bio: 'Final year CS student passionate about building scalable full-stack applications and solving algorithmic challenges.',
      skills: [
        { name: 'JavaScript', proficiencyLevel: 85 },
        { name: 'React', proficiencyLevel: 80 },
        { name: 'Node.js', proficiencyLevel: 70 },
        { name: 'SQL', proficiencyLevel: 45 },
        { name: 'DSA', proficiencyLevel: 55 },
        { name: 'Docker', proficiencyLevel: 25 }
      ],
      projects: [
        {
          title: 'E-Commerce Microservices',
          description: 'Built a multi-service web app using Node.js, Express, and React.',
          techStack: ['React', 'Node.js', 'MongoDB'],
          githubLink: 'https://github.com/alex/ecommerce'
        }
      ],
      certifications: [
        { name: 'Full-Stack Web Development', issuer: 'Coursera', year: '2025' }
      ],
      preferredCareerPath: 'Software Engineering'
    });

    // 3. Create Resume Analysis
    await Resume.create({
      userId: user._id,
      fileName: 'alex_sharma_resume.pdf',
      originalName: 'Alex_Sharma_SDE_Resume.pdf',
      fileSize: 184520,
      fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      filePath: '/uploads/demo-resume.pdf',
      parsedText: 'Alex Sharma. CS Undergrad at IIT. Skilled in React, JavaScript, Node.js, SQL, DSA. Built E-Commerce Microservices app.',
      status: 'completed',
      pageCount: 1,
      wordCount: 380,
      atsScore: 76,
      categoryScores: [
        {
          category: 'Relevant skills and keyword coverage',
          weight: 25,
          score: 20,
          maxScore: 25,
          explanation: 'Detected 6 technical skills with solid alignment for Software Development Engineer.',
          evidence: ['JavaScript, React, Node.js, SQL, DSA'],
          recommendations: ['Add Docker, AWS, or System Design concepts.']
        },
        {
          category: 'Experience and project relevance',
          weight: 20,
          score: 16,
          maxScore: 20,
          explanation: 'Project section demonstrates full-stack software development capabilities.',
          evidence: ['E-Commerce Microservices platform with React and Node.js.'],
          recommendations: ['Add live demo or GitHub deployment links.']
        },
        {
          category: 'Impact, achievements, and measurable results',
          weight: 15,
          score: 10,
          maxScore: 15,
          explanation: 'Found qualitative descriptions. Quantifying metrics will increase ATS ranking.',
          evidence: ['Accomplished microservices separation and JWT auth.'],
          recommendations: ['Add percentage improvements (e.g., reduced latency by 30%).']
        },
        {
          category: 'Resume structure and section completeness',
          weight: 15,
          score: 13,
          maxScore: 15,
          explanation: 'Standard sections (Skills, Projects, Education) identified clearly.',
          evidence: ['Summary, Skills, Projects, and Education sections present.'],
          recommendations: ['Ensure consistent bullet point styling.']
        },
        {
          category: 'Readability and formatting indicators',
          weight: 10,
          score: 8,
          maxScore: 10,
          explanation: 'Clean layout and text density well within ATS single-page guidelines.',
          evidence: ['Single-column layout with 380 total words.'],
          recommendations: ['Maintain standard fonts and consistent date formats.']
        },
        {
          category: 'Education and certifications',
          weight: 10,
          score: 5,
          maxScore: 10,
          explanation: 'Bachelor of Technology degree in Computer Science clearly listed.',
          evidence: ['B.Tech CSE, Indian Institute of Technology, 2026.'],
          recommendations: ['List relevant coursework or major academic honors.']
        },
        {
          category: 'Contact details and professional links',
          weight: 5,
          score: 4,
          maxScore: 5,
          explanation: 'Email and GitHub profile detected.',
          evidence: ['Email: alex@example.com', 'GitHub: https://github.com/alex'],
          recommendations: ['Add a personalized LinkedIn profile URL.']
        }
      ],
      parsedData: {
        candidateName: 'Alex Sharma',
        email: 'alex@example.com',
        phone: '+91 98765 43210',
        links: [
          { label: 'GitHub', url: 'https://github.com/alex/ecommerce' },
          { label: 'LinkedIn', url: 'https://linkedin.com/in/alexsharma' }
        ],
        detectedSections: ['summary', 'skills', 'projects', 'education'],
        skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'DSA', 'Docker'],
        education: [{ degree: 'B.Tech CSE', institution: 'Indian Institute of Technology', year: '2026' }],
        metricCount: 2,
        wordCount: 380,
        pageCount: 1
      },
      strengths: ['React & JavaScript mastery', 'Clear project structure', 'Solid CS fundamentals'],
      weaknesses: ['Missing Docker & AWS skills in production', 'Database indexing not highlighted', 'No System Design mentions'],
      missingSkills: ['Docker', 'AWS', 'Dynamic Programming', 'CI/CD'],
      formattingSuggestions: ['Use single column ATS template', 'Add metric outcomes to project descriptions'],
      keywordSuggestions: ['TypeScript', 'REST APIs', 'Docker', 'State Management'],
      recommendedKeywords: [
        { keyword: 'RESTful APIs', category: 'Backend & Architecture', inResume: true, recommendation: 'Present in resume.' },
        { keyword: 'Docker', category: 'DevOps & Containers', inResume: false, recommendation: 'Include Docker if experienced.' },
        { keyword: 'CI/CD Pipelines', category: 'DevOps & Tooling', inResume: false, recommendation: 'Mention GitHub Actions or deployment.' },
        { keyword: 'Unit Testing', category: 'Quality & Testing', inResume: false, recommendation: 'Add testing frameworks (Jest/Mocha).' }
      ],
      bulletImprovements: [
        {
          originalText: 'Built an e-commerce platform using React and Node.js for managing online orders.',
          weakness: 'Lacks quantifiable scale and technical architecture details.',
          suggestedRewrite: 'Architected a microservices-based e-commerce platform using React and Node.js, implementing JWT authentication and reducing checkout latency by 35%.',
          reason: 'Highlights architectural approach, security protocols, and measurable impact.'
        }
      ],
      jobMatch: {
        targetRole: 'Software Development Engineer (SDE-1)',
        jobDescriptionExcerpt: 'Looking for an ambitious entry-level SDE with strong computer science fundamentals...',
        jobMatchScore: 78,
        matchingSkills: ['React', 'JavaScript', 'SQL', 'DSA'],
        missingSkills: ['Docker', 'TypeScript', 'System Design'],
        missingKeywords: ['Docker', 'TypeScript'],
        summary: 'Strong foundational alignment with core requirements (React, JS, SQL, DSA). Expanding on Docker and TypeScript will maximize competitiveness.'
      },
      analysisMethod: 'deterministic_engine',
      improvementSuggestions: ['Add live project links and GitHub URLs', 'Highlight problem solving contest rankings']
    });

    // 4. Create Job Description
    await JobDescription.create({
      userId: user._id,
      company: 'InnovateTech Solutions',
      jobTitle: 'Software Development Engineer (SDE-1)',
      description: 'Looking for an ambitious entry-level SDE with strong computer science fundamentals, DSA proficiency, React/Node experience, and relational database knowledge.',
      requiredSkills: ['React', 'JavaScript', 'SQL', 'DSA'],
      preferredSkills: ['Docker', 'TypeScript', 'System Design']
    });

    // 5. Create Skill Gap
    await SkillGap.create({
      userId: user._id,
      targetRole: 'Software Development Engineer',
      matchingSkills: ['React', 'JavaScript', 'Node.js'],
      missingSkills: ['SQL', 'Docker', 'Dynamic Programming'],
      highPriorityGaps: ['Docker', 'SQL'],
      mediumPriorityGaps: ['DSA (Dynamic Programming & Trees)'],
      strongSkills: ['React', 'JavaScript'],
      gapItems: [
        { skill: 'Docker', currentProficiency: 25, requiredProficiency: 80, priority: 'High', category: 'DevOps' },
        { skill: 'SQL', currentProficiency: 45, requiredProficiency: 80, priority: 'High', category: 'Database' },
        { skill: 'DSA (Trees & DP)', currentProficiency: 40, requiredProficiency: 85, priority: 'Medium', category: 'Algorithms' },
        { skill: 'React', currentProficiency: 80, requiredProficiency: 80, priority: 'Strong', category: 'Frontend' },
        { skill: 'JavaScript', currentProficiency: 85, requiredProficiency: 80, priority: 'Strong', category: 'Languages' }
      ]
    });

    // 6. Create Roadmap
    await Roadmap.create({
      userId: user._id,
      targetRole: 'Software Development Engineer',
      overallProgress: 35,
      weeks: [
        {
          weekNumber: 1,
          title: 'Week 1: SQL Fundamentals & Array DSA',
          description: 'Master relational queries, database schema design, and Array algorithms.',
          status: 'in_progress',
          tasks: [
            { taskId: 'w1-t1', title: 'SQL Joins & Grouping Exercises', description: 'Practice inner, left joins and aggregate functions', category: 'Core Tech', priority: 'High', estimatedTime: '4 hours', status: 'completed', completionPercentage: 100 },
            { taskId: 'w1-t2', title: 'Array & Two Pointer Problems', description: 'Solve 5 LeetCode style array problems', category: 'DSA', priority: 'High', estimatedTime: '3 hours', status: 'completed', completionPercentage: 100 },
            { taskId: 'w1-t3', title: 'ATS Resume Keyword Injection', description: 'Add SQL and Docker keywords to project section', category: 'Resume', priority: 'Medium', estimatedTime: '2 hours', status: 'in_progress', completionPercentage: 50 }
          ]
        },
        {
          weekNumber: 2,
          title: 'Week 2: Trees, Graphs & Docker Basics',
          description: 'Focus on non-linear data structures and containerization.',
          status: 'locked',
          tasks: [
            { taskId: 'w2-t1', title: 'Binary Tree Traversal & BST Problems', description: 'Solve 5 tree problems on LeetCode', category: 'DSA', priority: 'High', estimatedTime: '5 hours', status: 'pending', completionPercentage: 0 },
            { taskId: 'w2-t2', title: 'Dockerizing Express & React Apps', description: 'Create Dockerfile and docker-compose configurations', category: 'Core Tech', priority: 'High', estimatedTime: '4 hours', status: 'pending', completionPercentage: 0 }
          ]
        },
        {
          weekNumber: 3,
          title: 'Week 3: Dynamic Programming & AI Mock Interviews',
          description: 'Advanced problem solving and interview practice.',
          status: 'locked',
          tasks: [
            { taskId: 'w3-t1', title: 'Dynamic Programming Memoization Patterns', description: 'Solve 0/1 Knapsack & LCS problems', category: 'DSA', priority: 'High', estimatedTime: '6 hours', status: 'pending', completionPercentage: 0 },
            { taskId: 'w3-t2', title: 'SDE Technical AI Mock Interview', description: 'Complete full mock interview assessment', category: 'Interview', priority: 'High', estimatedTime: '1.5 hours', status: 'pending', completionPercentage: 0 }
          ]
        }
      ]
    });

    // 7. Seed DSA Problem Bank
    await DSAProblem.insertMany([
      {
        problemId: 'p1',
        title: 'Two Sum',
        description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
        difficulty: 'Easy',
        topic: 'Arrays',
        examples: [{ input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].' }],
        options: ['[0, 1] using Hash Map', '[1, 2] using Sorting', '[0, 3] using Two Pointers', 'None of the above'],
        correctOptionIndex: 0
      },
      {
        problemId: 'p2',
        title: 'Valid Palindrome',
        description: 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.',
        difficulty: 'Easy',
        topic: 'Strings',
        examples: [{ input: 's = "A man, a plan, a canal: Panama"', output: 'true', explanation: '"amanaplanacanalpanama" is a palindrome.' }],
        options: ['True (Two Pointers)', 'False', 'True (Stack only)', 'Runtime Error'],
        correctOptionIndex: 0
      },
      {
        problemId: 'p3',
        title: 'Invert Binary Tree',
        description: 'Given the root of a binary tree, invert the tree, and return its root.',
        difficulty: 'Easy',
        topic: 'Trees',
        examples: [{ input: 'root = [4,2,7,1,3,6,9]', output: '[4,7,2,9,6,3,1]', explanation: 'Left and right children of all nodes are swapped.' }],
        options: ['Recursively swap left and right pointers', 'Inorder traversal only', 'Use BFS without queue', 'Cannot be inverted'],
        correctOptionIndex: 0
      },
      {
        problemId: 'p4',
        title: 'Number of Islands',
        description: 'Given an m x n 2D binary grid grid which represents a map of 1s (land) and 0s (water), return the number of islands.',
        difficulty: 'Medium',
        topic: 'Graphs',
        examples: [{ input: 'grid with 1 island', output: '1', explanation: 'All 1s are connected horizontally/vertically.' }],
        options: ['DFS / BFS traversal visiting all connected 1s', 'Dijkstra Algorithm', 'Binary Search', 'Dynamic Programming'],
        correctOptionIndex: 0
      },
      {
        problemId: 'p5',
        title: 'Climbing Stairs',
        description: 'You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?',
        difficulty: 'Easy',
        topic: 'Dynamic Programming',
        examples: [{ input: 'n = 3', output: '3', explanation: '1+1+1, 1+2, 2+1' }],
        options: ['Fibonacci recurrence dp[i] = dp[i-1] + dp[i-2]', 'dp[i] = dp[i-1] * 2', 'Greedy choice', 'O(2^n) without memoization'],
        correctOptionIndex: 0
      }
    ]);

    // 8. Create DSA Assessment Attempt
    await DSAAssessment.create({
      userId: user._id,
      score: 54,
      totalQuestions: 5,
      correctAnswers: 3,
      difficulty: 'Mixed',
      topicBreakdown: [
        { topic: 'Arrays', total: 1, correct: 1, percentage: 85 },
        { topic: 'Strings', total: 1, correct: 1, percentage: 78 },
        { topic: 'Trees', total: 1, correct: 0, percentage: 49 },
        { topic: 'Graphs', total: 1, correct: 0, percentage: 32 },
        { topic: 'Dynamic Programming', total: 1, correct: 0, percentage: 28 }
      ],
      weakTopics: ['Trees', 'Graphs', 'Dynamic Programming']
    });

    // 9. Create Mock Interview Session
    await InterviewSession.create({
      userId: user._id,
      targetRole: 'Software Development Engineer',
      type: 'Technical',
      difficulty: 'Entry',
      status: 'completed',
      technicalScore: 72,
      communicationScore: 80,
      overallScore: 76,
      strengths: ['Clear explanation of React state lifecycle', 'Good verbal communication'],
      weaknesses: ['SQL indexing mechanism required elaboration', 'Need deeper DP problem solving practice'],
      improvementSuggestions: ['Revise B-Tree database indexing', 'Practice explaining algorithm time complexities'],
      completedAt: new Date()
    });

    // 10. Create Initial Mentor Messages
    await ChatMessage.create([
      {
        userId: user._id,
        role: 'assistant',
        content: 'Hello Alex! I am your CareerPilot AI Mentor. I have analyzed your profile, resume, and DSA assessment. You are currently at a 72/100 Career Readiness score for your target role of Software Development Engineer. What would you like to work on today?',
        contextSnapshot: {
          targetRole: 'Software Development Engineer',
          readinessScore: 72,
          topGaps: ['Dynamic Programming', 'SQL', 'Docker']
        }
      }
    ]);

    // 11. Create Demo YouTube Learning Courses
    await Course.create([
      {
        userId: user._id,
        youtubePlaylistId: 'PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d',
        playlistUrl: 'https://www.youtube.com/playlist?list=PL4cUxeGndae83jE_tC_k43iZ2d1rP56_d',
        title: 'Full Stack Engineering & System Design Mastery',
        description: 'Comprehensive curriculum covering modern frontend engineering, scalable Node.js backend services, database optimization, and cloud architecture.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80',
        channelTitle: 'CareerPilot AI Academy',
        channelId: 'UC_careerpilot_mock_channel',
        category: 'Web Development',
        status: 'in_progress',
        lastSelectedVideoId: 'kJQP7kiw5Fk',
        lastStudiedAt: new Date(Date.now() - 3600000 * 2),
        lessons: [
          {
            videoId: 'bMknfKXIFA8',
            title: '01 - React 18 Fundamentals & Core Architecture',
            description: 'Understanding components, JSX rendering, and the Virtual DOM lifecycle.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=480&q=80',
            position: 1,
            durationSeconds: 1245,
            durationFormatted: '20:45',
            isCompleted: true,
            completedAt: new Date(Date.now() - 86400000 * 2),
            lastPlaybackPosition: 1245,
            lastWatchedAt: new Date(Date.now() - 86400000 * 2)
          },
          {
            videoId: 'W6NZfCO5SIk',
            title: '02 - Modern JavaScript & TypeScript for Full-Stack Developers',
            description: 'Deep dive into closures, async/await, event loop, and strict TypeScript types.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=480&q=80',
            position: 2,
            durationSeconds: 1890,
            durationFormatted: '31:30',
            isCompleted: true,
            completedAt: new Date(Date.now() - 86400000),
            lastPlaybackPosition: 1890,
            lastWatchedAt: new Date(Date.now() - 86400000)
          },
          {
            videoId: 'kJQP7kiw5Fk',
            title: '03 - Node.js Event Loop, Streams & Express Backend Mastery',
            description: 'Building robust RESTful APIs, middleware architecture, and non-blocking I/O.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=480&q=80',
            position: 3,
            durationSeconds: 2410,
            durationFormatted: '40:10',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 740,
            lastWatchedAt: new Date(Date.now() - 3600000 * 2)
          },
          {
            videoId: 'fBNz5xF-Kx4',
            title: '04 - Relational & NoSQL Database Design (MongoDB & PostgreSQL)',
            description: 'Designing normalized schemas, compound indexes, and aggregation pipelines.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=480&q=80',
            position: 4,
            durationSeconds: 1980,
            durationFormatted: '33:00',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          },
          {
            videoId: 'M576WGiDBdQ',
            title: '05 - System Design Principles: Caching, Load Balancing & CDN',
            description: 'High-level architecture design for scalable engineering systems and interviews.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=480&q=80',
            position: 5,
            durationSeconds: 2750,
            durationFormatted: '45:50',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          },
          {
            videoId: '71a22836780',
            title: '06 - Production Deployment: Docker Containers & CI/CD Pipelines',
            description: 'Containerizing full-stack web applications and orchestrating automated deployments.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=480&q=80',
            position: 6,
            durationSeconds: 1620,
            durationFormatted: '27:00',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          }
        ]
      },
      {
        userId: user._id,
        youtubePlaylistId: 'PLot-Xpze53lf5C3HSjCnyFghlW0G1UnXo',
        playlistUrl: 'https://www.youtube.com/playlist?list=PLot-Xpze53lf5C3HSjCnyFghlW0G1UnXo',
        title: 'Data Structures & Algorithms - Ace Technical Interviews',
        description: 'Targeted algorithmic problem solving focusing on Arrays, Trees, Dynamic Programming, and Graph Traversals.',
        thumbnailUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80',
        channelTitle: 'NeetCode Algorithm Hub',
        channelId: 'UC_neetcode_mock',
        category: 'Data Structures & Algorithms',
        status: 'not_started',
        lastSelectedVideoId: 'KLlXCFG5TnA',
        lastStudiedAt: null,
        lessons: [
          {
            videoId: 'KLlXCFG5TnA',
            title: '01 - Array Hashing & Two Pointers Pattern',
            description: 'Optimal strategies for Two Sum, 3Sum, and Container With Most Water.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1516259762381-22954d7d3ad2?w=480&q=80',
            position: 1,
            durationSeconds: 1420,
            durationFormatted: '23:40',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          },
          {
            videoId: 'QG0hE0R_20U',
            title: '02 - Sliding Window & Fast/Slow Pointers Techniques',
            description: 'Mastering sub-array optimizations and linked list cycle detection.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=480&q=80',
            position: 2,
            durationSeconds: 1680,
            durationFormatted: '28:00',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          },
          {
            videoId: 'onLoX6Nhvmg',
            title: '03 - Binary Tree Invert, BFS & DFS Traversals',
            description: 'Recursive tree algorithms and level-order traversal problem patterns.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=480&q=80',
            position: 3,
            durationSeconds: 1840,
            durationFormatted: '30:40',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          },
          {
            videoId: 'H9bfqozjoqs',
            title: '04 - Dynamic Programming: 1D & 2D Memoization Patterns',
            description: 'Solving Climbing Stairs, Coin Change, and Longest Common Subsequence.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=480&q=80',
            position: 4,
            durationSeconds: 2200,
            durationFormatted: '36:40',
            isCompleted: false,
            completedAt: null,
            lastPlaybackPosition: 0,
            lastWatchedAt: null
          }
        ]
      }
    ]);

    console.log('Seed completed successfully!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
