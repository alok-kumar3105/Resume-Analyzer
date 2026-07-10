const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'docx'],
      required: true,
    },
    rawText: {
      type: String,
      default: '',
    },
    analysis: {
      skills: [String],
      work_experience: [
        {
          company: String,
          role: String,
          duration: String,
          description: [String],
        },
      ],
      education: [
        {
          institution: String,
          degree: String,
          duration: String,
          score: String,
        },
      ],
      keywords: [String],
      qualityScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0,
      },
      sections: {
        hasContactInfo: Boolean,
        hasSummary: Boolean,
        hasExperience: Boolean,
        hasEducation: Boolean,
        hasSkills: Boolean,
      },
    },
    recommendations: [
      {
        jobRole: String,
        matchScore: Number,
        matchedSkills: [String],
        missingSkills: [String],
        confidence: String, // high, medium, low
      },
    ],
    analyzedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
resumeSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
