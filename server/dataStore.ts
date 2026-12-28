import fs from 'fs';
import path from 'path';
import {
  ProjectRecord,
  RecommendationHistoryEntry,
  StudentProfile,
} from '../src/types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');

export interface StoredStudent extends StudentProfile {
  password_hash: string;
}

export interface StoredAdminConfig {
  claimed: boolean;
  email: string;
  password_hash: string;
  claimed_at: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function resolveSafePath(filename: string): string {
  const safeName = path.basename(filename);
  const full = path.resolve(DATA_DIR, safeName);
  if (!full.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path.');
  }
  return full;
}

function readJsonFile<T>(filename: string, fallback: T): T {
  ensureDataDir();
  const filePath = resolveSafePath(filename);
  try {
    if (!fs.existsSync(filePath)) {
      writeJsonFile(filename, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Failed reading ${filename}:`, err);
    return fallback;
  }
}

function writeJsonFile<T>(filename: string, data: T): void {
  ensureDataDir();
  const filePath = resolveSafePath(filename);
  const serialized = JSON.stringify(data, null, 2);
  const tempPath = `${filePath}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tempPath, serialized, 'utf-8');
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    } catch {
      // ignore cleanup error
    }
    // Fallback to direct write if atomic rename is disallowed by the filesystem
    fs.writeFileSync(filePath, serialized, 'utf-8');
    console.warn(`Atomic rename fallback used for ${filename}:`, err);
  }
}

export function loadProjects(): ProjectRecord[] {
  return readJsonFile<ProjectRecord[]>('projects.json', []);
}

export function saveProjects(projects: ProjectRecord[]): void {
  writeJsonFile('projects.json', projects);
}

export function loadStudents(): StoredStudent[] {
  return readJsonFile<StoredStudent[]>('students.json', []);
}

export function saveStudents(students: StoredStudent[]): void {
  writeJsonFile('students.json', students);
}

export function loadRecommendationHistory(): RecommendationHistoryEntry[] {
  return readJsonFile<RecommendationHistoryEntry[]>('recommendations.json', []);
}

export function saveRecommendationHistory(entries: RecommendationHistoryEntry[]): void {
  writeJsonFile('recommendations.json', entries);
}

export function loadAdminConfig(): StoredAdminConfig | null {
  ensureDataDir();
  const filePath = resolveSafePath('admin_config.json');
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return null;
    return JSON.parse(raw) as StoredAdminConfig;
  } catch {
    return null;
  }
}

export function saveAdminConfig(config: StoredAdminConfig): void {
  writeJsonFile('admin_config.json', config);
}

export function stripPassword(student: StoredStudent): StudentProfile {
  const { password_hash: _ignored, ...safe } = student;
  return safe;
}
