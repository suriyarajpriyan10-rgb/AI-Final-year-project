import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildAnalyticsSummary } from './server/analyticsService.js';
import {
  AuthedRequest,
  constantTimeEqual,
  hashPassword,
  issueToken,
  optionalAuth,
  requireAdmin,
  requireAuth,
  verifyPassword,
} from './server/auth.js';
import {
  loadAdminConfig,
  loadProjects,
  loadRecommendationHistory,
  loadStudents,
  saveAdminConfig,
  saveProjects,
  saveRecommendationHistory,
  saveStudents,
  StoredStudent,
  stripPassword,
} from './server/dataStore.js';
import { generateRecommendations } from './server/recommendationEngine.js';
import {
  DifficultyLevel,
  ProjectRecord,
  RecommendationFilters,
  StudentProfile,
} from './src/types.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Basic input sanitation helpers
function cleanString(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems = 30): string[] {
  if (Array.isArray(value)) {
    return Array.from(
      new Set(
        value
          .map((v) => (typeof v === 'string' ? v.trim().slice(0, 80) : ''))
          .filter(Boolean)
      )
    ).slice(0, maxItems);
  }
  if (typeof value === 'string') {
    return Array.from(
      new Set(
        value
          .split(',')
          .map((v) => v.trim().slice(0, 80))
          .filter(Boolean)
      )
    ).slice(0, maxItems);
  }
  return [];
}

function csvEscape(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  // Neutralize formula injection characters for spreadsheet export safety
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buildGuestSampleProfile(): StudentProfile {
  return {
    student_id: 'SAMPLE-PREVIEW',
    full_name: 'Suriya Priyan',
    email: 'guest@preview.local',
    college_name: 'Data Alcott Institute of Technology',
    department: 'Computer Science & Data Science',
    year_of_study: 'Final Year (4th Year)',
    academic_interests: [
      'Natural Language Processing',
      'Healthcare Prediction',
      'Recommendation Systems',
      'Explainable AI',
    ],
    technical_skills: [
      'Python',
      'Machine Learning',
      'NLP',
      'TF-IDF',
      'Pandas',
      'Data Preprocessing',
    ],
    programming_languages: ['Python', 'JavaScript', 'SQL'],
    preferred_domain: 'Artificial Intelligence',
    preferred_difficulty: 'Intermediate',
    preferred_project_type: 'Research & Full-Stack Web App',
    preferred_technologies: ['Scikit-learn', 'NLTK', 'Flask', 'React', 'Pandas'],
    career_goal: 'AI/ML Engineer and Data Scientist',
    selected_project_ids: [],
    role: 'student',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function validateProjectPayload(body: Record<string, unknown>, existingId?: string): {
  valid: boolean;
  error?: string;
  project?: ProjectRecord;
} {
  const title = cleanString(body.title, 180);
  const description = cleanString(body.description, 1200);
  const domain = cleanString(body.domain, 80);
  const difficulty = cleanString(body.difficulty, 30) as DifficultyLevel;
  const duration = cleanString(body.duration, 40);
  const application_area = cleanString(body.application_area, 120);
  const required_skills = cleanStringArray(body.required_skills);
  const programming_languages = cleanStringArray(body.programming_languages);
  const technologies = cleanStringArray(body.technologies);
  const keywords = cleanStringArray(body.keywords);
  const career_relevance = cleanStringArray(body.career_relevance);

  if (!title || title.length < 4) return { valid: false, error: 'Project title must be at least 4 characters.' };
  if (!description || description.length < 20) return { valid: false, error: 'Project description must be at least 20 characters.' };
  if (!domain) return { valid: false, error: 'Project domain is required.' };
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
    return { valid: false, error: 'Difficulty must be Beginner, Intermediate, or Advanced.' };
  }
  if (!duration) return { valid: false, error: 'Project duration is required.' };
  if (required_skills.length === 0) return { valid: false, error: 'At least one required skill is needed.' };
  if (programming_languages.length === 0) return { valid: false, error: 'At least one programming language is needed.' };
  if (technologies.length === 0) return { valid: false, error: 'At least one technology is needed.' };

  const project_id = existingId || cleanString(body.project_id, 30).toUpperCase();
  if (!project_id) return { valid: false, error: 'Project ID is required.' };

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
      career_relevance: career_relevance.length > 0 ? career_relevance : [`${domain} Specialist`],
    },
  };
}

