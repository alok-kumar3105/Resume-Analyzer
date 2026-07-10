const { JOB_ROLES } = require('./nlpAnalyzer');

/**
 * Calculate match score between resume skills and job requirements
 */
const calculateMatchScore = (resumeSkills, jobSkills) => {
  if (!resumeSkills || resumeSkills.length === 0) {
    return 0;
  }

  const resumeSkillsLower = resumeSkills.map(skill => skill.toLowerCase());
  const jobSkillsLower = jobSkills.map(skill => skill.toLowerCase());

  // Count matched skills
  let matchedCount = 0;
  const matchedSkills = [];

  jobSkillsLower.forEach(jobSkill => {
    // Check for exact match
    if (resumeSkillsLower.includes(jobSkill)) {
      matchedCount++;
      matchedSkills.push(jobSkill);
    } else {
      // Check for partial match (e.g., "javascript" matches "js")
      const partialMatch = resumeSkillsLower.find(resumeSkill => {
        return resumeSkill.includes(jobSkill) || jobSkill.includes(resumeSkill);
      });
      if (partialMatch) {
        matchedCount++;
        matchedSkills.push(jobSkill);
      }
    }
  });

  // Calculate percentage
  const matchPercentage = (matchedCount / jobSkills.length) * 100;

  return {
    matchPercentage: Math.round(matchPercentage),
    matchedCount,
    totalRequired: jobSkills.length,
    matchedSkills,
  };
};

/**
 * Find missing skills for a job role
 */
const findMissingSkills = (resumeSkills, jobSkills) => {
  const resumeSkillsLower = resumeSkills.map(skill => skill.toLowerCase());
  const missingSkills = [];

  jobSkills.forEach(jobSkill => {
    const jobSkillLower = jobSkill.toLowerCase();
    const hasSkill = resumeSkillsLower.some(resumeSkill => {
      const resumeSkillLower = resumeSkill.toLowerCase();
      return resumeSkillLower === jobSkillLower ||
        resumeSkillLower.includes(jobSkillLower) ||
        jobSkillLower.includes(resumeSkillLower);
    });

    if (!hasSkill) {
      missingSkills.push(jobSkill);
    }
  });

  return missingSkills;
};

/**
 * Determine confidence level based on match score
 */
const getConfidenceLevel = (matchPercentage) => {
  if (matchPercentage >= 80) {
    return 'high';
  } else if (matchPercentage >= 60) {
    return 'medium';
  } else if (matchPercentage >= 40) {
    return 'low';
  } else {
    return 'very low';
  }
};

/**
 * Get job recommendations based on resume analysis
 */
const getJobRecommendations = (resumeAnalysis) => {
  const recommendations = [];
  const resumeSkills = resumeAnalysis.skills || [];

  // Calculate match for each job role
  Object.entries(JOB_ROLES).forEach(([jobRole, jobData]) => {
    const matchResult = calculateMatchScore(resumeSkills, jobData.skills);
    const missingSkills = findMissingSkills(resumeSkills, jobData.skills);
    const confidence = getConfidenceLevel(matchResult.matchPercentage);

    recommendations.push({
      jobRole,
      matchScore: matchResult.matchPercentage,
      matchedSkills: matchResult.matchedSkills,
      missingSkills,
      confidence,
      totalRequired: matchResult.totalRequired,
      matchedCount: matchResult.matchedCount,
    });
  });

  // Sort by match score (descending)
  recommendations.sort((a, b) => b.matchScore - a.matchScore);

  // Return top 5 recommendations
  return recommendations.slice(0, 5);
};

/**
 * Get gap analysis for a specific job role
 */
const getGapAnalysis = (resumeAnalysis, targetJobRole) => {
  const jobData = JOB_ROLES[targetJobRole];

  if (!jobData) {
    throw new Error(`Job role "${targetJobRole}" not found`);
  }

  const resumeSkills = resumeAnalysis.skills || [];
  const matchResult = calculateMatchScore(resumeSkills, jobData.skills);
  const missingSkills = findMissingSkills(resumeSkills, jobData.skills);

  return {
    jobRole: targetJobRole,
    currentMatch: matchResult.matchPercentage,
    matchedSkills: matchResult.matchedSkills,
    missingSkills,
    recommendations: missingSkills.map(skill => ({
      skill,
      suggestion: `Consider learning or highlighting ${skill} to improve your match for this role.`,
    })),
  };
};

module.exports = {
  getJobRecommendations,
  getGapAnalysis,
  calculateMatchScore,
  findMissingSkills,
  getConfidenceLevel,
};
