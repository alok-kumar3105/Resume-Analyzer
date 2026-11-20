const Resume = require('../models/Resume');
const User = require('../models/User');
const mongoose = require('mongoose');
const { parseResume } = require('../services/resumeParser');
const path = require('path');
const fs = require('fs');

// @desc    Upload resume
// @route   POST /api/resume/upload
// @access  Private
const uploadResume = async (req, res) => {
  let resume;

  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    const file = req.file;
    const fileType = path.extname(file.originalname).toLowerCase().substring(1);

    // Parse resume text
    const rawText = await parseResume(file.path, fileType);

    // Create resume record
    resume = await Resume.create({
      userId: req.user._id,
      fileName: file.originalname,
      filePath: file.path,
      fileType: fileType,
      rawText: rawText,
    });

    // Add resume to user's resumes array
    const user = await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { resumes: resume._id },
    });
    if (!user) {
      throw new Error('User no longer exists');
    }

    res.status(201).json({
      message: 'Resume uploaded successfully',
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        fileType: resume.fileType,
        uploadedAt: resume.createdAt,
      },
    });
  } catch (error) {
    if (resume) {
      try {
        await Resume.findByIdAndDelete(resume._id);
      } catch (cleanupError) {
        console.error('Failed to clean up resume record after upload failure:', cleanupError);
      }
    }

    if (req.file) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') {
          console.error('Failed to clean up uploaded file after upload failure:', cleanupError);
        }
      }
    }

    console.error('Upload error:', error);
    const status = error.code === 'RESUME_PARSE_ERROR' ? 422 : 500;
    res.status(status).json({
      message: status === 422
        ? 'Unable to parse the uploaded resume. Please check that the file is a valid PDF or DOCX.'
        : 'Error uploading resume',
    });
  }
};

// @desc    Get user's resumes
// @route   GET /api/resume/my-resumes
// @access  Private
const getMyResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id })
      .select('-rawText -filePath')
      .sort({ createdAt: -1 });

    res.json({
      count: resumes.length,
      resumes,
    });
  } catch (error) {
    console.error('Get resumes error:', error);
    res.status(500).json({ message: 'Error fetching resumes' });
  }
};

// @desc    Get resume by ID
// @route   GET /api/resume/:id
// @access  Private
const getResumeById = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ message: 'Invalid resume ID' });
    }

    const resume = await Resume.findById(req.params.id).select('-rawText -filePath');

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Check if resume belongs to user or user is admin
    if (resume.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(resume);
  } catch (error) {
    console.error('Get resume error:', error);
    res.status(500).json({ message: 'Error fetching resume' });
  }
};

// @desc    Delete resume
// @route   DELETE /api/resume/:id
// @access  Private
const deleteResume = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ message: 'Invalid resume ID' });
    }

    const resume = await Resume.findById(req.params.id);

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Check if resume belongs to user or user is admin
    if (resume.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Delete file from filesystem
    try {
      await fs.promises.unlink(resume.filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }

    // Remove resume from user's resumes array
    await User.findByIdAndUpdate(resume.userId, {
      $pull: { resumes: resume._id },
    });

    // Delete resume from database
    await Resume.findByIdAndDelete(req.params.id);

    res.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Delete resume error:', error);
    res.status(500).json({ message: 'Error deleting resume' });
  }
};

module.exports = {
  uploadResume,
  getMyResumes,
  getResumeById,
  deleteResume,
};