// ---------- HEALTH ----------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// ---------- AUTHENTICATION ----------
app.post('/api/register', (req: Request, res: Response) => {
  try {
    const full_name = cleanString(req.body?.full_name, 120);
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!full_name || full_name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const students = loadStudents();
    if (students.some((s) => s.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const nextNum = students.length + 1;
    const student: StoredStudent = {
      student_id: `STU-${String(nextNum).padStart(4, '0')}`,
      full_name,
      email,
      password_hash: hashPassword(password),
      college_name: cleanString(req.body?.college_name, 160),
      department: cleanString(req.body?.department, 120) || 'Computer Science',
      year_of_study: cleanString(req.body?.year_of_study, 60) || 'Final Year (4th Year)',
      academic_interests: cleanStringArray(req.body?.academic_interests),
      technical_skills: cleanStringArray(req.body?.technical_skills),
      programming_languages: cleanStringArray(req.body?.programming_languages),
      preferred_domain: cleanString(req.body?.preferred_domain, 80) || 'Artificial Intelligence',
      preferred_difficulty: cleanString(req.body?.preferred_difficulty, 40) || 'Intermediate',
      preferred_project_type: cleanString(req.body?.preferred_project_type, 80) || 'Web Application',
      preferred_technologies: cleanStringArray(req.body?.preferred_technologies),
      career_goal: cleanString(req.body?.career_goal, 200),
      selected_project_ids: [],
      role: 'student',
      created_at: now,
      updated_at: now,
    };

    students.push(student);
    saveStudents(students);

    const token = issueToken({
      sub: student.student_id,
      email: student.email,
      role: 'student',
      name: student.full_name,
    });

    res.status(201).json({
      token,
      user: stripPassword(student),
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
});

app.post('/api/login', (req: Request, res: Response) => {
  try {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const students = loadStudents();
    const student = students.find((s) => s.email === email);
    if (!student || !verifyPassword(password, student.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = issueToken({
      sub: student.student_id,
      email: student.email,
      role: student.role || 'student',
      name: student.full_name,
    });

    res.json({
      token,
      user: stripPassword(student),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in.' });
  }
});

app.post('/api/logout', (_req: Request, res: Response) => {
  res.json({ message: 'Signed out successfully.' });
});

// ---------- ADMIN AUTHENTICATION (First-run claim OR env ADMIN_PASSCODE) ----------
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const stored = loadAdminConfig();
  res.json({
    env_configured: envConfigured,
    claimed: envConfigured || Boolean(stored?.claimed),
    admin_email: envConfigured ? 'Environment Passcode' : stored?.email || null,
  });
});

app.post('/api/admin/setup', (req: Request, res: Response) => {
  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin access is managed by server environment configuration.' });
      return;
    }

    const existing = loadAdminConfig();
    if (existing?.claimed) {
      res.status(409).json({ error: 'Admin credentials have already been claimed. Please sign in.' });
      return;
    }

    const email = cleanString(req.body?.email, 160).toLowerCase() || 'admin@local';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid admin email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }

    const config = {
      claimed: true,
      email,
      password_hash: hashPassword(password),
      claimed_at: new Date().toISOString(),
    };
    saveAdminConfig(config);

    const token = issueToken({
      sub: 'ADMIN-001',
      email,
      role: 'admin',
      name: 'Administrator',
    });

    res.status(201).json({
      token,
      admin: { email, role: 'admin' },
    });
  } catch (err) {
    console.error('Admin setup error:', err);
    res.status(500).json({ error: 'Unable to complete admin setup.' });
  }
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  try {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password or passcode is required.' });
      return;
    }

    // 1. Env override always takes precedence
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!constantTimeEqual(password, envPasscode)) {
        res.status(401).json({ error: 'Invalid administrator passcode.' });
        return;
      }
      const token = issueToken({
        sub: 'ADMIN-001',
        email: email || 'admin@system',
        role: 'admin',
        name: 'Administrator',
      });
      res.json({ token, admin: { email: email || 'admin@system', role: 'admin' } });
      return;
    }

    // 2. Claimed first-run admin hash
    const stored = loadAdminConfig();
    if (!stored?.claimed) {
      res.status(404).json({ error: 'Admin account not initialized yet. Please complete first-run setup.' });
      return;
    }
    if (email && email !== stored.email) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    if (!verifyPassword(password, stored.password_hash)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = issueToken({
      sub: 'ADMIN-001',
      email: stored.email,
      role: 'admin',
      name: 'Administrator',
    });
    res.json({ token, admin: { email: stored.email, role: 'admin' } });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Unable to sign in as administrator.' });
  }
});

// ---------- STUDENT PROFILE ----------
app.get('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.auth?.role === 'admin') {
    res.json({
      profile: {
        student_id: 'ADMIN-001',
        full_name: 'Administrator',
        email: req.auth.email,
        role: 'admin',
      },
    });
    return;
  }

  const students = loadStudents();
  const student = students.find((s) => s.student_id === req.auth?.sub);
  if (!student) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }
  res.json({ profile: stripPassword(student) });
});

