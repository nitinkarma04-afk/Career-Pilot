/**
 * Career Readiness Score Service
 * Formula:
 *  - Resume score (20%)
 *  - Skill match score (30%)
 *  - DSA performance score (20%)
 *  - Mock Interview score (20%)
 *  - Roadmap completion score (10%)
 */

const calculateReadinessScore = ({ resumeScore = 0, skillScore = 0, dsaScore = 0, interviewScore = 0, roadmapScore = 0 }) => {
  const resumeWeight = 0.20;
  const skillWeight = 0.30;
  const dsaWeight = 0.20;
  const interviewWeight = 0.20;
  const roadmapWeight = 0.10;

  const totalScore = Math.round(
    (resumeScore * resumeWeight) +
    (skillScore * skillWeight) +
    (dsaScore * dsaWeight) +
    (interviewScore * interviewWeight) +
    (roadmapScore * roadmapWeight)
  );

  return {
    totalScore: Math.min(100, Math.max(0, totalScore)),
    breakdown: {
      resume: { score: resumeScore, weight: '20%', contribution: Math.round(resumeScore * resumeWeight) },
      skills: { score: skillScore, weight: '30%', contribution: Math.round(skillScore * skillWeight) },
      dsa: { score: dsaScore, weight: '20%', contribution: Math.round(dsaScore * dsaWeight) },
      interview: { score: interviewScore, weight: '20%', contribution: Math.round(interviewScore * interviewWeight) },
      roadmap: { score: roadmapScore, weight: '10%', contribution: Math.round(roadmapScore * roadmapWeight) }
    }
  };
};

module.exports = {
  calculateReadinessScore
};
