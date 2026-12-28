// server.ts
import dotenv from "dotenv";
import express from "express";
import fs2 from "fs";
import path2 from "path";
import { fileURLToPath } from "url";

// server/analyticsService.ts
function buildAnalyticsSummary(projects, studentCount, history) {
  const totalProjects = projects.length;
  const domainMap = /* @__PURE__ */ new Map();
  const diffMap = /* @__PURE__ */ new Map();
  const durationMap = /* @__PURE__ */ new Map();
  const techMap = /* @__PURE__ */ new Map();
  const langMap = /* @__PURE__ */ new Map();
  for (const project of projects) {
    domainMap.set(project.domain, (domainMap.get(project.domain) ?? 0) + 1);
    diffMap.set(project.difficulty, (diffMap.get(project.difficulty) ?? 0) + 1);
    durationMap.set(project.duration, (durationMap.get(project.duration) ?? 0) + 1);
    for (const tech of project.technologies || []) {
      techMap.set(tech, (techMap.get(tech) ?? 0) + 1);
    }
    for (const lang of project.programming_languages || []) {
      langMap.set(lang, (langMap.get(lang) ?? 0) + 1);
    }
  }
  const domain_distribution = Array.from(domainMap.entries()).map(([name, count]) => ({
    name,
    count,
    percentage: totalProjects > 0 ? Math.round(count / totalProjects * 1e3) / 10 : 0
  })).sort((a, b) => b.count - a.count);
  const diffOrder = ["Beginner", "Intermediate", "Advanced"];
  const difficulty_distribution = diffOrder.filter((d) => diffMap.has(d)).map((name) => {
    const count = diffMap.get(name) ?? 0;
    return {
      name,
      count,
      percentage: totalProjects > 0 ? Math.round(count / totalProjects * 1e3) / 10 : 0
    };
  });
  const duration_distribution = Array.from(durationMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  const top_technologies = Array.from(techMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 12);
  const top_languages = Array.from(langMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8);
  const yearly_trend_sample = [
    { year: "2022", "AI & ML": 22, "Data Science": 18, Cybersecurity: 12, "Web & Cloud": 26, "IoT & Robotics": 14 },
    { year: "2023", "AI & ML": 31, "Data Science": 24, Cybersecurity: 16, "Web & Cloud": 28, "IoT & Robotics": 17 },
    { year: "2024", "AI & ML": 44, "Data Science": 29, Cybersecurity: 21, "Web & Cloud": 30, "IoT & Robotics": 21 },
    { year: "2025", "AI & ML": 58, "Data Science": 35, Cybersecurity: 27, "Web & Cloud": 33, "IoT & Robotics": 25 },
    { year: "2026", "AI & ML": 69, "Data Science": 41, Cybersecurity: 32, "Web & Cloud": 36, "IoT & Robotics": 29 }
  ];
  return {
    is_sample_data: true,
    disclaimer: "Domain, technology, difficulty, and duration counts reflect the live projects.json dataset. The multi-year adoption trend chart uses clearly labeled illustrative sample data for academic demonstration, not real-world market statistics.",
    totals: {
      projects: totalProjects,
      students: studentCount,
      recommendation_requests: history.length,
      domains: domainMap.size
    },
    domain_distribution,
    difficulty_distribution,
    duration_distribution,
    top_technologies,
    top_languages,
    yearly_trend_sample
  };
}

// server/auth.ts
import crypto from "crypto";
var SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16 ? process.env.SESSION_SECRET.trim() : crypto.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 24;
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, keyBuf.length);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}
function constantTimeEqual(a, b) {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function base64UrlEncode(input) {
  return Buffer.from(input, "utf-8").toString("base64url");
}
function base64UrlDecode(input) {
  return Buffer.from(input, "base64url").toString("utf-8");
}
function sign(data) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
}
function issueToken(payload) {
  const fullPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}
function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = sign(encoded);
  if (!constantTimeEqual(signature, expected)) return null;
  try {
    const decoded = JSON.parse(base64UrlDecode(encoded));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (!decoded.sub || !decoded.role) return null;
    return decoded;
  } catch {
    return null;
  }
}
function extractBearer(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}
function optionalAuth(req, _res, next) {
  const token = extractBearer(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) req.auth = payload;
  }
  next();
}
function requireAuth(req, res, next) {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: "Authentication required. Please sign in." });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
    return;
  }
  req.auth = payload;
  next();
}
function requireAdmin(req, res, next) {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: "Admin sign-in required." });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Session expired or invalid." });
    return;
  }
  if (payload.role !== "admin") {
    res.status(403).json({ error: "Administrator permission required." });
    return;
  }
  req.auth = payload;
  next();
}

