const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

/**
 * Extract text from PDF file
 */
const parsePDF = async (filePath) => {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    throw new Error(`Error parsing PDF: ${error.message}`);
  }
};

/**
 * Extract text from DOCX file
 */
const parseDOCX = async (filePath) => {
  try {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  } catch (error) {
    throw new Error(`Error parsing DOCX: ${error.message}`);
  }
};

/**
 * Main parser function
 */
const parseResume = async (filePath, fileType) => {
  try {
    let text = '';

    if (fileType === 'pdf') {
      text = await parsePDF(filePath);
    } else if (fileType === 'docx') {
      text = await parseDOCX(filePath);
    } else {
      throw new Error('Unsupported file type');
    }

    // Clean and normalize text
    text = text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\n\s*\n/g, '\n') // Replace multiple newlines with single newline
      .trim();

    return text;
  } catch (error) {
    throw new Error(`Resume parsing failed: ${error.message}`);
  }
};

module.exports = {
  parseResume,
  parsePDF,
  parseDOCX,
};
