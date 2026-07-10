const Resume = require('../models/Resume');
const { analyzeResume } = require('../services/nlpAnalyzer');
const { getJobRecommendations, getGapAnalysis } = require('../services/jobMatcher');

// @desc    Analyze resume
// @route   POST /api/analysis/analyze/:resumeId
// @access  Private
const analyzeResumeById = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.resumeId);

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Check if resume belongs to user or user is admin
    if (resume.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!resume.rawText || resume.rawText.trim().length === 0) {
      return res.status(400).json({ message: 'Resume text is empty. Please re-upload the resume.' });
    }

    // Perform NLP analysis
    const analysis = analyzeResume(resume.rawText);

    // Get job recommendations
    const recommendations = getJobRecommendations(analysis);

    // Update resume with analysis results
    resume.analysis = analysis;
    resume.recommendations = recommendations;
    resume.analyzedAt = new Date();
    await resume.save();

    res.json({
      message: 'Resume analyzed successfully',
      analysis: {
        skills: analysis.skills,
        work_experience: analysis.work_experience,
        education: analysis.education,
        keywords: analysis.keywords,
        qualityScore: analysis.qualityScore,
        sections: analysis.sections,
      },
      recommendations: recommendations.map(rec => ({
        jobRole: rec.jobRole,
        matchScore: rec.matchScore,
        confidence: rec.confidence,
        matchedSkills: rec.matchedSkills,
        missingSkills: rec.missingSkills,
      })),
    });
  } catch (error) {
    console.error('Analysis error:', error);

    if (error.code === 'STRUCTURED_EXTRACTION_PARSE_ERROR') {
      return res.status(422).json({
        message: 'The AI returned an unreadable resume analysis. Please try again.',
        error: error.message,
      });
    }

    res.status(500).json({ message: 'Error analyzing resume', error: error.message });
  }
};

// @desc    Get job recommendations for resume
// @route   GET /api/analysis/recommendations/:resumeId
// @access  Private
const getRecommendations = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.resumeId);

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Check if resume belongs to user or user is admin
    if (resume.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!resume.analysis || !resume.analysis.skills) {
      return res.status(400).json({ message: 'Resume not analyzed yet. Please analyze the resume first.' });
    }

    // Get recommendations (use stored or calculate new)
    let recommendations = resume.recommendations;

    if (!recommendations || recommendations.length === 0) {
      recommendations = getJobRecommendations(resume.analysis);
      resume.recommendations = recommendations;
      await resume.save();
    }

    res.json({
      recommendations: recommendations.map(rec => ({
        jobRole: rec.jobRole,
        matchScore: rec.matchScore,
        confidence: rec.confidence,
        matchedSkills: rec.matchedSkills,
        missingSkills: rec.missingSkills,
        matchedCount: rec.matchedCount,
        totalRequired: rec.totalRequired,
      })),
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ message: 'Error fetching recommendations', error: error.message });
  }
};

// @desc    Get gap analysis for specific job role
// @route   GET /api/analysis/gap/:resumeId/:jobRole
// @access  Private
const getGapAnalysisForRole = async (req, res) => {
  try {
    const { resumeId, jobRole } = req.params;

    const resume = await Resume.findById(resumeId);

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Check if resume belongs to user or user is admin
    if (resume.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!resume.analysis || !resume.analysis.skills) {
      return res.status(400).json({ message: 'Resume not analyzed yet. Please analyze the resume first.' });
    }

    const gapAnalysis = getGapAnalysis(resume.analysis, decodeURIComponent(jobRole));

    res.json(gapAnalysis);
  } catch (error) {
    console.error('Gap analysis error:', error);
    res.status(500).json({ message: 'Error performing gap analysis', error: error.message });
  }
};

module.exports = {
  analyzeResumeById,
  getRecommendations,
  getGapAnalysisForRole,
};
