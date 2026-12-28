export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ProjectRecord {
  project_id: string;
  title: string;
  description: string;
  domain: string;
  required_skills: string[];
  programming_languages: string[];
  technologies: string[];
  difficulty: DifficultyLevel;
  duration: string;
  application_area: string;
  keywords: string[];
  career_relevance: string[];
}

export interface StudentProfile {
  student_id: string;
  full_name: string;
  email: string;
  college_name: string;
  department: string;
  year_of_study: string;
  academic_interests: string[];
  technical_skills: string[];
  programming_languages: string[];
  preferred_domain: string;
  preferred_difficulty: string;
  preferred_project_type: string;
  preferred_technologies: string[];
  career_goal: string;
  selected_project_ids: string[];
  role: 'student' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface ScoreBreakdown {
  description_interest: number;
  technical_skills: number;
  domain_match: number;
  technology_match: number;
  career_goal: number;
}

export interface RecommendationExplanation {
  summary: string;
  matching_skills: string[];
  matching_technologies: string[];
  matching_interests: string[];
  matching_languages: string[];
  domain_matched: boolean;
  skills_to_learn: string[];
  career_alignment: string;
}

export interface RecommendedProject extends ProjectRecord {
  match_score: number;
  rank: number;
  score_breakdown: ScoreBreakdown;
  explanation: RecommendationExplanation;
}

export interface RecommendationHistoryEntry {
  request_id: string;
  student_id: string;
  generated_at: string;
  top_n: number;
  filters_applied: RecommendationFilters;
  top_domain: string;
  average_score: number;
  recommendations: Array<{
    project_id: string;
    title: string;
    domain: string;
    match_score: number;
  }>;
}

export interface RecommendationFilters {
  domain?: string;
  difficulty?: string;
  technology?: string;
  language?: string;
  duration?: string;
  min_score?: number;
  search?: string;
  top_n?: number;
}

export interface AnalyticsSummary {
  is_sample_data: boolean;
  disclaimer: string;
  totals: {
    projects: number;
    students: number;
    recommendation_requests: number;
    domains: number;
  };
  domain_distribution: Array<{ name: string; count: number; percentage: number }>;
  difficulty_distribution: Array<{ name: string; count: number; percentage: number }>;
  duration_distribution: Array<{ name: string; count: number }>;
  top_technologies: Array<{ name: string; count: number }>;
  top_languages: Array<{ name: string; count: number }>;
  yearly_trend_sample: Array<{
    year: string;
    'AI & ML': number;
    'Data Science': number;
    'Cybersecurity': number;
    'Web & Cloud': number;
    'IoT & Robotics': number;
  }>;
}

export const PROJECT_DOMAINS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Web Development',
  'Internet of Things',
  'Cloud Computing',
  'Blockchain',
  'Healthcare Technology',
  'Agriculture Technology',
  'Educational Technology',
  'Robotics',
  'Computer Vision',
  'Natural Language Processing',
  'Software Engineering',
] as const;

export const DIFFICULTY_LEVELS: DifficultyLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const DURATION_OPTIONS = [
  '3 Months',
  '4 Months',
  '5 Months',
  '6 Months',
] as const;