app.put('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  try {
    if (req.auth?.role === 'admin') {
      res.status(403).json({ error: 'Use a student account to update a student profile.' });
      return;
    }
    const students = loadStudents();
    const index = students.findIndex((s) => s.student_id === req.auth?.sub);
    if (index === -1) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }

    const existing = students[index];
    const updated: StoredStudent = {
      ...existing,
      full_name: cleanString(req.body?.full_name, 120) || existing.full_name,
      college_name: req.body?.college_name !== undefined ? cleanString(req.body.college_name, 160) : existing.college_name,
      department: req.body?.department !== undefined ? cleanString(req.body.department, 120) : existing.department,
      year_of_study: req.body?.year_of_study !== undefined ? cleanString(req.body.year_of_study, 60) : existing.year_of_study,
      academic_interests: req.body?.academic_interests !== undefined ? cleanStringArray(req.body.academic_interests) : existing.academic_interests,
      technical_skills: req.body?.technical_skills !== undefined ? cleanStringArray(req.body.technical_skills) : existing.technical_skills,
      programming_languages: req.body?.programming_languages !== undefined ? cleanStringArray(req.body.programming_languages) : existing.programming_languages,
      preferred_domain: req.body?.preferred_domain !== undefined ? cleanString(req.body.preferred_domain, 80) : existing.preferred_domain,
      preferred_difficulty: req.body?.preferred_difficulty !== undefined ? cleanString(req.body.preferred_difficulty, 40) : existing.preferred_difficulty,
      preferred_project_type: req.body?.preferred_project_type !== undefined ? cleanString(req.body.preferred_project_type, 80) : existing.preferred_project_type,
      preferred_technologies: req.body?.preferred_technologies !== undefined ? cleanStringArray(req.body.preferred_technologies) : existing.preferred_technologies,
      career_goal: req.body?.career_goal !== undefined ? cleanString(req.body.career_goal, 200) : existing.career_goal,
      selected_project_ids: req.body?.selected_project_ids !== undefined ? cleanStringArray(req.body.selected_project_ids, 50) : existing.selected_project_ids,
      updated_at: new Date().toISOString(),
    };

    students[index] = updated;
    saveStudents(students);

    res.json({ profile: stripPassword(updated), message: 'Profile updated successfully.' });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// Toggle selected (already chosen) project so recommendation engine excludes it
app.post('/api/profile/select-project', requireAuth, (req: AuthedRequest, res: Response) => {
  const projectId = cleanString(req.body?.project_id, 30);
  if (!projectId) {
    res.status(400).json({ error: 'Project ID is required.' });
    return;
  }
  const projects = loadProjects();
  if (!projects.some((p) => p.project_id === projectId)) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const students = loadStudents();
  const idx = students.findIndex((s) => s.student_id === req.auth?.sub);
  if (idx === -1) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }

  const current = new Set(students[idx].selected_project_ids || []);
  let selected: boolean;
  if (current.has(projectId)) {
    current.delete(projectId);
    selected = false;
  } else {
    current.add(projectId);
    selected = true;
  }
  students[idx].selected_project_ids = Array.from(current);
  students[idx].updated_at = new Date().toISOString();
  saveStudents(students);

  res.json({
    selected,
    selected_project_ids: students[idx].selected_project_ids,
  });
});

