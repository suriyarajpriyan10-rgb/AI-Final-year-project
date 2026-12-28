import {
  AnalyticsSummary,
  ProjectRecord,
  RecommendationHistoryEntry,
} from '../src/types.js';

export function buildAnalyticsSummary(
  projects: ProjectRecord[],
  studentCount: number,
  history: RecommendationHistoryEntry[]
): AnalyticsSummary {
  const totalProjects = projects.length;
  const domainMap = new Map<string, number>();
  const diffMap = new Map<string, number>();
  const durationMap = new Map<string, number>();
  const techMap = new Map<string, number>();
  const langMap = new Map<string, number>();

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

  const domain_distribution = Array.from(domainMap.entries())
    .map(([name, count]) => ({
      name,
      count,
      percentage: totalProjects > 0 ? Math.round((count / totalProjects) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const diffOrder = ['Beginner', 'Intermediate', 'Advanced'];
  const difficulty_distribution = diffOrder
    .filter((d) => diffMap.has(d))
    .map((name) => {
      const count = diffMap.get(name) ?? 0;
      return {
        name,
        count,
        percentage: totalProjects > 0 ? Math.round((count / totalProjects) * 1000) / 10 : 0,
      };
    });

  const duration_distribution = Array.from(durationMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const top_technologies = Array.from(techMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const top_languages = Array.from(langMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Clearly labeled illustrative academic adoption trend (not real-world market statistics)
  const yearly_trend_sample = [
    { year: '2022', 'AI & ML': 22, 'Data Science': 18, Cybersecurity: 12, 'Web & Cloud': 26, 'IoT & Robotics': 14 },
    { year: '2023', 'AI & ML': 31, 'Data Science': 24, Cybersecurity: 16, 'Web & Cloud': 28, 'IoT & Robotics': 17 },
    { year: '2024', 'AI & ML': 44, 'Data Science': 29, Cybersecurity: 21, 'Web & Cloud': 30, 'IoT & Robotics': 21 },
    { year: '2025', 'AI & ML': 58, 'Data Science': 35, Cybersecurity: 27, 'Web & Cloud': 33, 'IoT & Robotics': 25 },
    { year: '2026', 'AI & ML': 69, 'Data Science': 41, Cybersecurity: 32, 'Web & Cloud': 36, 'IoT & Robotics': 29 },
  ];

  return {
    is_sample_data: true,
    disclaimer:
      'Domain, technology, difficulty, and duration counts reflect the live projects.json dataset. The multi-year adoption trend chart uses clearly labeled illustrative sample data for academic demonstration, not real-world market statistics.',
    totals: {
      projects: totalProjects,
      students: studentCount,
      recommendation_requests: history.length,
      domains: domainMap.size,
    },
    domain_distribution,
    difficulty_distribution,
    duration_distribution,
    top_technologies,
    top_languages,
    yearly_trend_sample,
  };
}
