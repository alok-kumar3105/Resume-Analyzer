import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FiUpload, FiFile } from 'react-icons/fi';
import './ResumeUpload.css';

const ResumeUpload = () => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const fileType = selectedFile.name.split('.').pop().toLowerCase();
      if (fileType !== 'pdf' && fileType !== 'docx') {
        toast.error('Please upload a PDF or DOCX file');
        return;
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('resume', file);

    try {
      const response = await axios.post('/api/resume/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      toast.success('Resume uploaded successfully!');
      navigate(`/analysis/${response.data.resume._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error uploading resume');
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container">
      <div className="upload-container">
        <div className="card">
          <h1>Upload Resume</h1>
          <p className="upload-subtitle">
            Upload your resume in PDF or DOCX format (max 5MB)
          </p>

          <form onSubmit={handleSubmit}>
            <div className="file-upload-area">
              <input
                type="file"
                id="file-upload"
                accept=".pdf,.docx"
                onChange={handleFileChange}
                className="file-input"
              />
              <label htmlFor="file-upload" className="file-label">
                {file ? (
                  <div className="file-selected">
                    <FiFile size={48} />
                    <div>
                      <p className="file-name">{file.name}</p>
                      <p className="file-size">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="file-placeholder">
                    <FiUpload size={48} />
                    <p>Click to select or drag and drop</p>
                    <span>PDF or DOCX files only</span>
                  </div>
                )}
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={!file || uploading}
            >
              {uploading ? 'Uploading...' : 'Upload & Analyze'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ResumeUpload;