// ---------- PROJECTS ----------
app.get('/api/projects', (req: Request, res: Response) => {
  let projects = loadProjects();

  const search = cleanString(req.query.search, 120).toLowerCase();
  const domain = cleanString(req.query.domain, 80);
  const difficulty = cleanString(req.query.difficulty, 30);
  const technology = cleanString(req.query.technology, 80).toLowerCase();
  const language = cleanString(req.query.language, 60).toLowerCase();
  const duration = cleanString(req.query.duration, 40);

  if (domain && domain !== 'All') {
    projects = projects.filter((p) => p.domain === domain);
  }
  if (difficulty && difficulty !== 'All') {
    projects = projects.filter((p) => p.difficulty === difficulty);
  }
  if (duration && duration !== 'All') {
    projects = projects.filter((p) => p.duration === duration);
  }
  if (technology && technology !== 'all') {
    projects = projects.filter((p) => p.technologies.some((t) => t.toLowerCase() === technology));
  }
  if (language && language !== 'all') {
    projects = projects.filter((p) => p.programming_languages.some((l) => l.toLowerCase() === language));
  }
  if (search) {
    projects = projects.filter(
      (p) =>
        p.title.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        p.domain.toLowerCase().includes(search) ||
        p.project_id.toLowerCase().includes(search) ||
        p.technologies.some((t) => t.toLowerCase().includes(search)) ||
        p.required_skills.some((s) => s.toLowerCase().includes(search))
    );
  }

  // Unique facet lists from full dataset for filter dropdowns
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
      durations: allDurations,
    },
  });
});

app.get('/api/projects/:projectId', optionalAuth, (req: AuthedRequest, res: Response) => {
  const projectId = cleanString(req.params.projectId, 30);
  const projects = loadProjects();
  const project = projects.find((p) => p.project_id === projectId);
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  // Compute real live match breakdown against authenticated student or sample preview
  let student: StudentProfile | null = null;
  if (req.auth && req.auth.role === 'student') {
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
    using_sample_profile: !student,
  });
});

// ---------- RECOMMENDATIONS ----------
function resolveActiveProfile(req: AuthedRequest, overrideProfile?: Partial<StudentProfile>): {
  profile: StudentProfile;
  isGuest: boolean;
} {
  if (req.auth && req.auth.role === 'student') {
    const found = loadStudents().find((s) => s.student_id === req.auth?.sub);
    if (found) {
      return { profile: stripPassword(found), isGuest: false };
    }
  }
  const sample = buildGuestSampleProfile();
  if (overrideProfile && typeof overrideProfile === 'object') {
    return {
      profile: {
        ...sample,
        academic_interests:
          overrideProfile.academic_interests !== undefined
            ? cleanStringArray(overrideProfile.academic_interests)
            : sample.academic_interests,
        technical_skills:
          overrideProfile.technical_skills !== undefined
            ? cleanStringArray(overrideProfile.technical_skills)
            : sample.technical_skills,
        programming_languages:
          overrideProfile.programming_languages !== undefined
            ? cleanStringArray(overrideProfile.programming_languages)
            : sample.programming_languages,
        preferred_domain:
          overrideProfile.preferred_domain !== undefined
            ? cleanString(overrideProfile.preferred_domain, 80)
            : sample.preferred_domain,
        preferred_difficulty:
          overrideProfile.preferred_difficulty !== undefined
            ? cleanString(overrideProfile.preferred_difficulty, 40)
            : sample.preferred_difficulty,
        preferred_technologies:
          overrideProfile.preferred_technologies !== undefined
            ? cleanStringArray(overrideProfile.preferred_technologies)
            : sample.preferred_technologies,
        career_goal:
          overrideProfile.career_goal !== undefined
            ? cleanString(overrideProfile.career_goal, 200)
            : sample.career_goal,
      },
      isGuest: true,
    };
  }
  return { profile: sample, isGuest: true };
}

function parseFilters(source: Record<string, unknown>): RecommendationFilters {
  const minRaw = Number(source.min_score);
  const topNRaw = Number(source.top_n);
  return {
    domain: cleanString(source.domain, 80) || 'All',
    difficulty: cleanString(source.difficulty, 30) || 'All',
    technology: cleanString(source.technology, 80) || 'All',
    language: cleanString(source.language, 60) || 'All',
    duration: cleanString(source.duration, 40) || 'All',
    search: cleanString(source.search, 120),
    min_score: Number.isFinite(minRaw) && minRaw > 0 ? Math.min(100, minRaw) : 0,
    top_n: Number.isFinite(topNRaw) && topNRaw >= 1 ? Math.min(150, Math.round(topNRaw)) : 10,
  };
}

