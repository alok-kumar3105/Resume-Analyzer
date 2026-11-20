const assert = require('node:assert/strict');
const test = require('node:test');
const {
  analyzeResume,
  extractExperience,
  extractSkills,
} = require('./nlpAnalyzer');
const { getJobRecommendations, calculateMatchScore } = require('./jobMatcher');
const { normalizeText } = require('./resumeParser');

test('extracts known skills without depending on letter case', () => {
  const skills = extractSkills('Built a React application with JavaScript and MongoDB.');

  assert.ok(skills.includes('react'));
  assert.ok(skills.includes('javascript'));
  assert.ok(skills.includes('mongodb'));
});

test('preserves resume line structure for experience extraction', () => {
  const experience = extractExperience([
    'Work Experience',
    'Senior Software Engineer',
    'Acme Technologies',
    '2020 - Present',
    'Built React applications for customers.',
    'Education',
  ].join('\n'));

  assert.equal(experience.length, 1);
  assert.equal(experience[0].role, 'Senior Software Engineer');
  assert.equal(experience[0].company, 'Acme Technologies');
  assert.ok(experience[0].description.includes('Built React applications for customers.'));
});

test('normalizes text without flattening paragraph boundaries', () => {
  assert.equal(normalizeText('First\r\n  Second\n\n\nThird  '), 'First\nSecond\n\nThird');
});

test('does not count substring-only skill matches', () => {
  const result = calculateMatchScore(['node.js'], ['js', 'node.js']);

  assert.deepEqual(result.matchedSkills, ['node.js']);
  assert.equal(result.matchPercentage, 50);
});

test('returns a zero-valued score when no resume skills are found', () => {
  const result = calculateMatchScore([], ['react']);

  assert.equal(result.matchPercentage, 0);
  assert.equal(result.matchedCount, 0);
  assert.deepEqual(result.matchedSkills, []);
});

test('recognizes programming skills containing punctuation', () => {
  const skills = extractSkills('Experience with C++ and C#.');

  assert.ok(skills.includes('c++'));
  assert.ok(skills.includes('c#'));
});

test('returns a bounded quality score and sorted job recommendations', () => {
  const analysis = analyzeResume([
    'Email: candidate@example.com',
    'Summary',
    'Experienced JavaScript developer.',
    'Work Experience',
    'Full Stack Developer',
    'Acme Technologies',
    '2020 - Present',
    'Built React applications.',
    'Education',
    'Bachelor Computer Science, Example University, 2020',
    'Skills',
    'JavaScript, React, Node.js, Express, MongoDB, SQL, HTML, CSS, Git',
  ].join('\n'));
  const recommendations = getJobRecommendations(analysis);

  assert.ok(analysis.qualityScore >= 0 && analysis.qualityScore <= 100);
  assert.equal(recommendations.length, 5);
  assert.ok(recommendations[0].matchScore >= recommendations[1].matchScore);
});
