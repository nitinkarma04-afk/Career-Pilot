/**
 * Personalized Roadmap Generation & Adaptation Service
 */

const generateDefaultRoadmap = (targetRole = 'Software Development Engineer', highPriorityGaps = ['SQL', 'Docker']) => {
  return {
    targetRole,
    overallProgress: 25,
    weeks: [
      {
        weekNumber: 1,
        title: "Week 1: Core Fundamentals & Resume Polish",
        description: "Focus on relational databases, SQL queries, array problems, and ATS resume refinement.",
        status: "in_progress",
        tasks: [
          { taskId: "w1-t1", title: "SQL Fundamentals & Relational Queries", description: "Learn SELECT, JOINs, GROUP BY, and indexing basics.", category: "Core Tech", priority: "High", estimatedTime: "4 hours", status: "completed", completionPercentage: 100 },
          { taskId: "w1-t2", title: "Array & String DSA Practice", description: "Solve 5 LeetCode style problems on Two Pointers and Sliding Window.", category: "DSA", priority: "High", estimatedTime: "3 hours", status: "completed", completionPercentage: 100 },
          { taskId: "w1-t3", title: "Resume ATS Optimization", description: "Incorporate missing keywords (TypeScript, Docker, REST APIs) into project bullets.", category: "Resume", priority: "Medium", estimatedTime: "2 hours", status: "in_progress", completionPercentage: 50 }
        ]
      },
      {
        weekNumber: 2,
        title: "Week 2: Advanced Data Structures & Containerization",
        description: "Master Binary Trees, Recursion, Docker container creation, and Technical Interview prep.",
        status: "locked",
        tasks: [
          { taskId: "w2-t1", title: "Tree Traversals & BST Operations", description: "Practice Inorder, Preorder, Postorder and BST searching.", category: "DSA", priority: "High", estimatedTime: "5 hours", status: "pending", completionPercentage: 0 },
          { taskId: "w2-t2", title: "Docker Basics & Containerization", description: "Create Dockerfiles and run multi-container setups using docker-compose.", category: "Core Tech", priority: "High", estimatedTime: "4 hours", status: "pending", completionPercentage: 0 },
          { taskId: "w2-t3", title: "Technical Mock Interview - React & JS", description: "Complete AI mock interview on Virtual DOM and Event Loop concepts.", category: "Interview", priority: "Medium", estimatedTime: "1 hour", status: "pending", completionPercentage: 0 }
        ]
      },
      {
        weekNumber: 3,
        title: "Week 3: Dynamic Programming & System Architecture",
        description: "Tackle Memoization/Tabulation DP patterns and high-level system design concepts.",
        status: "locked",
        tasks: [
          { taskId: "w3-t1", title: "Dynamic Programming Patterns", description: "Solve 1D/2D DP problems (0/1 Knapsack, Longest Common Subsequence).", category: "DSA", priority: "High", estimatedTime: "6 hours", status: "pending", completionPercentage: 0 },
          { taskId: "w3-t2", title: "System Design & REST API Best Practices", description: "Study API rate limiting, caching strategies (Redis), and database sharding.", category: "System Design", priority: "Medium", estimatedTime: "4 hours", status: "pending", completionPercentage: 0 },
          { taskId: "w3-t3", title: "Full SDE Technical & Behavioral Interview", description: "Complete comprehensive mock interview assessment.", category: "Interview", priority: "High", estimatedTime: "1.5 hours", status: "pending", completionPercentage: 0 }
        ]
      }
    ]
  };
};

module.exports = {
  generateDefaultRoadmap
};
