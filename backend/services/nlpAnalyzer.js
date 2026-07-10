const natural = require('natural');
const nlp = require('compromise');

// Common skill keywords database
const SKILL_KEYWORDS = {
  programming: [
    'javascript', 'python', 'java', 'c++', 'c#', 'ruby', 'php', 'go', 'rust', 'swift', 'kotlin',
    'typescript', 'html', 'css', 'sql', 'r', 'matlab', 'scala', 'perl', 'shell', 'bash'
  ],
  frameworks: [
    'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring', 'laravel',
    'rails', 'asp.net', 'next.js', 'nuxt.js', 'svelte', 'ember', 'backbone'
  ],
  databases: [
    'mongodb', 'mysql', 'postgresql', 'oracle', 'sqlite', 'redis', 'cassandra', 'elasticsearch',
    'dynamodb', 'firebase', 'neo4j', 'couchdb'
  ],
  cloud: [
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'ci/cd', 'terraform', 'ansible',
    'cloudformation', 'serverless', 'lambda', 'ec2', 's3', 'rds'
  ],
  tools: [
    'git', 'github', 'gitlab', 'jira', 'confluence', 'slack', 'agile', 'scrum', 'kanban',
    'postman', 'swagger', 'graphql', 'rest api', 'microservices'
  ],
  data: [
    'machine learning', 'deep learning', 'ai', 'data science', 'data analysis', 'pandas', 'numpy',
    'tensorflow', 'pytorch', 'scikit-learn', 'keras', 'nlp', 'computer vision', 'big data',
    'hadoop', 'spark', 'kafka', 'tableau', 'power bi'
  ],
  soft: [
    'leadership', 'communication', 'teamwork', 'problem solving', 'project management',
    'agile methodology', 'scrum master', 'product management'
  ]
};

// Job role requirements database
const JOB_ROLES = {
  'Software Developer': {
    skills: ['javascript', 'python', 'java', 'react', 'node.js', 'git', 'sql', 'rest api'],
    weight: 1.0
  },
  'Full Stack Developer': {
    skills: ['javascript', 'react', 'node.js', 'express', 'mongodb', 'sql', 'html', 'css', 'git'],
    weight: 1.0
  },
  'Frontend Developer': {
    skills: ['javascript', 'react', 'html', 'css', 'vue', 'angular', 'typescript', 'git'],
    weight: 1.0
  },
  'Backend Developer': {
    skills: ['node.js', 'python', 'java', 'sql', 'mongodb', 'rest api', 'microservices', 'git'],
    weight: 1.0
  },
  'Data Scientist': {
    skills: ['python', 'machine learning', 'data science', 'pandas', 'numpy', 'sql', 'statistics'],
    weight: 1.0
  },
  'ML Engineer': {
    skills: ['python', 'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'nlp', 'ai'],
    weight: 1.0
  },
  'DevOps Engineer': {
    skills: ['aws', 'docker', 'kubernetes', 'ci/cd', 'jenkins', 'terraform', 'linux', 'git'],
    weight: 1.0
  },
  'Data Analyst': {
    skills: ['python', 'sql', 'excel', 'data analysis', 'statistics', 'tableau', 'pandas'],
    weight: 1.0
  }
};

const STRUCTURED_EXTRACTION_PROMPT = `You are a resume information extraction engine.
Return ONLY valid JSON. Do not include markdown fences, explanations, comments, or extra text.
The JSON object must match this exact schema:
{
  "work_experience": [
    {
      "company": "string",
      "role": "string",
      "duration": "string",
      "description": ["string"]
    }
  ],
  "education": [
    {
      "institution": "string",
      "degree": "string",
      "duration": "string",
      "score": "string"
    }
  ]
}
Use empty strings for unknown scalar values and empty arrays when a section is absent.`;

const createStructuredExtractionPrompt = (resumeText) => (
  `${STRUCTURED_EXTRACTION_PROMPT}\n\nResume text:\n${resumeText}`
);

const stripJsonMarkdown = (response) => {
  if (typeof response !== 'string') {
    return JSON.stringify(response || {});
  }

  let cleaned = response.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
};

const toCleanString = (value) => {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value).replace(/\s+/g, ' ').trim();
};

