import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FiUpload, FiFileText, FiTrash2, FiEye } from 'react-icons/fi';
import './Dashboard.css';

const Dashboard = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await axios.get('/api/resume/my-resumes');
      setResumes(response.data.resumes);
    } catch (error) {
      toast.error('Error fetching resumes');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) {
      return;
    }

    try {
      await axios.delete(`/api/resume/${resumeId}`);
      toast.success('Resume deleted successfully');
      fetchResumes();
    } catch (error) {
      toast.error('Error deleting resume');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="dashboard-header">
        <h1>My Resumes</h1>
        <Link to="/upload" className="btn btn-primary">
          <FiUpload /> Upload New Resume
        </Link>
      </div>

      {resumes.length === 0 ? (
        <div className="empty-state">
          <FiFileText size={64} />
          <h2>No Resumes Yet</h2>
          <p>Upload your first resume to get started with AI-powered analysis</p>
          <Link to="/upload" className="btn btn-primary">
            Upload Resume
          </Link>
        </div>
      ) : (
        <div className="resumes-grid">
          {resumes.map((resume) => (
            <div key={resume._id} className="resume-card">
              <div className="resume-card-header">
                <FiFileText className="resume-icon" />
                <div className="resume-info">
                  <h3>{resume.fileName}</h3>
                  <p className="resume-meta">
                    {new Date(resume.createdAt).toLocaleDateString()} • {resume.fileType.toUpperCase()}
                  </p>
                </div>
              </div>

              {resume.analysis && resume.analysis.qualityScore > 0 ? (
                <div className="resume-score">
                  <div className="score-circle">
                    <span>{resume.analysis.qualityScore}</span>
                  </div>
                  <p>Quality Score</p>
                </div>
              ) : (
                <div className="resume-status">
                  <span className="status-badge">Not Analyzed</span>
                </div>
              )}

              <div className="resume-actions">
                <Link
                  to={`/analysis/${resume._id}`}
                  className="btn btn-primary btn-sm"
                >
                  <FiEye /> View Analysis
                </Link>
                <button
                  onClick={() => handleDelete(resume._id)}
                  className="btn btn-danger btn-sm"
                >
                  <FiTrash2 /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
