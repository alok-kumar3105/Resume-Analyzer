const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { protect } = require('../middleware/auth');
const {
  uploadResume,
  getMyResumes,
  getResumeById,
  deleteResume,
} = require('../controllers/resumeController');

// All routes are protected
router.use(protect);

// Routes
router.post('/upload', upload.single('resume'), uploadResume);
router.get('/my-resumes', getMyResumes);
router.get('/:id', getResumeById);
router.delete('/:id', deleteResume);

module.exports = router;
