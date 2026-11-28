/**
 * Skill Gap Analysis Engine Service
 */

const analyzeSkillGap = (studentSkills = [], targetJobRequirements = {}) => {
  const targetRequired = targetJobRequirements.requiredSkills || ['React', 'JavaScript', 'SQL', 'DSA'];
  const targetPreferred = targetJobRequirements.preferredSkills || ['Docker', 'AWS', 'System Design'];

  const studentSkillMap = new Map();
  studentSkills.forEach(s => {
    studentSkillMap.set(s.name.toLowerCase(), s.proficiencyLevel);
  });

  const matchingSkills = [];
  const missingSkills = [];
  const gapItems = [];
  const highPriorityGaps = [];
  const mediumPriorityGaps = [];
  const strongSkills = [];

  // Evaluate Required Skills
  targetRequired.forEach(reqSkill => {
    const norm = reqSkill.toLowerCase();
    const currentProf = studentSkillMap.get(norm) || 0;
    const requiredProf = 80;

    if (currentProf >= 70) {
      matchingSkills.push(reqSkill);
      strongSkills.push(reqSkill);
      gapItems.push({ skill: reqSkill, currentProficiency: currentProf, requiredProficiency: requiredProf, priority: 'Strong', category: 'Required' });
    } else if (currentProf >= 40) {
      matchingSkills.push(reqSkill);
      mediumPriorityGaps.push(reqSkill);
      gapItems.push({ skill: reqSkill, currentProficiency: currentProf, requiredProficiency: requiredProf, priority: 'Medium', category: 'Required' });
    } else {
      missingSkills.push(reqSkill);
      highPriorityGaps.push(reqSkill);
      gapItems.push({ skill: reqSkill, currentProficiency: currentProf, requiredProficiency: requiredProf, priority: 'High', category: 'Required' });
    }
  });

  // Evaluate Preferred Skills
  targetPreferred.forEach(prefSkill => {
    const norm = prefSkill.toLowerCase();
    const currentProf = studentSkillMap.get(norm) || 0;
    const requiredProf = 60;

    if (currentProf >= 60) {
      if (!matchingSkills.includes(prefSkill)) matchingSkills.push(prefSkill);
      strongSkills.push(prefSkill);
      gapItems.push({ skill: prefSkill, currentProficiency: currentProf, requiredProficiency: requiredProf, priority: 'Strong', category: 'Preferred' });
    } else if (currentProf > 0) {
      mediumPriorityGaps.push(prefSkill);
      gapItems.push({ skill: prefSkill, currentProficiency: currentProf, requiredProficiency: requiredProf, priority: 'Medium', category: 'Preferred' });
    } else {
      missingSkills.push(prefSkill);
      highPriorityGaps.push(prefSkill);
      gapItems.push({ skill: prefSkill, currentProficiency: currentProf, requiredProficiency: requiredProf, priority: 'High', category: 'Preferred' });
    }
  });

  // Overall skill match percentage score
  const totalTargetSkills = targetRequired.length + targetPreferred.length;
  const matchedScore = Math.round((matchingSkills.length / Math.max(1, totalTargetSkills)) * 100);

  return {
    skillScore: matchedScore,
    matchingSkills,
    missingSkills,
    gapItems,
    highPriorityGaps,
    mediumPriorityGaps,
    strongSkills
  };
};

module.exports = {
  analyzeSkillGap
};