const splitDescription = (value) => {
  const values = Array.isArray(value) ? value : [value];

  return values
    .flatMap(item => toCleanString(item).split(/\s*(?:\n|[-*]\s+|\.\s+(?=[A-Z]))\s*/))
    .map(item => item.replace(/^[-*\s]+/, '').trim())
    .filter(Boolean);
};

const normalizeStructuredExtraction = (data = {}) => ({
  work_experience: (data.work_experience || data.experience || [])
    .filter(Boolean)
    .map(item => ({
      company: toCleanString(item.company),
      role: toCleanString(item.role || item.position || item.title),
      duration: toCleanString(item.duration || item.year || item.period),
      description: splitDescription(item.description || item.responsibilities || item.summary),
    }))
    .filter(item => item.company || item.role || item.duration || item.description.length > 0),
  education: (data.education || [])
    .filter(Boolean)
    .map(item => ({
      institution: toCleanString(item.institution || item.school || item.university || item.college),
      degree: toCleanString(item.degree || item.qualification || item.field),
      duration: toCleanString(item.duration || item.year || item.period),
      score: toCleanString(item.score || item.gpa || item.cgpa || item.percentage),
    }))
    .filter(item => item.institution || item.degree || item.duration || item.score),
});

const parseStructuredExtractionResponse = (llmResponse) => {
  try {
    const parsed = JSON.parse(stripJsonMarkdown(llmResponse));
    return normalizeStructuredExtraction(parsed);
  } catch (error) {
    const parseError = new Error(`Structured extraction JSON parse failed: ${error.message}`);
    parseError.code = 'STRUCTURED_EXTRACTION_PARSE_ERROR';
    throw parseError;
  }
};

/**
 * Extract skills from resume text
 */
const extractSkills = (text) => {
  const skills = new Set();
  const lowerText = text.toLowerCase();

  // Extract all skill categories
  Object.values(SKILL_KEYWORDS).forEach(category => {
    category.forEach(skill => {
      const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (regex.test(lowerText)) {
        skills.add(skill);
      }
    });
  });

  return Array.from(skills);
};

/**
 * Extract experience information
 */
const extractExperience = (text) => {
  const experience = [];
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);

  // Look for common experience patterns
  const experiencePatterns = [
    /(?:work|employment|experience|position|role)/i,
    /(?:software engineer|developer|engineer|analyst|manager|lead|senior|junior)/i,
    /(?:company|corporation|inc|llc|ltd|technologies|solutions)/i
  ];

  let currentExp = null;
  let inExperienceSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isSectionHeading = /^(?:education|skills|projects|certifications|summary)$/i.test(line);

    if (inExperienceSection && isSectionHeading) {
      break;
    }

    // Check if we're entering experience section
    if (experiencePatterns.some(pattern => pattern.test(line)) && !inExperienceSection) {
      inExperienceSection = true;
      currentExp = {
        company: '',
        role: '',
        duration: '',
        description: []
      };
    }

    // Extract company name (usually contains company keywords)
    if (inExperienceSection && /(?:inc|llc|ltd|corp|technologies|solutions|company)/i.test(line)) {
      currentExp.company = line;
    }

    // Extract position (usually contains job title keywords)
    if (inExperienceSection && /(?:engineer|developer|analyst|manager|lead|senior|junior|architect)/i.test(line)) {
      if (!currentExp.role) {
        currentExp.role = line;
      }
    }

    // Extract duration (usually contains dates or "years")
    if (inExperienceSection && /(\d{4}|\d+\s*(?:years?|months?)|present|current)/i.test(line)) {
      currentExp.duration = line;
    }

    // Collect description (next few lines after position)
    if (inExperienceSection && currentExp.role && currentExp.description.length === 0) {
      const descLines = [];
      for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
        const isCompanyLine = /(?:inc|llc|ltd|corp|technologies|solutions|company)/i.test(lines[j]);
        const isDateLine = /(\d{4}|\d+\s*(?:years?|months?)|present|current)/i.test(lines[j]);
        const isRoleLine = /(?:engineer|developer|analyst|manager|lead|senior|junior|architect)/i.test(lines[j]);
        const isDescriptionBoundary = /^(?:education|skills|projects|certifications|summary)$/i.test(lines[j]);

        if (isDescriptionBoundary) {
          break;
        }

        if (lines[j] && !isCompanyLine && !isDateLine && !isRoleLine) {
          descLines.push(lines[j]);
        }
      }
      currentExp.description = splitDescription(descLines);
    }
  }

  // If we have a current experience, add it
  if (currentExp && (currentExp.company || currentExp.role)) {
    experience.push(currentExp);
  }

  // Fallback: simple extraction if structured parsing fails
  if (experience.length === 0) {
    const expMatches = text.match(/(?:worked|employed|experience).*?(?:\d{4}|\d+\s*years?)/gi);
    if (expMatches && expMatches.length > 0) {
      expMatches.slice(0, 3).forEach(match => {
        experience.push({
          company: 'Extracted from resume',
          role: match.substring(0, 50),
          duration: match.match(/(\d{4}|\d+\s*years?)/i)?.[0] || '',
          description: splitDescription(match)
        });
      });
    }
  }

  return experience.slice(0, 5); // Limit to 5 experiences
};

