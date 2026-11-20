import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { FiRefreshCw, FiArrowLeft, FiCheck, FiX } from 'react-icons/fi';
import './ResumeAnalysis.css';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const AnalysisSkeleton = () => (
  <div className="analysis-skeleton" aria-label="Analyzing resume">
    <div className="skeleton-card">
      <span className="skeleton-line skeleton-title"></span>
      <span className="skeleton-line"></span>
      <span className="skeleton-line short"></span>
    </div>
    <div className="skeleton-grid">
      <span className="skeleton-pill"></span>
      <span className="skeleton-pill"></span>
      <span className="skeleton-pill"></span>
      <span className="skeleton-pill"></span>
    </div>
    <div className="skeleton-card">
      <span className="skeleton-line skeleton-title"></span>
      <span className="skeleton-line"></span>
      <span className="skeleton-line"></span>
    </div>
  </div>
);

const ResumeAnalysis = () => {
  const { resumeId } = useParams();
  const [resume, setResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);

    const loadResume = async () => {
      try {
        const response = await axios.get(`/api/resume/${resumeId}`);
        if (!active) {
          return;
        }

        setResume(response.data);
        setAnalysis(response.data.analyzedAt ? response.data.analysis : null);
        setRecommendations([]);

        if (response.data.analyzedAt) {
          try {
            const recommendationResponse = await axios.get(
              `/api/analysis/recommendations/${resumeId}`
            );
            if (active) {
              setRecommendations(recommendationResponse.data.recommendations || []);
            }
          } catch (error) {
            console.error('Error fetching recommendations:', error);
          }
        }
      } catch (error) {
        if (active) {
          toast.error('Error fetching resume');
          console.error(error);
          setResume(null);
          setAnalysis(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadResume();
    return () => {
      active = false;
    };
  }, [resumeId]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setAnalysisError('');
    try {
      const response = await axios.post(`/api/analysis/analyze/${resumeId}`);
      if (!response.data?.analysis) {
        setAnalysisError('The server did not return a usable analysis. Please try again.');
        return;
      }

      setAnalysis(response.data.analysis);
      setRecommendations(response.data.recommendations || []);
      toast.success('Resume analyzed successfully!');
    } catch (error) {
      const message = error.response?.data?.message || 'Error analyzing resume';
      setAnalysisError(message);
      toast.error(message);
      console.error(error);
    } finally {
      setAnalyzing(false);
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

  if (!resume) {
    return (
      <div className="container">
        <div className="error-message">Resume not found</div>
        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const qualityScore = analysis?.qualityScore || 0;
  const skills = analysis?.skills || [];
  const sections = analysis?.sections || {};
  // Chart data for quality score
  const qualityChartData = {
    labels: ['Score', 'Remaining'],
    datasets: [
      {
        data: [qualityScore, 100 - qualityScore],
        backgroundColor: ['#667eea', '#e0e0e0'],
        borderWidth: 0,
      },
    ],
  };

  // Chart data for top skills
  const topSkills = skills.slice(0, 10);
  const skillsChartData = {
    labels: topSkills,
    datasets: [
      {
        label: 'Skills',
        data: topSkills.map(() => 1), // Simple count for visualization
        backgroundColor: 'rgba(102, 126, 234, 0.8)',
        borderColor: 'rgba(102, 126, 234, 1)',
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="container">
      <div className="analysis-header">
        <Link to="/dashboard" className="btn btn-secondary">
          <FiArrowLeft /> Back
        </Link>
        <h1>Resume Analysis</h1>
        {!analysis && (
          <button onClick={handleAnalyze} className="btn btn-primary" disabled={analyzing}>
            <FiRefreshCw /> {analyzing ? 'Analyzing...' : 'Analyze Resume'}
          </button>
        )}
      </div>

      {!analysis ? (
        <div className="card">
          {analyzing ? (
            <AnalysisSkeleton />
          ) : (
            <div className="not-analyzed">
              <h2>Resume Not Analyzed</h2>
              <p>Analyze your resume to extract skills, sections, and matching job roles.</p>
              {analysisError && <div className="analysis-error">{analysisError}</div>}
              <button onClick={handleAnalyze} className="btn btn-primary" disabled={analyzing}>
                <FiRefreshCw /> Start Analysis
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {analysisError && <div className="analysis-error">{analysisError}</div>}
          {/* Quality Score Section */}
          <div className="card">
            <h2>Resume Quality Score</h2>
            <div className="score-section">
              <div className="score-chart">
                <Doughnut data={qualityChartData} />
                <div className="score-overlay">
                  <span className="score-value">{qualityScore}</span>
                  <span className="score-label">/ 100</span>
                </div>
              </div>
              <div className="score-details">
                <h3>Section Analysis</h3>
                <div className="section-checks">
                  <div className="section-item">
                    {sections.hasContactInfo ? (
                      <FiCheck className="check-icon" />
                    ) : (
                      <FiX className="x-icon" />
                    )}
                    <span>Contact Information</span>
                  </div>
                  <div className="section-item">
                    {sections.hasSummary ? (
                      <FiCheck className="check-icon" />
                    ) : (
                      <FiX className="x-icon" />
                    )}
                    <span>Summary/Objective</span>
                  </div>
                  <div className="section-item">
                    {sections.hasExperience ? (
                      <FiCheck className="check-icon" />
                    ) : (
                      <FiX className="x-icon" />
                    )}
                    <span>Work Experience</span>
                  </div>
                  <div className="section-item">
                    {sections.hasEducation ? (
                      <FiCheck className="check-icon" />
                    ) : (
                      <FiX className="x-icon" />
                    )}
                    <span>Education</span>
                  </div>
                  <div className="section-item">
                    {sections.hasSkills ? (
                      <FiCheck className="check-icon" />
                    ) : (
                      <FiX className="x-icon" />
                    )}
                    <span>Skills Section</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Skills Section */}
          <div className="card">
            <h2>Extracted Skills ({skills.length})</h2>
            <div className="skills-grid">
              {skills.map((skill, index) => (
                <span key={index} className="skill-tag">
                  {skill}
                </span>
              ))}
            </div>
            {topSkills.length > 0 && (
              <div className="chart-container">
                <Bar
                  data={skillsChartData}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: {
                        display: false,
                      },
                    },
                  }}
                />
              </div>
            )}
          </div>

          {/* Job Recommendations */}
          {recommendations.length > 0 && (
            <div className="card">
              <h2>Recommended Job Roles</h2>
              <div className="recommendations-list">
                {recommendations.map((rec, index) => (
                  <div key={index} className="recommendation-card">
                    <div className="recommendation-header">
                      <h3>{rec.jobRole}</h3>
                      <span className={`confidence-badge ${rec.confidence}`}>
                        {rec.confidence} match
                      </span>
                    </div>
                    <div className="match-score">
                      <div className="match-bar">
                        <div
                          className="match-fill"
                          style={{ width: `${rec.matchScore}%` }}
                        ></div>
                      </div>
                      <span className="match-percentage">{rec.matchScore}% Match</span>
                    </div>
                    <div className="recommendation-details">
                      <div className="matched-skills">
                        <h4>Matched Skills ({rec.matchedSkills.length})</h4>
                        <div className="skills-list">
                          {rec.matchedSkills.map((skill, i) => (
                            <span key={i} className="skill-badge matched">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      {rec.missingSkills.length > 0 && (
                        <div className="missing-skills">
                          <h4>Missing Skills ({rec.missingSkills.length})</h4>
                          <div className="skills-list">
                            {rec.missingSkills.map((skill, i) => (
                              <span key={i} className="skill-badge missing">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ResumeAnalysis;
