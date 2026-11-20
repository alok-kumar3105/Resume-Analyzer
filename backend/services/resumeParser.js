const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

const normalizeText = (text) => text
  .replace(/\r\n?/g, '\n')
  .replace(/[^\S\n]+/g, ' ')
  .replace(/ *\n */g, '\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

/**
 * Extract text from PDF file
 */
const parsePDF = async (filePath) => {
  try {
    const dataBuffer = await fs.promises.readFile(filePath);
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
    return normalizeText(text);
  } catch (error) {
    const parseError = new Error('Resume parsing failed');
    parseError.code = 'RESUME_PARSE_ERROR';
    parseError.cause = error;
    throw parseError;
  }
};

module.exports = {
  parseResume,
  parsePDF,
  parseDOCX,
  normalizeText,
};
