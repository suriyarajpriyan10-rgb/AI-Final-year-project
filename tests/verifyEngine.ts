import assert from 'node:assert/strict';
import { loadProjects } from '../server/dataStore.js';
import { preprocessText } from '../server/nlpProcessor.js';
import { generateRecommendations } from '../server/recommendationEngine.js';
import { cosineSimilarity, fitTfidf, transformVector } from '../server/similarityCalculator.js';
import { StudentProfile } from '../src/types.js';

// 1. Validate project dataset integrity
const projects = loadProjects();
assert.ok(projects.length >= 100, `Expected >=100 projects, found ${projects.length}`);

const ids = new Set(projects.map((p) => p.project_id));
assert.equal(ids.size, projects.length, 'Duplicate project_id detected in data/projects.json');

const domains = new Set(projects.map((p) => p.domain));
assert.equal(domains.size, 15, `Expected 15 domains, found ${domains.size}`);

// 2. Validate NLP preprocessing pipeline
assert.deepEqual(preprocessText(''), [], 'Empty string should produce empty tokens');
assert.deepEqual(preprocessText(null), [], 'Null should produce empty tokens');
const tokens = preprocessText('Building Machine Learning & Healthcare Prediction Systems!!');
assert.ok(tokens.includes('machinelearning'), 'Compound phrase should be preserved');
assert.ok(tokens.includes('health'), 'Healthcare should normalize to health');
assert.ok(!tokens.includes('and'), 'Stop words should be removed');

// 3. Validate TF-IDF & Cosine Similarity edge cases
const model = fitTfidf([['python', 'data'], ['robotics', 'lidar']]);
const emptyVec = transformVector(model, []);
const pythonVec = transformVector(model, ['python']);
assert.equal(cosineSimilarity(emptyVec, pythonVec), 0, 'Zero vector must return similarity 0');
assert.ok(cosineSimilarity(pythonVec, pythonVec) > 0.99, 'Identical vectors must score ~1.0');

// 4. Validate recommendation ranking relevance & Top-N limit
const student: StudentProfile = {
  student_id: 'TEST-1',
  full_name: 'Test Student',
  email: 'test@example.edu',
  college_name: 'Test College',
  department: 'AI & Data Science',
  year_of_study: 'Final Year',
  academic_interests: ['Healthcare Prediction', 'Explainable AI'],
  technical_skills: ['Python', 'Machine Learning', 'Pandas', 'Explainable AI'],
  programming_languages: ['Python'],
  preferred_domain: 'Artificial Intelligence',
  preferred_difficulty: 'Advanced',
  preferred_project_type: 'Research',
  preferred_technologies: ['Scikit-learn', 'SHAP', 'Pandas'],
  career_goal: 'Healthcare Data Scientist',
  selected_project_ids: [],
  role: 'student',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const recs = generateRecommendations(student, projects, { top_n: 5 });
assert.equal(recs.length, 5, 'Top-N limit must return exactly 5 items');
assert.equal(recs[0].project_id, 'PRJ-001', `Expected PRJ-001 as top match, got ${recs[0].project_id}`);
assert.ok(recs[0].match_score >= recs[4].match_score, 'Recommendations must be sorted descending');
for (const r of recs) {
  assert.ok(r.match_score >= 0 && r.match_score <= 100, 'Match score must stay in [0, 100]');
  assert.ok(r.explanation.summary.length > 20, 'Explanation summary must be populated');
}

// 5. Validate excluded selected_project_ids
const filteredRecs = generateRecommendations(
  { ...student, selected_project_ids: ['PRJ-001'] },
  projects,
  { top_n: 10 }
);
assert.ok(
  !filteredRecs.some((r) => r.project_id === 'PRJ-001'),
  'Already selected project must be excluded'
);

// 6. Validate combined filters
const cyberRecs = generateRecommendations(student, projects, {
  domain: 'Cybersecurity',
  difficulty: 'Beginner',
  top_n: 20,
});
assert.ok(
  cyberRecs.every((r) => r.domain === 'Cybersecurity' && r.difficulty === 'Beginner'),
  'Combined domain + difficulty filter must hold for all results'
);

console.log(
  `ALL CHECKS PASSED: ${projects.length} projects across ${domains.size} domains verified. Top match for test student: ${recs[0].project_id} (${recs[0].match_score}%).`
);