app.get('/api/recommendations', optionalAuth, (req: AuthedRequest, res: Response) => {
  try {
    const projects = loadProjects();
    const { profile, isGuest } = resolveActiveProfile(req);
    const filters = parseFilters(req.query as Record<string, unknown>);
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
        selected_project_ids: profile.selected_project_ids,
      },
      total: recommendations.length,
      recommendations,
    });
  } catch (err) {
    console.error('Get recommendations error:', err);
    res.status(500).json({ error: 'Unable to compute recommendations.' });
  }
});

app.post('/api/recommendations/generate', optionalAuth, (req: AuthedRequest, res: Response) => {
  try {
    const projects = loadProjects();
    const { profile, isGuest } = resolveActiveProfile(
      req,
      req.body?.profile as Partial<StudentProfile> | undefined
    );
    const filters = parseFilters((req.body?.filters || req.body || {}) as Record<string, unknown>);
    const recommendations = generateRecommendations(profile, projects, filters);

    // Record recommendation request in history JSON
    const history = loadRecommendationHistory();
    const avgScore =
      recommendations.length > 0
        ? Math.round(recommendations.reduce((sum, r) => sum + r.match_score, 0) / recommendations.length)
        : 0;
    const domainCounts = new Map<string, number>();
    for (const r of recommendations) {
      domainCounts.set(r.domain, (domainCounts.get(r.domain) ?? 0) + 1);
    }
    const topDomain =
      Array.from(domainCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      profile.preferred_domain ||
      'None';

    history.unshift({
      request_id: `REC-${Date.now()}`,
      student_id: profile.student_id,
      generated_at: new Date().toISOString(),
      top_n: filters.top_n || 10,
      filters_applied: filters,
      top_domain: topDomain,
      average_score: avgScore,
      recommendations: recommendations.slice(0, 10).map((r) => ({
        project_id: r.project_id,
        title: r.title,
        domain: r.domain,
        match_score: r.match_score,
      })),
    });
    // Retain latest 200 history entries
    saveRecommendationHistory(history.slice(0, 200));

    res.json({
      using_sample_profile: isGuest,
      total: recommendations.length,
      average_score: avgScore,
      top_domain: topDomain,
      recommendations,
    });
  } catch (err) {
    console.error('Generate recommendations error:', err);
    res.status(500).json({ error: 'Unable to generate recommendations.' });
  }
});

app.get('/api/recommendations/history', requireAuth, (req: AuthedRequest, res: Response) => {
  const history = loadRecommendationHistory();
  const filtered =
    req.auth?.role === 'admin'
      ? history
      : history.filter((h) => h.student_id === req.auth?.sub);
  res.json({ history: filtered.slice(0, 20) });
});

// ---------- PROJECT COMPARISON ----------
app.post('/api/projects/compare', optionalAuth, (req: AuthedRequest, res: Response) => {
  const ids = cleanStringArray(req.body?.project_ids, 3);
  if (ids.length === 0) {
    res.status(400).json({ error: 'Select between 1 and 3 projects to compare.' });
    return;
  }

  const projects = loadProjects();
  const { profile, isGuest } = resolveActiveProfile(req);
  const scored = generateRecommendations(
    { ...profile, selected_project_ids: [] },
    projects,
    { top_n: projects.length }
  );
  const compared = ids
    .map((id) => scored.find((p) => p.project_id === id))
    .filter(Boolean);

  if (compared.length === 0) {
    res.status(404).json({ error: 'None of the requested projects were found.' });
    return;
  }

  res.json({
    using_sample_profile: isGuest,
    projects: compared,
  });
});

// ---------- ANALYTICS ----------
app.get('/api/analytics', (_req: Request, res: Response) => {
  const projects = loadProjects();
  const students = loadStudents();
  const history = loadRecommendationHistory();
  res.json(buildAnalyticsSummary(projects, students.length, history));
});

// ---------- EXPORTS ----------
app.get('/api/export/csv', optionalAuth, (req: AuthedRequest, res: Response) => {
  const projects = loadProjects();
  const { profile } = resolveActiveProfile(req);
  const filters = parseFilters(req.query as Record<string, unknown>);
  const recommendations = generateRecommendations(profile, projects, filters);

  const headers = [
    'Rank',
    'Project ID',
    'Title',
    'Domain',
    'Difficulty',
    'Duration',
    'Match Score (%)',
    'Description/Interest Score (%)',
    'Skills Score (%)',
    'Domain Score (%)',
    'Technology Score (%)',
    'Career Score (%)',
    'Matching Skills',
    'Matching Technologies',
    'Skills To Learn',
    'Recommendation Explanation',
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
    r.explanation.matching_skills.join('; '),
    r.explanation.matching_technologies.join('; '),
    r.explanation.skills_to_learn.join('; '),
    r.explanation.summary,
  ]);

  const metaLines = [
    ['AI Final Year Project Selector - Recommendations Export'].map(csvEscape).join(','),
    ['Student Name', profile.full_name, 'Preferred Domain', profile.preferred_domain].map(csvEscape).join(','),
    ['Generated At', new Date().toISOString(), 'Total Exported', recommendations.length].map(csvEscape).join(','),
    '',
  ];

  const csvBody = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="project-recommendations-${profile.student_id.toLowerCase()}.csv"`
  );
  res.send([...metaLines, csvBody].join('\n'));
});

// Structured JSON payload for PDF generation (also satisfies /api/export/pdf endpoint)
app.get('/api/export/pdf', optionalAuth, (req: AuthedRequest, res: Response) => {
  const projects = loadProjects();
  const { profile, isGuest } = resolveActiveProfile(req);
  const filters = parseFilters(req.query as Record<string, unknown>);
  const recommendations = generateRecommendations(profile, projects, filters);

  res.json({
    title: 'AI Final Year Project Selector — Recommendation Report',
    project_meta: {
      project_id: 'AI-PR-001',
      organization: 'Data Alcott Systems',
      author: 'Suriya Priyan (DAS017656)',
    },
    generated_at: new Date().toISOString(),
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
      academic_interests: profile.academic_interests,
    },
    recommendations,
  });
});

// ---------- ADMIN CRUD ----------
app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const projects = loadProjects();
  const students = loadStudents().map(stripPassword);
  const history = loadRecommendationHistory();
  const analytics = buildAnalyticsSummary(projects, students.length, history);

  res.json({
    analytics,
    students,
    recent_requests: history.slice(0, 15),
    projects,
  });
});

app.post('/api/admin/projects', requireAdmin, (req: AuthedRequest, res: Response) => {
  const projects = loadProjects();
  const validation = validateProjectPayload((req.body || {}) as Record<string, unknown>);
  if (!validation.valid || !validation.project) {
    res.status(400).json({ error: validation.error });
    return;
  }

  if (projects.some((p) => p.project_id === validation.project!.project_id)) {
    res.status(409).json({ error: `Project ID ${validation.project.project_id} already exists.` });
    return;
  }

  projects.push(validation.project);
  saveProjects(projects);
  res.status(201).json({ project: validation.project, message: 'Project added successfully.' });
});

app.put('/api/admin/projects/:projectId', requireAdmin, (req: AuthedRequest, res: Response) => {
  const projectId = cleanString(req.params.projectId, 30);
  const projects = loadProjects();
  const idx = projects.findIndex((p) => p.project_id === projectId);
  if (idx === -1) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const validation = validateProjectPayload((req.body || {}) as Record<string, unknown>, projectId);
  if (!validation.valid || !validation.project) {
    res.status(400).json({ error: validation.error });
    return;
  }

  projects[idx] = validation.project;
  saveProjects(projects);
  res.json({ project: validation.project, message: 'Project updated successfully.' });
});

app.delete('/api/admin/projects/:projectId', requireAdmin, (req: AuthedRequest, res: Response) => {
  const projectId = cleanString(req.params.projectId, 30);
  const projects = loadProjects();
  const next = projects.filter((p) => p.project_id !== projectId);
  if (next.length === projects.length) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  saveProjects(next);
  res.json({ message: `Deleted project ${projectId}.`, total: next.length });
});

// Unknown API routes return clean JSON 404
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global Express error handler keeps API responses valid JSON
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON payload.' });
    return;
  }
  console.error('Unhandled API error:', err);
  res.status(err?.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
    error: 'An unexpected server error occurred. Please try again.',
  });
});

// ---------- VITE / STATIC HOSTING ----------
async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AI Final Year Project Selector server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