/**
 * Extract education information
 */
const extractEducation = (text) => {
  const education = [];
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);

  const educationKeywords = [
    /university|college|institute|school|academy/i,
    /bachelor|master|phd|doctorate|degree|diploma|certificate/i,
    /computer science|engineering|business|management|science|arts/i
  ];

  let currentEdu = null;
  let inEducationSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (educationKeywords.some(pattern => pattern.test(line))) {
      inEducationSection = true;
      currentEdu = {
        institution: '',
        degree: '',
        duration: '',
        score: ''
      };

      // Extract institution
      if (/(?:university|college|institute|school)/i.test(line)) {
        currentEdu.institution = line;
      }

      // Extract degree
      if (/(?:bachelor|master|phd|doctorate|degree|diploma)/i.test(line)) {
        currentEdu.degree = line.match(/(?:bachelor|master|phd|doctorate|degree|diploma|b\.?tech|m\.?tech|b\.?sc|m\.?sc|mba)[^,|]*/i)?.[0] || '';
      }

      // Extract field
      if (/(?:computer science|engineering|business|management|science|arts)/i.test(line)) {
        const fieldMatch = line.match(/(?:computer science|engineering|business|management|science|arts)/i);
        if (fieldMatch && !currentEdu.degree) {
          currentEdu.degree = fieldMatch[0];
        }
      }

      // Extract year
      const durationMatch = line.match(/(?:\d{4}\s*[-–]\s*(?:\d{4}|present|current)|\d{4})/i);
      if (durationMatch) {
        currentEdu.duration = durationMatch[0];
      }

      const scoreMatch = line.match(/(?:cgpa|gpa|score|percentage|percent)[:\s-]*[0-9.]+%?/i);
      if (scoreMatch) {
        currentEdu.score = scoreMatch[0];
      }

      if (currentEdu.institution || currentEdu.degree) {
        education.push({ ...currentEdu });
        currentEdu = null;
        inEducationSection = false;
      }
    }
  }

  // Fallback extraction
  if (education.length === 0) {
    const eduMatches = text.match(/(?:bachelor|master|phd).*?(?:university|college).*?\d{4}/gi);
    if (eduMatches) {
      eduMatches.slice(0, 3).forEach(match => {
        education.push({
          institution: match.match(/(?:university|college|institute)/i)?.[0] || 'Extracted',
          degree: match.match(/(?:bachelor|master|phd)/i)?.[0] || '',
          duration: match.match(/\d{4}/)?.[0] || '',
          score: match.match(/(?:cgpa|gpa|score|percentage|percent)[:\s-]*[0-9.]+%?/i)?.[0] || ''
        });
      });
    }
  }

  return education.slice(0, 3); // Limit to 3 education entries
};

