const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  analyzeResumeById,
  getRecommendations,
  getGapAnalysisForRole,
} = require('../controllers/analysisController');

// All routes are protected
router.use(protect);

// Routes
router.post('/analyze/:resumeId', analyzeResumeById);
router.get('/recommendations/:resumeId', getRecommendations);
router.get('/gap/:resumeId/:jobRole', getGapAnalysisForRole);

module.exports = router;
