/**
 * Resume Report Service
 * Generates an executive, downloadable CareerPilot AI ATS Analysis Report.
 */

const generateTextReport = (resume) => {
  const dateStr = resume.analyzedAt ? new Date(resume.analyzedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }) : new Date().toLocaleDateString();

  const candidateName = resume.parsedData?.candidateName || 'Candidate';
  const originalName = resume.originalName || 'Resume.pdf';
  const atsScore = resume.atsScore || 0;

  let report = '';
  report += '================================================================================\n';
  report += '                       CAREERPILOT AI — ATS RESUME AUDIT REPORT                 \n';
  report += '                    From Confusion to Career Readiness                         \n';
  report += '================================================================================\n\n';

  report += `Candidate:      ${candidateName}\n`;
  report += `Source File:    ${originalName}\n`;
  report += `Audit Date:     ${dateStr}\n`;
  report += `Analysis Mode:  ${resume.analysisMethod === 'ai_enhanced' ? 'Gemini AI-Enhanced Semantic Analysis' : (resume.analysisMethod === 'mock' ? 'AI Simulation Engine (Mock)' : 'Deterministic ATS Engine')}\n`;
  report += `Status:         COMPLETED\n\n`;

  report += '--------------------------------------------------------------------------------\n';
  report += `OVERALL ATS COMPATIBILITY SCORE: ${atsScore} / 100\n`;
  report += '--------------------------------------------------------------------------------\n';
  if (atsScore >= 80) {
    report += 'Rating: EXCELLENT — Strong alignment with modern engineering recruitment benchmarks.\n';
  } else if (atsScore >= 65) {
    report += 'Rating: GOOD — Competitive baseline with high-impact improvement opportunities.\n';
  } else {
    report += 'Rating: NEEDS REVISION — Requires restructuring, keyword optimization, and metric quantification.\n';
  }

  if (resume.scoringBreakdown && resume.scoringBreakdown.formula) {
    report += `Scoring Model:  ${resume.scoringBreakdown.formula}\n`;
    report += `  - Deterministic ATS Rubric Score: ${resume.scoringBreakdown.deterministicScore} / 100\n`;
    report += `  - Gemini Contextual Quality Score: ${resume.scoringBreakdown.aiQualityScore} / 100\n`;
  }
  report += '\n';

  // Optional Job Match
  if (resume.jobMatch && resume.jobMatch.jobMatchScore != null) {
    report += '--------------------------------------------------------------------------------\n';
    report += `TARGET ROLE & JOB DESCRIPTION ALIGNMENT\n`;
    report += '--------------------------------------------------------------------------------\n';
    report += `Target Role:        ${resume.jobMatch.targetRole || 'Not specified'}\n`;
    report += `Job Match Score:    ${resume.jobMatch.jobMatchScore}%\n`;
    report += `Matching Skills:    ${(resume.jobMatch.matchingSkills || []).join(', ') || 'None'}\n`;
    report += `Missing Skills:     ${(resume.jobMatch.missingSkills || []).join(', ') || 'None'}\n`;
    report += `Summary:            ${resume.jobMatch.summary || ''}\n\n`;
  }

  // 7-Category Breakdown
  if (Array.isArray(resume.categoryScores) && resume.categoryScores.length > 0) {
    report += '--------------------------------------------------------------------------------\n';
    report += 'CATEGORY SCORE BREAKDOWN\n';
    report += '--------------------------------------------------------------------------------\n\n';

    for (const cat of resume.categoryScores) {
      report += `[ ${cat.category} ]\n`;
      report += `Score:          ${cat.score} / ${cat.maxScore} (Weight: ${cat.weight}%)\n`;
      report += `Evaluation:     ${cat.explanation}\n`;
      if (cat.evidence && cat.evidence.length > 0) {
        report += `Evidence:       • ${cat.evidence.join('\n                • ')}\n`;
      }
      if (cat.recommendations && cat.recommendations.length > 0) {
        report += `Action Items:   → ${cat.recommendations.join('\n                → ')}\n`;
      }
      report += '\n';
    }
  }

  // Detailed Section & ATS Analysis
  if (resume.atsAnalysis) {
    report += '--------------------------------------------------------------------------------\n';
    report += 'ATS STRUCTURE & PARSING AUDIT\n';
    report += '--------------------------------------------------------------------------------\n';
    if (resume.atsAnalysis.formattingConcerns && resume.atsAnalysis.formattingConcerns.length > 0) {
      report += 'Formatting Flags:\n';
      for (const fc of resume.atsAnalysis.formattingConcerns) {
        report += `  [!] ${fc}\n`;
      }
    }
    if (resume.atsAnalysis.sectionCompleteness && resume.atsAnalysis.sectionCompleteness.length > 0) {
      report += `Detected Key Sections: ${resume.atsAnalysis.sectionCompleteness.join(', ')}\n`;
    }
    report += '\n';
  }

  // Strengths
  report += '--------------------------------------------------------------------------------\n';
  report += 'DETECTED STRENGTHS\n';
  report += '--------------------------------------------------------------------------------\n';
  if (Array.isArray(resume.strengths) && resume.strengths.length > 0) {
    for (const str of resume.strengths) {
      report += `  [✓] ${str}\n`;
    }
  } else {
    report += '  None detected.\n';
  }
  report += '\n';

  // Skills Analysis & Benchmark Gaps
  report += '--------------------------------------------------------------------------------\n';
  report += 'SKILLS & BENCHMARK GAPS\n';
  report += '--------------------------------------------------------------------------------\n';
  if (resume.skillsAnalysis?.technicalSkills?.length > 0) {
    report += `Technical Skills:    ${resume.skillsAnalysis.technicalSkills.join(', ')}\n`;
  }
  if (resume.skillsAnalysis?.softSkills?.length > 0) {
    report += `Soft / Core Skills:  ${resume.skillsAnalysis.softSkills.join(', ')}\n`;
  }
  if (Array.isArray(resume.missingSkills) && resume.missingSkills.length > 0) {
    report += 'Target Role Gaps:\n';
    for (const sk of resume.missingSkills) {
      report += `  [!] ${sk} (Not found in your resume)\n`;
    }
  } else {
    report += '  No critical benchmark skill gaps detected.\n';
  }
  report += '\n';

  // Experience & Projects Evaluation
  if (resume.experienceAnalysis || resume.projectsAnalysis) {
    report += '--------------------------------------------------------------------------------\n';
    report += 'EXPERIENCE & PROJECT IMPACT EVALUATION\n';
    report += '--------------------------------------------------------------------------------\n';
    if (resume.experienceAnalysis) {
      report += `Experience Quality:     ${resume.experienceAnalysis.qualityRating || 'N/A'}\n`;
      report += `Tasks vs Achievements:  ${resume.experienceAnalysis.responsibilitiesVsAchievements || 'N/A'}\n`;
      if (resume.experienceAnalysis.missingMetrics && resume.experienceAnalysis.missingMetrics.length > 0) {
        report += `Missing Metrics:        ${resume.experienceAnalysis.missingMetrics.join('; ')}\n`;
      }
    }
    if (resume.projectsAnalysis) {
      report += `Project Relevance:      ${resume.projectsAnalysis.relevanceRating || 'N/A'}\n`;
      report += `Tech Stack Visibility:  ${resume.projectsAnalysis.techStackVisibility || 'N/A'}\n`;
      report += `Contribution Evidence:  ${resume.projectsAnalysis.individualContributionEvidence || 'N/A'}\n`;
    }
    report += '\n';
  }

  // Writing Quality & Grammar Assessment
  if (resume.writingAnalysis) {
    report += '--------------------------------------------------------------------------------\n';
    report += 'WRITING QUALITY & ACTION VERB CLARITY\n';
    report += '--------------------------------------------------------------------------------\n';
    report += `Tone & Clarity:       ${resume.writingAnalysis.grammarClarity || 'N/A'}\n`;
    report += `Action Verb Quality:  ${resume.writingAnalysis.actionVerbQuality || 'N/A'}\n`;
    if (resume.writingAnalysis.vaguePhrases && resume.writingAnalysis.vaguePhrases.length > 0) {
      report += `Phrases to Avoid:     ${resume.writingAnalysis.vaguePhrases.join(', ')}\n`;
    }
    report += '\n';
  }

  // Prioritized Recommendations
  report += '--------------------------------------------------------------------------------\n';
  report += 'PRIORITIZED ACTIONABLE RECOMMENDATIONS\n';
  report += '--------------------------------------------------------------------------------\n';
  if (Array.isArray(resume.prioritizedRecommendations) && resume.prioritizedRecommendations.length > 0) {
    for (const rec of resume.prioritizedRecommendations) {
      report += `  [${rec.priority.toUpperCase()}] (${rec.category}) ${rec.recommendation}\n`;
    }
  } else if (Array.isArray(resume.recommendations) && resume.recommendations.length > 0) {
    for (const rec of resume.recommendations) {
      report += `  → ${rec}\n`;
    }
  } else if (Array.isArray(resume.formattingSuggestions) && resume.formattingSuggestions.length > 0) {
    for (const sug of resume.formattingSuggestions) {
      report += `  • ${sug}\n`;
    }
  }
  report += '\n';

  // Recommended Keywords
  report += '--------------------------------------------------------------------------------\n';
  report += 'RECOMMENDED ATS KEYWORDS\n';
  report += '--------------------------------------------------------------------------------\n';
  if (Array.isArray(resume.recommendedKeywords) && resume.recommendedKeywords.length > 0) {
    for (const kw of resume.recommendedKeywords) {
      report += `  ${kw.inResume ? '[PRESENT]' : '[MISSING]'} ${kw.keyword.padEnd(25)} (${kw.category})\n`;
      report += `    ${kw.recommendation}\n`;
    }
  }
  report += '\n';

  // Bullet Point Improvements (Strict Fact Preservation)
  if (Array.isArray(resume.bulletImprovements) && resume.bulletImprovements.length > 0) {
    report += '--------------------------------------------------------------------------------\n';
    report += 'FACT-PRESERVING BULLET-POINT REWRITES\n';
    report += '--------------------------------------------------------------------------------\n\n';
    for (let i = 0; i < resume.bulletImprovements.length; i++) {
      const imp = resume.bulletImprovements[i];
      report += `Example #${i + 1}:\n`;
      report += `  Original:  "${imp.originalText}"\n`;
      report += `  Weakness:  ${imp.weakness}\n`;
      report += `  Suggested: "${imp.suggestedRewrite}"\n`;
      report += `  Rationale: ${imp.reason}\n\n`;
    }
  }

  // Legal / ATS Disclaimer
  report += '================================================================================\n';
  report += 'DISCLAIMER:\n';
  report += 'This score is a heuristic estimation generated by CareerPilot AI algorithms and is\n';
  report += 'not an exact prediction of any specific employer\'s proprietary ATS decision or\n';
  report += 'a guarantee of interview shortlisting. We advise candidates to represent their\n';
  report += 'authentic skills, credentials, and achievements accurately.\n';
  report += '================================================================================\n';

  return report;
};

module.exports = {
  generateTextReport
};