/**
 * Extract keywords from text
 */
const extractKeywords = (text) => {
  const keywords = new Set();
  const lowerText = text.toLowerCase();

  // Use natural language processing to extract important terms
  const tokenizer = new natural.WordTokenizer();
  const tokens = tokenizer.tokenize(lowerText);

  // Filter out common stop words
  const stopWords = natural.stopwords;
  const importantWords = tokens.filter(
    token => token.length > 4 && !stopWords.includes(token)
  );

  // Get most frequent words
  const wordFreq = {};
  importantWords.forEach(word => {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  });

  // Get top keywords
  const sortedWords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(entry => entry[0]);

  sortedWords.forEach(word => keywords.add(word));

  // Also add extracted skills as keywords
  const skills = extractSkills(text);
  skills.forEach(skill => keywords.add(skill));

  return Array.from(keywords).slice(0, 30);
};

/**
 * Calculate resume quality score
 */
const calculateQualityScore = (text, analysis) => {
  let score = 0;
  const maxScore = 100;

  // Check for essential sections (40 points)
  if (analysis.sections.hasContactInfo) score += 10;
  if (analysis.sections.hasSummary) score += 10;
  if (analysis.sections.hasExperience) score += 10;
  if (analysis.sections.hasEducation) score += 10;

  // Skills section (20 points)
  if (analysis.skills.length > 0) {
    score += Math.min(20, analysis.skills.length * 2);
  }

  // Experience quality (20 points)
  if (analysis.work_experience.length > 0) {
    score += Math.min(20, analysis.work_experience.length * 5);
  }

  // Education quality (10 points)
  if (analysis.education.length > 0) {
    score += Math.min(10, analysis.education.length * 5);
  }

  // Keywords and content richness (10 points)
  if (analysis.keywords.length > 10) {
    score += 10;
  } else if (analysis.keywords.length > 5) {
    score += 5;
  }

  // Text length check (minimum content)
  if (text.length < 200) {
    score -= 10; // Penalty for very short resumes
  }

  return Math.max(0, Math.min(maxScore, score));
};

/**
 * Check resume sections
 */
const checkSections = (text) => {
  const lowerText = text.toLowerCase();

  return {
    hasContactInfo: /(?:email|phone|contact|address|@|\(\d{3}\))/i.test(text),
    hasSummary: /(?:summary|objective|profile|about)/i.test(lowerText),
    hasExperience: /(?:experience|employment|work history|work experience)/i.test(lowerText),
    hasEducation: /(?:education|qualification|degree|university|college)/i.test(lowerText),
    hasSkills: /(?:skills|technical skills|competencies|proficiencies)/i.test(lowerText),
  };
};

/**
 * Main analysis function
 */
const analyzeResume = (text) => {
  try {
    const skills = extractSkills(text);
    const structuredExtraction = parseStructuredExtractionResponse(JSON.stringify({
      work_experience: extractExperience(text),
      education: extractEducation(text),
    }));
    const keywords = extractKeywords(text);
    const sections = checkSections(text);

    const analysis = {
      skills,
      work_experience: structuredExtraction.work_experience,
      education: structuredExtraction.education,
      keywords,
      sections,
      qualityScore: 0, // Will be calculated below
    };

    // Calculate quality score
    analysis.qualityScore = calculateQualityScore(text, analysis);

    return analysis;
  } catch (error) {
    throw new Error(`NLP analysis failed: ${error.message}`);
  }
};

module.exports = {
  analyzeResume,
  extractSkills,
  extractExperience,
  extractEducation,
  extractKeywords,
  createStructuredExtractionPrompt,
  parseStructuredExtractionResponse,
  stripJsonMarkdown,
  normalizeStructuredExtraction,
  calculateQualityScore,
  JOB_ROLES,
  SKILL_KEYWORDS,
};