// server/dataStore.ts
import fs from "fs";
import path from "path";
var DATA_DIR = path.resolve(process.cwd(), "data");
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}
function resolveSafePath(filename) {
  const safeName = path.basename(filename);
  const full = path.resolve(DATA_DIR, safeName);
  if (!full.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid data file path.");
  }
  return full;
}
function readJsonFile(filename, fallback) {
  ensureDataDir();
  const filePath = resolveSafePath(filename);
  try {
    if (!fs.existsSync(filePath)) {
      writeJsonFile(filename, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed reading ${filename}:`, err);
    return fallback;
  }
}
function writeJsonFile(filename, data) {
  ensureDataDir();
  const filePath = resolveSafePath(filename);
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tempPath, filePath);
}
function loadProjects() {
  return readJsonFile("projects.json", []);
}
function saveProjects(projects) {
  writeJsonFile("projects.json", projects);
}
function loadStudents() {
  return readJsonFile("students.json", []);
}
function saveStudents(students) {
  writeJsonFile("students.json", students);
}
function loadRecommendationHistory() {
  return readJsonFile("recommendations.json", []);
}
function saveRecommendationHistory(entries) {
  writeJsonFile("recommendations.json", entries);
}
function loadAdminConfig() {
  ensureDataDir();
  const filePath = resolveSafePath("admin_config.json");
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function saveAdminConfig(config) {
  writeJsonFile("admin_config.json", config);
}
function stripPassword(student) {
  const { password_hash: _ignored, ...safe } = student;
  return safe;
}

// server/nlpProcessor.ts
var STOP_WORDS = /* @__PURE__ */ new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "if",
  "while",
  "with",
  "without",
  "to",
  "of",
  "in",
  "for",
  "on",
  "at",
  "by",
  "from",
  "as",
  "into",
  "like",
  "through",
  "after",
  "over",
  "between",
  "out",
  "against",
  "during",
  "before",
  "under",
  "around",
  "among",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "should",
  "could",
  "can",
  "may",
  "might",
  "must",
  "shall",
  "this",
  "that",
  "these",
  "those",
  "it",
  "its",
  "they",
  "them",
  "their",
  "we",
  "our",
  "you",
  "your",
  "i",
  "me",
  "my",
  "he",
  "him",
  "his",
  "she",
  "her",
  "who",
  "whom",
  "which",
  "what",
  "where",
  "when",
  "why",
  "how",
  "all",
  "any",
  "both",
  "each",
  "few",
  "more",
  "most",
  "other",
  "some",
  "such",
  "no",
  "nor",
  "not",
  "only",
  "own",
  "same",
  "so",
  "than",
  "too",
  "very",
  "s",
  "t",
  "just",
  "don",
  "now",
  "using",
  "used",
  "use",
  "based",
  "system",
  "project",
  "application",
  "platform",
  "tool",
  "build",
  "building",
  "create",
  "creating",
  "develop",
  "developing",
  "also",
  "well",
  "via",
  "per",
  "etc",
  "help",
  "helps",
  "allow",
  "allows",
  "enable",
  "enables",
  "provide",
  "provides",
  "real",
  "time",
  "student",
  "students"
]);
var SYNONYM_MAP = {
  ml: "machinelearning",
  ai: "artificialintelligence",
  nlp: "naturallanguageprocessing",
  cv: "computervision",
  dl: "deeplearning",
  iot: "internetofthings",
  js: "javascript",
  ts: "typescript",
  py: "python",
  k8s: "kubernetes",
  db: "database",
  api: "api",
  ui: "interface",
  ux: "experience",
  cnn: "convolutionalneuralnetwork",
  rnn: "recurrentneuralnetwork",
  llm: "largelanguagemodel",
  healthcare: "health",
  medical: "health",
  clinical: "health",
  agricultural: "agriculture",
  farming: "agriculture",
  farms: "agriculture",
  educational: "education",
  learning: "learn",
  predictive: "predict",
  prediction: "predict",
  predictions: "predict",
  classification: "classify",
  classifier: "classify",
  detection: "detect",
  detector: "detect",
  monitoring: "monitor",
  analysis: "analyze",
  analytics: "analyze",
  visualization: "visualize",
  visualizations: "visualize",
  security: "secure",
  cybersecurity: "cybersecure",
  cryptography: "crypto",
  autonomous: "autonomy",
  automation: "automate",
  automated: "automate",
  recommendation: "recommend",
  recommendations: "recommend",
  recommender: "recommend",
  clustering: "cluster",
  forecasting: "forecast",
  optimization: "optimize",
  scheduling: "schedule",
  deployment: "deploy",
  segmentation: "segment",
  recognition: "recognize"
};
function stemToken(word) {
  if (word.length <= 3) return word;
  if (SYNONYM_MAP[word]) return SYNONYM_MAP[word];
  let token = word;
  const suffixes = [
    "ization",
    "ational",
    "fulness",
    "ousness",
    "iveness",
    "tional",
    "biliti",
    "ation",
    "ition",
    "alism",
    "ement",
    "ments",
    "ities",
    "icity",
    "ances",
    "ences",
    "ables",
    "ibles",
    "ating",
    "izing",
    "ified",
    "ingly",
    "edly",
    "ness",
    "ment",
    "able",
    "ible",
    "ance",
    "ence",
    "tion",
    "sion",
    "ator",
    "izer",
    "ical",
    "ious",
    "eous",
    "ive",
    "ous",
    "ful",
    "less",
    "ing",
    "ies",
    "ied",
    "ers",
    "est",
    "ism",
    "ist",
    "ity",
    "ary",
    "ory",
    "ed",
    "er",
    "es",
    "ly"
  ];
  for (const suffix of suffixes) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 3) {
      if (suffix === "ies" || suffix === "ied") {
        token = token.slice(0, -suffix.length) + "y";
      } else {
        token = token.slice(0, -suffix.length);
      }
      break;
    }
  }
  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 4) {
    token = token.slice(0, -1);
  }
  return SYNONYM_MAP[token] || token;
}
function preprocessText(input, options = {}) {
  if (!input) return [];
  const rawText = Array.isArray(input) ? input.join(" ") : String(input);
  if (!rawText.trim()) return [];
  let cleaned = rawText.toLowerCase();
  cleaned = cleaned.replace(/\bc\+\+/g, "cplusplus").replace(/\bc#/g, "csharp").replace(/node\.js/g, "nodejs").replace(/next\.js/g, "nextjs").replace(/react\.js/g, "reactjs").replace(/vue\.js/g, "vuejs").replace(/scikit-learn/g, "scikitlearn").replace(/sci-kit/g, "scikitlearn").replace(/tf-idf/g, "tfidf").replace(/machine learning/g, "machine learning machinelearning").replace(/deep learning/g, "deep learning deeplearning").replace(/natural language processing/g, "natural language processing naturallanguageprocessing").replace(/computer vision/g, "computer vision computervision").replace(/artificial intelligence/g, "artificial intelligence artificialintelligence").replace(/data science/g, "data science datascience").replace(/internet of things/g, "internet of things internetofthings").replace(/cloud computing/g, "cloud computing cloudcomputing").replace(/web development/g, "web development webdevelopment").replace(/software engineering/g, "software engineering softwareengineering");
  cleaned = cleaned.replace(/[^a-z0-9\s]/g, " ");
  const rawTokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
  const processed = [];
  for (const token of rawTokens) {
    if (STOP_WORDS.has(token)) continue;
    if (/^\d+$/.test(token)) continue;
    const stemmed = stemToken(token);
    if (stemmed.length >= 2 && !STOP_WORDS.has(stemmed)) {
      processed.push(stemmed);
    }
  }
  if (options.deduplicate) {
    return Array.from(new Set(processed));
  }
  return processed;
}
function extractNormalizedSet(items) {
  return new Set(preprocessText(items, { deduplicate: true }));
}
function findMatchedItems(studentItems, projectItems) {
  if (!studentItems?.length || !projectItems?.length) return [];
  const matched = [];
  const studentLower = studentItems.map((s) => s.trim().toLowerCase()).filter(Boolean);
  const studentStemmed = new Set(preprocessText(studentItems, { deduplicate: true }));
  for (const pItem of projectItems) {
    const cleanP = pItem.trim();
    const lowerP = cleanP.toLowerCase();
    if (!cleanP) continue;
    const directHit = studentLower.some(
      (s) => s === lowerP || s.length >= 3 && (lowerP.includes(s) || s.includes(lowerP))
    );
    if (directHit) {
      matched.push(cleanP);
      continue;
    }
    const pTokens = preprocessText(cleanP, { deduplicate: true });
    if (pTokens.length > 0 && pTokens.every((t) => studentStemmed.has(t))) {
      matched.push(cleanP);
    }
  }
  return Array.from(new Set(matched));
}

// server/similarityCalculator.ts
function fitTfidf(tokenizedDocs) {
  const N = tokenizedDocs.length;
  const df = /* @__PURE__ */ new Map();
  for (const tokens of tokenizedDocs) {
    const uniqueTerms = new Set(tokens);
    for (const term of uniqueTerms) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }
  const vocabulary = /* @__PURE__ */ new Map();
  const idf = /* @__PURE__ */ new Map();
  let idx = 0;
  for (const [term, docFreq] of df.entries()) {
    vocabulary.set(term, idx++);
    idf.set(term, Math.log((1 + N) / (1 + docFreq)) + 1);
  }
  const model = {
    vocabulary,
    idf,
    documentCount: N,
    corpusVectors: []
  };
  model.corpusVectors = tokenizedDocs.map((tokens) => transformVector(model, tokens));
  return model;
}
function transformVector(model, tokens) {
  const vector = /* @__PURE__ */ new Map();
  if (!tokens || tokens.length === 0) return vector;
  const termCounts = /* @__PURE__ */ new Map();
  for (const term of tokens) {
    if (model.idf.has(term)) {
      termCounts.set(term, (termCounts.get(term) ?? 0) + 1);
    }
  }
  if (termCounts.size === 0) return vector;
  let squaredSum = 0;
  for (const [term, count] of termCounts.entries()) {
    const tf = 1 + Math.log(count);
    const idfVal = model.idf.get(term) ?? 0;
    const weight = tf * idfVal;
    vector.set(term, weight);
    squaredSum += weight * weight;
  }
  const norm = Math.sqrt(squaredSum);
  if (norm === 0) return /* @__PURE__ */ new Map();
  for (const [term, weight] of vector.entries()) {
    vector.set(term, weight / norm);
  }
  return vector;
}
function cosineSimilarity(vecA, vecB) {
  if (vecA.size === 0 || vecB.size === 0) return 0;
  let dotProduct = 0;
  let normASq = 0;
  let normBSq = 0;
  for (const val of vecA.values()) {
    normASq += val * val;
  }
  for (const val of vecB.values()) {
    normBSq += val * val;
  }
  const denom = Math.sqrt(normASq) * Math.sqrt(normBSq);
  if (denom === 0) return 0;
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  for (const [term, val] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== void 0) {
      dotProduct += val * other;
    }
  }
  const score = dotProduct / denom;
  return Math.max(0, Math.min(1, Number.isFinite(score) ? score : 0));
}
function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

// server/recommendationEngine.ts
var WEIGHTS = {
  DESCRIPTION_INTEREST: 0.3,
  TECHNICAL_SKILLS: 0.25,
  DOMAIN_MATCH: 0.2,
  TECHNOLOGY_MATCH: 0.15,
  CAREER_GOAL: 0.1
};
function buildExplanation(student, project, breakdown) {
  const matchingSkills = findMatchedItems(
    [...student.technical_skills || [], ...student.programming_languages || []],
    [...project.required_skills || [], ...project.programming_languages || []]
  );
  const matchingTechnologies = findMatchedItems(
    [...student.preferred_technologies || [], ...student.technical_skills || []],
    project.technologies || []
  );
  const matchingLanguages = findMatchedItems(
    student.programming_languages || [],
    project.programming_languages || []
  );
  const interestTokens = extractNormalizedSet(student.academic_interests || []);
  const projectInterestPool = [
    project.title,
    project.domain,
    project.application_area,
    ...project.keywords || [],
    project.description
  ];
  const projectInterestTokens = extractNormalizedSet(projectInterestPool);
  const matchingInterests = [];
  for (const interest of student.academic_interests || []) {
    const tokens = preprocessText(interest, { deduplicate: true });
    if (tokens.some((t) => projectInterestTokens.has(t))) {
      matchingInterests.push(interest.trim());
    }
  }
  if (matchingInterests.length === 0 && interestTokens.size > 0) {
    for (const kw of project.keywords || []) {
      const kwTokens = preprocessText(kw, { deduplicate: true });
      if (kwTokens.some((t) => interestTokens.has(t))) {
        matchingInterests.push(kw);
      }
    }
  }
  const domainMatched = Boolean(student.preferred_domain) && student.preferred_domain.trim().toLowerCase() !== "any" && project.domain.trim().toLowerCase() === student.preferred_domain.trim().toLowerCase();
  const knownLower = new Set(
    [
      ...student.technical_skills || [],
      ...student.programming_languages || [],
      ...student.preferred_technologies || []
    ].map((s) => s.trim().toLowerCase())
  );
  const projectSkillsCombined = Array.from(
    /* @__PURE__ */ new Set([...project.required_skills || [], ...project.technologies || []])
  );
  const skillsToLearn = projectSkillsCombined.filter((req) => {
    const lowerReq = req.trim().toLowerCase();
    for (const k of knownLower) {
      if (k === lowerReq || k.length >= 3 && (lowerReq.includes(k) || k.includes(lowerReq))) {
        return false;
      }
    }
    return true;
  });
  const reasons = [];
  if (domainMatched) {
    reasons.push(`directly aligns with your preferred domain (${project.domain})`);
  } else if (breakdown.domain_match >= 40) {
    reasons.push(`shares strong thematic overlap with ${student.preferred_domain || "your selected focus"}`);
  }
  if (matchingInterests.length > 0) {
    reasons.push(`reflects your interest in ${matchingInterests.slice(0, 3).join(", ")}`);
  }
  if (matchingSkills.length > 0) {
    reasons.push(`builds on your existing skills (${matchingSkills.slice(0, 4).join(", ")})`);
  }
  if (matchingTechnologies.length > 0) {
    reasons.push(`uses familiar technologies including ${matchingTechnologies.slice(0, 3).join(", ")}`);
  }
  const careerAlignment = breakdown.career_goal >= 35 && student.career_goal ? `Supports your goal toward ${student.career_goal} through ${(project.career_relevance || []).slice(0, 2).join(" and ") || project.domain}.` : `Relevant career pathways include ${(project.career_relevance || []).slice(0, 2).join(", ") || project.domain}.`;
  let summary;
  if (reasons.length > 0) {
    summary = `This project ${reasons.join(" and ")}. ${careerAlignment}`;
  } else {
    summary = `This project scored via semantic similarity across ${project.domain} and ${project.application_area}. ${careerAlignment}`;
  }
  return {
    summary,
    matching_skills: matchingSkills,
    matching_technologies: matchingTechnologies,
    matching_interests: Array.from(new Set(matchingInterests)).slice(0, 6),
    matching_languages: matchingLanguages,
    domain_matched: domainMatched,
    skills_to_learn: skillsToLearn.slice(0, 6),
    career_alignment: careerAlignment
  };
}
function generateRecommendations(student, projects, filters = {}) {
  if (!projects || projects.length === 0) return [];
  const excludedIds = new Set(student.selected_project_ids || []);
  const descDocs = projects.map(
    (p) => preprocessText([p.title, p.description, p.application_area, ...p.keywords || []])
  );
  const skillDocs = projects.map(
    (p) => preprocessText([...p.required_skills || [], ...p.programming_languages || []])
  );
  const domainDocs = projects.map(
    (p) => preprocessText([p.domain, p.application_area, ...p.keywords || []])
  );
  const techDocs = projects.map(
    (p) => preprocessText([...p.technologies || [], ...p.programming_languages || []])
  );
  const careerDocs = projects.map(
    (p) => preprocessText([...p.career_relevance || [], p.domain, p.application_area])
  );
  const descModel = fitTfidf(descDocs);
  const skillModel = fitTfidf(skillDocs);
  const domainModel = fitTfidf(domainDocs);
  const techModel = fitTfidf(techDocs);
  const careerModel = fitTfidf(careerDocs);
  const studentDescTokens = preprocessText([
    ...student.academic_interests || [],
    student.preferred_domain || "",
    student.preferred_project_type || "",
    student.career_goal || "",
    ...student.technical_skills || []
  ]);
  const studentSkillTokens = preprocessText([
    ...student.technical_skills || [],
    ...student.programming_languages || []
  ]);
  const studentDomainTokens = preprocessText([
    student.preferred_domain && student.preferred_domain !== "Any" ? student.preferred_domain : "",
    ...student.academic_interests || []
  ]);
  const studentTechTokens = preprocessText([
    ...student.preferred_technologies || [],
    ...student.programming_languages || [],
    ...student.technical_skills || []
  ]);
  const studentCareerTokens = preprocessText([
    student.career_goal || "",
    student.department || "",
    ...student.academic_interests || []
  ]);
  const sDescVec = transformVector(descModel, studentDescTokens);
  const sSkillVec = transformVector(skillModel, studentSkillTokens);
  const sDomainVec = transformVector(domainModel, studentDomainTokens);
  const sTechVec = transformVector(techModel, studentTechTokens);
  const sCareerVec = transformVector(careerModel, studentCareerTokens);
  const studentSkillSet = extractNormalizedSet([
    ...student.technical_skills || [],
    ...student.programming_languages || []
  ]);
  const studentTechSet = extractNormalizedSet([
    ...student.preferred_technologies || [],
    ...student.programming_languages || []
  ]);
  const scored = [];
  for (let i = 0; i < projects.length; i++) {
    const project = projects[i];
    if (excludedIds.has(project.project_id)) continue;
    const descSim = cosineSimilarity(sDescVec, descModel.corpusVectors[i]);
    const skillCos = cosineSimilarity(sSkillVec, skillModel.corpusVectors[i]);
    const projSkillSet = extractNormalizedSet([
      ...project.required_skills || [],
      ...project.programming_languages || []
    ]);
    let skillOverlapCount = 0;
    for (const term of projSkillSet) {
      if (studentSkillSet.has(term)) skillOverlapCount++;
    }
    const skillCoverage = projSkillSet.size > 0 ? skillOverlapCount / projSkillSet.size : 0;
    const skillSim = Math.min(1, skillCos * 0.6 + skillCoverage * 0.4);
    const domainExact = Boolean(student.preferred_domain) && student.preferred_domain !== "Any" && project.domain.toLowerCase() === student.preferred_domain.toLowerCase();
    const domainCos = cosineSimilarity(sDomainVec, domainModel.corpusVectors[i]);
    const domainSim = domainExact ? Math.min(1, 0.72 + domainCos * 0.28) : domainCos * 0.75;
    const techCos = cosineSimilarity(sTechVec, techModel.corpusVectors[i]);
    const projTechSet = extractNormalizedSet([
      ...project.technologies || [],
      ...project.programming_languages || []
    ]);
    const techJaccard = jaccardSimilarity(studentTechSet, projTechSet);
    const techSim = Math.min(1, techCos * 0.65 + techJaccard * 0.35);
    const careerSim = cosineSimilarity(sCareerVec, careerModel.corpusVectors[i]);
    let difficultyBonus = 0;
    if (student.preferred_difficulty && student.preferred_difficulty !== "Any" && project.difficulty.toLowerCase() === student.preferred_difficulty.toLowerCase()) {
      difficultyBonus = 0.04;
    }
    const weighted = descSim * WEIGHTS.DESCRIPTION_INTEREST + skillSim * WEIGHTS.TECHNICAL_SKILLS + domainSim * WEIGHTS.DOMAIN_MATCH + techSim * WEIGHTS.TECHNOLOGY_MATCH + careerSim * WEIGHTS.CAREER_GOAL + difficultyBonus;
    scored.push({
      project,
      rawScore: Math.max(0, Math.min(1, weighted)),
      rawBreakdown: {
        desc: descSim,
        skill: skillSim,
        domain: domainSim,
        tech: techSim,
        career: careerSim
      }
    });
  }
  const maxRaw = scored.reduce((max, item) => Math.max(max, item.rawScore), 0);
  const scaleFactor = maxRaw > 1e-3 ? Math.min(1 / Math.max(maxRaw, 0.55), 1.45) : 0;
  let results = scored.map((item) => {
    const normalizedOverall = maxRaw > 1e-3 ? Math.min(99, Math.max(0, Math.round(item.rawScore * scaleFactor * 100))) : 0;
    const score_breakdown = {
      description_interest: Math.round(Math.min(100, item.rawBreakdown.desc * 100)),
      technical_skills: Math.round(Math.min(100, item.rawBreakdown.skill * 100)),
      domain_match: Math.round(Math.min(100, item.rawBreakdown.domain * 100)),
      technology_match: Math.round(Math.min(100, item.rawBreakdown.tech * 100)),
      career_goal: Math.round(Math.min(100, item.rawBreakdown.career * 100))
    };
    const explanation = buildExplanation(student, item.project, score_breakdown);
    return {
      ...item.project,
      match_score: normalizedOverall,
      rank: 0,
      score_breakdown,
      explanation
    };
  });
  results.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    return a.title.localeCompare(b.title);
  });
  if (filters.domain && filters.domain !== "All") {
    results = results.filter((p) => p.domain === filters.domain);
  }
  if (filters.difficulty && filters.difficulty !== "All") {
    results = results.filter((p) => p.difficulty === filters.difficulty);
  }
  if (filters.duration && filters.duration !== "All") {
    results = results.filter((p) => p.duration === filters.duration);
  }
  if (filters.technology && filters.technology !== "All") {
    const tLower = filters.technology.toLowerCase();
    results = results.filter(
      (p) => p.technologies.some((t) => t.toLowerCase() === tLower)
    );
  }
  if (filters.language && filters.language !== "All") {
    const lLower = filters.language.toLowerCase();
    results = results.filter(
      (p) => p.programming_languages.some((l) => l.toLowerCase() === lLower)
    );
  }
  if (typeof filters.min_score === "number" && filters.min_score > 0) {
    results = results.filter((p) => p.match_score >= filters.min_score);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter(
      (p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.domain.toLowerCase().includes(q) || p.application_area.toLowerCase().includes(q) || p.technologies.some((t) => t.toLowerCase().includes(q)) || p.required_skills.some((s) => s.toLowerCase().includes(q))
    );
  }
  const topN = Math.max(1, Math.min(150, Number(filters.top_n) || 10));
  const sliced = results.slice(0, topN);
  return sliced.map((item, idx) => ({
    ...item,
    rank: idx + 1
  }));
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path2.dirname(__filename);
var app = express();
app.use(express.json({ limit: "1mb" }));
function cleanString(value, maxLen = 400) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}
function cleanStringArray(value, maxItems = 30) {
  if (Array.isArray(value)) {
    return Array.from(
      new Set(
        value.map((v) => typeof v === "string" ? v.trim().slice(0, 80) : "").filter(Boolean)
      )
    ).slice(0, maxItems);
  }
  if (typeof value === "string") {
    return Array.from(
      new Set(
        value.split(",").map((v) => v.trim().slice(0, 80)).filter(Boolean)
      )
    ).slice(0, maxItems);
  }
  return [];
}
function csvEscape(value) {
  const str = value === void 0 || value === null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function buildGuestSampleProfile() {
  return {
    student_id: "SAMPLE-PREVIEW",
    full_name: "Suriya Priyan",
    email: "guest@preview.local",
    college_name: "Data Alcott Institute of Technology",
    department: "Computer Science & Data Science",
    year_of_study: "Final Year (4th Year)",
    academic_interests: [
      "Natural Language Processing",
      "Healthcare Prediction",
      "Recommendation Systems",
      "Explainable AI"
    ],
    technical_skills: [
      "Python",
      "Machine Learning",
      "NLP",
      "TF-IDF",
      "Pandas",
      "Data Preprocessing"
    ],
    programming_languages: ["Python", "JavaScript", "SQL"],
    preferred_domain: "Artificial Intelligence",
    preferred_difficulty: "Intermediate",
    preferred_project_type: "Research & Full-Stack Web App",
    preferred_technologies: ["Scikit-learn", "NLTK", "Flask", "React", "Pandas"],
    career_goal: "AI/ML Engineer and Data Scientist",
    selected_project_ids: [],
    role: "student",
    created_at: (/* @__PURE__ */ new Date()).toISOString(),
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function validateProjectPayload(body, existingId) {
  const title = cleanString(body.title, 180);
  const description = cleanString(body.description, 1200);
  const domain = cleanString(body.domain, 80);
  const difficulty = cleanString(body.difficulty, 30);
  const duration = cleanString(body.duration, 40);
  const application_area = cleanString(body.application_area, 120);
  const required_skills = cleanStringArray(body.required_skills);
  const programming_languages = cleanStringArray(body.programming_languages);
  const technologies = cleanStringArray(body.technologies);
  const keywords = cleanStringArray(body.keywords);
  const career_relevance = cleanStringArray(body.career_relevance);
  if (!title || title.length < 4) return { valid: false, error: "Project title must be at least 4 characters." };
  if (!description || description.length < 20) return { valid: false, error: "Project description must be at least 20 characters." };
  if (!domain) return { valid: false, error: "Project domain is required." };
  if (!["Beginner", "Intermediate", "Advanced"].includes(difficulty)) {
    return { valid: false, error: "Difficulty must be Beginner, Intermediate, or Advanced." };
  }
  if (!duration) return { valid: false, error: "Project duration is required." };
  if (required_skills.length === 0) return { valid: false, error: "At least one required skill is needed." };
  if (programming_languages.length === 0) return { valid: false, error: "At least one programming language is needed." };
  if (technologies.length === 0) return { valid: false, error: "At least one technology is needed." };
  const project_id = existingId || cleanString(body.project_id, 30).toUpperCase();
  if (!project_id) return { valid: false, error: "Project ID is required." };
  return {
    valid: true,
    project: {
      project_id,
      title,
      description,
      domain,
      required_skills,
      programming_languages,
      technologies,
      difficulty,
      duration,
      application_area: application_area || domain,
      keywords: keywords.length > 0 ? keywords : [domain.toLowerCase(), ...required_skills.slice(0, 3).map((s) => s.toLowerCase())],
      career_relevance: career_relevance.length > 0 ? career_relevance : [`${domain} Specialist`]
    }
  };
}
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.post("/api/register", (req, res) => {
  try {
    const full_name = cleanString(req.body?.full_name, 120);
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!full_name || full_name.length < 2) {
      res.status(400).json({ error: "Please enter your full name." });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters long." });
      return;
    }
    const students = loadStudents();
    if (students.some((s) => s.email === email)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const nextNum = students.length + 1;
    const student = {
      student_id: `STU-${String(nextNum).padStart(4, "0")}`,
      full_name,
      email,
      password_hash: hashPassword(password),
      college_name: cleanString(req.body?.college_name, 160),
      department: cleanString(req.body?.department, 120) || "Computer Science",
      year_of_study: cleanString(req.body?.year_of_study, 60) || "Final Year (4th Year)",
      academic_interests: cleanStringArray(req.body?.academic_interests),
      technical_skills: cleanStringArray(req.body?.technical_skills),
      programming_languages: cleanStringArray(req.body?.programming_languages),
      preferred_domain: cleanString(req.body?.preferred_domain, 80) || "Artificial Intelligence",
      preferred_difficulty: cleanString(req.body?.preferred_difficulty, 40) || "Intermediate",
      preferred_project_type: cleanString(req.body?.preferred_project_type, 80) || "Web Application",
      preferred_technologies: cleanStringArray(req.body?.preferred_technologies),
      career_goal: cleanString(req.body?.career_goal, 200),
      selected_project_ids: [],
      role: "student",
      created_at: now,
      updated_at: now
    };
    students.push(student);
    saveStudents(students);
    const token = issueToken({
      sub: student.student_id,
      email: student.email,
      role: "student",
      name: student.full_name
    });
    res.status(201).json({
      token,
      user: stripPassword(student)
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Unable to complete registration." });
  }
});
app.post("/api/login", (req, res) => {
  try {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }
    const students = loadStudents();
    const student = students.find((s) => s.email === email);
    if (!student || !verifyPassword(password, student.password_hash)) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    const token = issueToken({
      sub: student.student_id,
      email: student.email,
      role: student.role || "student",
      name: student.full_name
    });
    res.json({
      token,
      user: stripPassword(student)
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Unable to sign in." });
  }
});
app.post("/api/logout", (_req, res) => {
  res.json({ message: "Signed out successfully." });
});
app.get("/api/admin/status", (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const stored = loadAdminConfig();
  res.json({
    env_configured: envConfigured,
    claimed: envConfigured || Boolean(stored?.claimed),
    admin_email: envConfigured ? "Environment Passcode" : stored?.email || null
  });
});
app.post("/api/admin/setup", (req, res) => {
  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: "Admin access is managed by server environment configuration." });
      return;
    }
    const existing = loadAdminConfig();
    if (existing?.claimed) {
      res.status(409).json({ error: "Admin credentials have already been claimed. Please sign in." });
      return;
    }
    const email = cleanString(req.body?.email, 160).toLowerCase() || "admin@local";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!isValidEmail(email)) {
      res.status(400).json({ error: "Please provide a valid admin email address." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Admin password must be at least 8 characters long." });
      return;
    }
    const config = {
      claimed: true,
      email,
      password_hash: hashPassword(password),
      claimed_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    saveAdminConfig(config);
    const token = issueToken({
      sub: "ADMIN-001",
      email,
      role: "admin",
      name: "Administrator"
    });
    res.status(201).json({
      token,
      admin: { email, role: "admin" }
    });
  } catch (err) {
    console.error("Admin setup error:", err);
    res.status(500).json({ error: "Unable to complete admin setup." });
  }
});
app.post("/api/admin/login", (req, res) => {
  try {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password) {
      res.status(400).json({ error: "Password or passcode is required." });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!constantTimeEqual(password, envPasscode)) {
        res.status(401).json({ error: "Invalid administrator passcode." });
        return;
      }
      const token2 = issueToken({
        sub: "ADMIN-001",
        email: email || "admin@system",
        role: "admin",
        name: "Administrator"
      });
      res.json({ token: token2, admin: { email: email || "admin@system", role: "admin" } });
      return;
    }
    const stored = loadAdminConfig();
    if (!stored?.claimed) {
      res.status(404).json({ error: "Admin account not initialized yet. Please complete first-run setup." });
      return;
    }
    if (email && email !== stored.email) {
      res.status(401).json({ error: "Invalid administrator credentials." });
      return;
    }
    if (!verifyPassword(password, stored.password_hash)) {
      res.status(401).json({ error: "Invalid administrator credentials." });
      return;
    }
    const token = issueToken({
      sub: "ADMIN-001",
      email: stored.email,
      role: "admin",
      name: "Administrator"
    });
    res.json({ token, admin: { email: stored.email, role: "admin" } });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ error: "Unable to sign in as administrator." });
  }
});
app.get("/api/profile", requireAuth, (req, res) => {
  if (req.auth?.role === "admin") {
    res.json({
      profile: {
        student_id: "ADMIN-001",
        full_name: "Administrator",
        email: req.auth.email,
        role: "admin"
      }
    });
    return;
  }
  const students = loadStudents();
  const student = students.find((s) => s.student_id === req.auth?.sub);
  if (!student) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }
  res.json({ profile: stripPassword(student) });
});
app.put("/api/profile", requireAuth, (req, res) => {
  try {
    if (req.auth?.role === "admin") {
      res.status(403).json({ error: "Use a student account to update a student profile." });
      return;
    }
    const students = loadStudents();
    const index = students.findIndex((s) => s.student_id === req.auth?.sub);
    if (index === -1) {
      res.status(404).json({ error: "Student profile not found." });
      return;
    }
    const existing = students[index];
    const updated = {
      ...existing,
      full_name: cleanString(req.body?.full_name, 120) || existing.full_name,
      college_name: req.body?.college_name !== void 0 ? cleanString(req.body.college_name, 160) : existing.college_name,
      department: req.body?.department !== void 0 ? cleanString(req.body.department, 120) : existing.department,
      year_of_study: req.body?.year_of_study !== void 0 ? cleanString(req.body.year_of_study, 60) : existing.year_of_study,
      academic_interests: req.body?.academic_interests !== void 0 ? cleanStringArray(req.body.academic_interests) : existing.academic_interests,
      technical_skills: req.body?.technical_skills !== void 0 ? cleanStringArray(req.body.technical_skills) : existing.technical_skills,
      programming_languages: req.body?.programming_languages !== void 0 ? cleanStringArray(req.body.programming_languages) : existing.programming_languages,
      preferred_domain: req.body?.preferred_domain !== void 0 ? cleanString(req.body.preferred_domain, 80) : existing.preferred_domain,
      preferred_difficulty: req.body?.preferred_difficulty !== void 0 ? cleanString(req.body.preferred_difficulty, 40) : existing.preferred_difficulty,
      preferred_project_type: req.body?.preferred_project_type !== void 0 ? cleanString(req.body.preferred_project_type, 80) : existing.preferred_project_type,
      preferred_technologies: req.body?.preferred_technologies !== void 0 ? cleanStringArray(req.body.preferred_technologies) : existing.preferred_technologies,
      career_goal: req.body?.career_goal !== void 0 ? cleanString(req.body.career_goal, 200) : existing.career_goal,
      selected_project_ids: req.body?.selected_project_ids !== void 0 ? cleanStringArray(req.body.selected_project_ids, 50) : existing.selected_project_ids,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    students[index] = updated;
    saveStudents(students);
    res.json({ profile: stripPassword(updated), message: "Profile updated successfully." });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile." });
  }
});
app.post("/api/profile/select-project", requireAuth, (req, res) => {
  const projectId = cleanString(req.body?.project_id, 30);
  if (!projectId) {
    res.status(400).json({ error: "Project ID is required." });
    return;
  }
  const projects = loadProjects();
  if (!projects.some((p) => p.project_id === projectId)) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  const students = loadStudents();
  const idx = students.findIndex((s) => s.student_id === req.auth?.sub);
  if (idx === -1) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }
  const current = new Set(students[idx].selected_project_ids || []);
  let selected;
  if (current.has(projectId)) {
    current.delete(projectId);
    selected = false;
  } else {
    current.add(projectId);
    selected = true;
  }
  students[idx].selected_project_ids = Array.from(current);
  students[idx].updated_at = (/* @__PURE__ */ new Date()).toISOString();
  saveStudents(students);
  res.json({
    selected,
    selected_project_ids: students[idx].selected_project_ids
  });
});
app.get("/api/projects", (req, res) => {
  let projects = loadProjects();
  const search = cleanString(req.query.search, 120).toLowerCase();
  const domain = cleanString(req.query.domain, 80);
  const difficulty = cleanString(req.query.difficulty, 30);
  const technology = cleanString(req.query.technology, 80).toLowerCase();
  const language = cleanString(req.query.language, 60).toLowerCase();
  const duration = cleanString(req.query.duration, 40);
  if (domain && domain !== "All") {
    projects = projects.filter((p) => p.domain === domain);
  }
  if (difficulty && difficulty !== "All") {
    projects = projects.filter((p) => p.difficulty === difficulty);
  }
  if (duration && duration !== "All") {
    projects = projects.filter((p) => p.duration === duration);
  }
  if (technology && technology !== "all") {
    projects = projects.filter((p) => p.technologies.some((t) => t.toLowerCase() === technology));
  }
  if (language && language !== "all") {
    projects = projects.filter((p) => p.programming_languages.some((l) => l.toLowerCase() === language));
  }
  if (search) {
    projects = projects.filter(
      (p) => p.title.toLowerCase().includes(search) || p.description.toLowerCase().includes(search) || p.domain.toLowerCase().includes(search) || p.project_id.toLowerCase().includes(search) || p.technologies.some((t) => t.toLowerCase().includes(search)) || p.required_skills.some((s) => s.toLowerCase().includes(search))
    );
  }
  const allProjects = loadProjects();
  const allTechnologies = Array.from(new Set(allProjects.flatMap((p) => p.technologies))).sort();
  const allLanguages = Array.from(new Set(allProjects.flatMap((p) => p.programming_languages))).sort();
  const allDomains = Array.from(new Set(allProjects.map((p) => p.domain))).sort();
  const allDurations = Array.from(new Set(allProjects.map((p) => p.duration))).sort();
  res.json({
    total: projects.length,
    projects,
    facets: {
      domains: allDomains,
      technologies: allTechnologies,
      languages: allLanguages,
      durations: allDurations
    }
  });
});
app.get("/api/projects/:projectId", optionalAuth, (req, res) => {
  const projectId = cleanString(req.params.projectId, 30);
  const projects = loadProjects();
  const project = projects.find((p) => p.project_id === projectId);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  let student = null;
  if (req.auth && req.auth.role === "student") {
    const found = loadStudents().find((s) => s.student_id === req.auth?.sub);
    if (found) student = stripPassword(found);
  }
  const activeProfile = student || buildGuestSampleProfile();
  const recs = generateRecommendations(
    { ...activeProfile, selected_project_ids: [] },
    projects,
    { top_n: projects.length }
  );
  const matched = recs.find((r) => r.project_id === projectId);
  res.json({
    project,
    match: matched || null,
    using_sample_profile: !student
  });
});
function resolveActiveProfile(req, overrideProfile) {
  if (req.auth && req.auth.role === "student") {
    const found = loadStudents().find((s) => s.student_id === req.auth?.sub);
    if (found) {
      return { profile: stripPassword(found), isGuest: false };
    }
  }
  const sample = buildGuestSampleProfile();
  if (overrideProfile && typeof overrideProfile === "object") {
    return {
      profile: {
        ...sample,
        academic_interests: overrideProfile.academic_interests !== void 0 ? cleanStringArray(overrideProfile.academic_interests) : sample.academic_interests,
        technical_skills: overrideProfile.technical_skills !== void 0 ? cleanStringArray(overrideProfile.technical_skills) : sample.technical_skills,
        programming_languages: overrideProfile.programming_languages !== void 0 ? cleanStringArray(overrideProfile.programming_languages) : sample.programming_languages,
        preferred_domain: overrideProfile.preferred_domain !== void 0 ? cleanString(overrideProfile.preferred_domain, 80) : sample.preferred_domain,
        preferred_difficulty: overrideProfile.preferred_difficulty !== void 0 ? cleanString(overrideProfile.preferred_difficulty, 40) : sample.preferred_difficulty,
        preferred_technologies: overrideProfile.preferred_technologies !== void 0 ? cleanStringArray(overrideProfile.preferred_technologies) : sample.preferred_technologies,
        career_goal: overrideProfile.career_goal !== void 0 ? cleanString(overrideProfile.career_goal, 200) : sample.career_goal
      },
      isGuest: true
    };
  }
  return { profile: sample, isGuest: true };
}
function parseFilters(source) {
  const minRaw = Number(source.min_score);
  const topNRaw = Number(source.top_n);
  return {
    domain: cleanString(source.domain, 80) || "All",
    difficulty: cleanString(source.difficulty, 30) || "All",
    technology: cleanString(source.technology, 80) || "All",
    language: cleanString(source.language, 60) || "All",
    duration: cleanString(source.duration, 40) || "All",
    search: cleanString(source.search, 120),
    min_score: Number.isFinite(minRaw) && minRaw > 0 ? Math.min(100, minRaw) : 0,
    top_n: Number.isFinite(topNRaw) && topNRaw >= 1 ? Math.min(150, Math.round(topNRaw)) : 10
  };
}
app.get("/api/recommendations", optionalAuth, (req, res) => {
  try {
    const projects = loadProjects();
    const { profile, isGuest } = resolveActiveProfile(req);
    const filters = parseFilters(req.query);
    const recommendations = generateRecommendations(profile, projects, filters);
    res.json({
      using_sample_profile: isGuest,
      profile_summary: {
        full_name: profile.full_name,
        preferred_domain: profile.preferred_domain,
        technical_skills: profile.technical_skills,
        programming_languages: profile.programming_languages,
        preferred_technologies: profile.preferred_technologies,
        academic_interests: profile.academic_interests,
        career_goal: profile.career_goal,
        selected_project_ids: profile.selected_project_ids
      },
      total: recommendations.length,
      recommendations
    });
  } catch (err) {
    console.error("Get recommendations error:", err);
    res.status(500).json({ error: "Unable to compute recommendations." });
  }
});
app.post("/api/recommendations/generate", optionalAuth, (req, res) => {
  try {
    const projects = loadProjects();
    const { profile, isGuest } = resolveActiveProfile(
      req,
      req.body?.profile
    );
    const filters = parseFilters(req.body?.filters || req.body || {});
    const recommendations = generateRecommendations(profile, projects, filters);
    const history = loadRecommendationHistory();
    const avgScore = recommendations.length > 0 ? Math.round(recommendations.reduce((sum, r) => sum + r.match_score, 0) / recommendations.length) : 0;
    const domainCounts = /* @__PURE__ */ new Map();
    for (const r of recommendations) {
      domainCounts.set(r.domain, (domainCounts.get(r.domain) ?? 0) + 1);
    }
    const topDomain = Array.from(domainCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || profile.preferred_domain || "None";
    history.unshift({
      request_id: `REC-${Date.now()}`,
      student_id: profile.student_id,
      generated_at: (/* @__PURE__ */ new Date()).toISOString(),
      top_n: filters.top_n || 10,
      filters_applied: filters,
      top_domain: topDomain,
      average_score: avgScore,
      recommendations: recommendations.slice(0, 10).map((r) => ({
        project_id: r.project_id,
        title: r.title,
        domain: r.domain,
        match_score: r.match_score
      }))
    });
    saveRecommendationHistory(history.slice(0, 200));
    res.json({
      using_sample_profile: isGuest,
      total: recommendations.length,
      average_score: avgScore,
      top_domain: topDomain,
      recommendations
    });
  } catch (err) {
    console.error("Generate recommendations error:", err);
    res.status(500).json({ error: "Unable to generate recommendations." });
  }
});
app.get("/api/recommendations/history", requireAuth, (req, res) => {
  const history = loadRecommendationHistory();
  const filtered = req.auth?.role === "admin" ? history : history.filter((h) => h.student_id === req.auth?.sub);
  res.json({ history: filtered.slice(0, 20) });
});
app.post("/api/projects/compare", optionalAuth, (req, res) => {
  const ids = cleanStringArray(req.body?.project_ids, 3);
  if (ids.length === 0) {
    res.status(400).json({ error: "Select between 1 and 3 projects to compare." });
    return;
  }
  const projects = loadProjects();
  const { profile, isGuest } = resolveActiveProfile(req);
  const scored = generateRecommendations(
    { ...profile, selected_project_ids: [] },
    projects,
    { top_n: projects.length }
  );
  const compared = ids.map((id) => scored.find((p) => p.project_id === id)).filter(Boolean);
  if (compared.length === 0) {
    res.status(404).json({ error: "None of the requested projects were found." });
    return;
  }
  res.json({
    using_sample_profile: isGuest,
    projects: compared
  });
});
app.get("/api/analytics", (_req, res) => {
  const projects = loadProjects();
  const students = loadStudents();
  const history = loadRecommendationHistory();
  res.json(buildAnalyticsSummary(projects, students.length, history));
});
app.get("/api/export/csv", optionalAuth, (req, res) => {
  const projects = loadProjects();
  const { profile } = resolveActiveProfile(req);
  const filters = parseFilters(req.query);
  const recommendations = generateRecommendations(profile, projects, filters);
  const headers = [
    "Rank",
    "Project ID",
    "Title",
    "Domain",
    "Difficulty",
    "Duration",
    "Match Score (%)",
    "Description/Interest Score (%)",
    "Skills Score (%)",
    "Domain Score (%)",
    "Technology Score (%)",
    "Career Score (%)",
    "Matching Skills",
    "Matching Technologies",
    "Skills To Learn",
    "Recommendation Explanation"
  ];
  const rows = recommendations.map((r) => [
    r.rank,
    r.project_id,
    r.title,
    r.domain,
    r.difficulty,
    r.duration,
    r.match_score,
    r.score_breakdown.description_interest,
    r.score_breakdown.technical_skills,
    r.score_breakdown.domain_match,
    r.score_breakdown.technology_match,
    r.score_breakdown.career_goal,
    r.explanation.matching_skills.join("; "),
    r.explanation.matching_technologies.join("; "),
    r.explanation.skills_to_learn.join("; "),
    r.explanation.summary
  ]);
  const metaLines = [
    ["AI Final Year Project Selector - Recommendations Export"].map(csvEscape).join(","),
    ["Student Name", profile.full_name, "Preferred Domain", profile.preferred_domain].map(csvEscape).join(","),
    ["Generated At", (/* @__PURE__ */ new Date()).toISOString(), "Total Exported", recommendations.length].map(csvEscape).join(","),
    ""
  ];
  const csvBody = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) => row.map(csvEscape).join(","))
  ].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="project-recommendations-${profile.student_id.toLowerCase()}.csv"`
  );
  res.send([...metaLines, csvBody].join("\n"));
});
app.get("/api/export/pdf", optionalAuth, (req, res) => {
  const projects = loadProjects();
  const { profile, isGuest } = resolveActiveProfile(req);
  const filters = parseFilters(req.query);
  const recommendations = generateRecommendations(profile, projects, filters);
  res.json({
    title: "AI Final Year Project Selector \u2014 Recommendation Report",
    project_meta: {
      project_id: "AI-PR-001",
      organization: "Data Alcott Systems",
      author: "Suriya Priyan (DAS017656)"
    },
    generated_at: (/* @__PURE__ */ new Date()).toISOString(),
    using_sample_profile: isGuest,
    student: {
      full_name: profile.full_name,
      college_name: profile.college_name,
      department: profile.department,
      year_of_study: profile.year_of_study,
      preferred_domain: profile.preferred_domain,
      preferred_difficulty: profile.preferred_difficulty,
      career_goal: profile.career_goal,
      technical_skills: profile.technical_skills,
      programming_languages: profile.programming_languages,
      academic_interests: profile.academic_interests
    },
    recommendations
  });
});
app.get("/api/admin/overview", requireAdmin, (_req, res) => {
  const projects = loadProjects();
  const students = loadStudents().map(stripPassword);
  const history = loadRecommendationHistory();
  const analytics = buildAnalyticsSummary(projects, students.length, history);
  res.json({
    analytics,
    students,
    recent_requests: history.slice(0, 15),
    projects
  });
});
app.post("/api/admin/projects", requireAdmin, (req, res) => {
  const projects = loadProjects();
  const validation = validateProjectPayload(req.body || {});
  if (!validation.valid || !validation.project) {
    res.status(400).json({ error: validation.error });
    return;
  }
  if (projects.some((p) => p.project_id === validation.project.project_id)) {
    res.status(409).json({ error: `Project ID ${validation.project.project_id} already exists.` });
    return;
  }
  projects.push(validation.project);
  saveProjects(projects);
  res.status(201).json({ project: validation.project, message: "Project added successfully." });
});
app.put("/api/admin/projects/:projectId", requireAdmin, (req, res) => {
  const projectId = cleanString(req.params.projectId, 30);
  const projects = loadProjects();
  const idx = projects.findIndex((p) => p.project_id === projectId);
  if (idx === -1) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  const validation = validateProjectPayload(req.body || {}, projectId);
  if (!validation.valid || !validation.project) {
    res.status(400).json({ error: validation.error });
    return;
  }
  projects[idx] = validation.project;
  saveProjects(projects);
  res.json({ project: validation.project, message: "Project updated successfully." });
});
app.delete("/api/admin/projects/:projectId", requireAdmin, (req, res) => {
  const projectId = cleanString(req.params.projectId, 30);
  const projects = loadProjects();
  const next = projects.filter((p) => p.project_id !== projectId);
  if (next.length === projects.length) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  saveProjects(next);
  res.json({ message: `Deleted project ${projectId}.`, total: next.length });
});
app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});
async function startServer() {
  const port = Number(process.env.PORT) || 3e3;
  const distDir = path2.resolve(__dirname, "dist");
  const isProd = process.env.NODE_ENV === "production" && fs2.existsSync(distDir);
  if (isProd) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(port, "0.0.0.0", () => {
    console.log(`AI Final Year Project Selector server listening on http://localhost:${port}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
