import React, { useEffect, useState } from 'react';
import { Compass, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { ProjectRecord, RecommendedProject } from '../types';

export const ComparisonPage: React.FC = () => {
  const { compareIds, removeCompare, clearCompare, toggleCompare, navigate, studentToken } = useApp();
  const [compared, setCompared] = useState<RecommendedProject[]>([]);
  const [allProjects, setAllProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<{ projects: ProjectRecord[] }>('/api/projects')
      .then((res) => setAllProjects(res.projects || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (compareIds.length === 0) {
      setCompared([]);
      return;
    }
    setLoading(true);
    apiRequest<{ projects: RecommendedProject[] }>(
      '/api/projects/compare',
      { method: 'POST', body: JSON.stringify({ project_ids: compareIds }) },
      studentToken
    )
      .then((res) => setCompared(res.projects || []))
      .catch(() => setCompared([]))
      .finally(() => setLoading(false));
  }, [compareIds, studentToken]);

  const rows: Array<{
    label: string;
    render: (p: RecommendedProject) => React.ReactNode;
  }> = [
    {
      label: 'Match Percentage',
      render: (p) => (
        <span className="font-mono text-lg font-bold text-[#2563EB] tabular-nums">
          {p.match_score}%
        </span>
      ),
    },
    { label: 'Domain', render: (p) => <span className="font-medium text-[#101828]">{p.domain}</span> },
    { label: 'Difficulty', render: (p) => <span>{p.difficulty}</span> },
    { label: 'Duration', render: (p) => <span className="tabular-nums">{p.duration}</span> },
    { label: 'Application Area', render: (p) => <span>{p.application_area}</span> },
    {
      label: 'Required Skills',
      render: (p) => <span className="text-slate-600">{p.required_skills.join(', ')}</span>,
    },
    {
      label: 'Programming Languages',
      render: (p) => <span className="text-slate-700">{p.programming_languages.join(', ')}</span>,
    },
    {
      label: 'Technology Stack',
      render: (p) => <span className="text-slate-600">{p.technologies.join(', ')}</span>,
    },
    {
      label: 'Skills You Match',
      render: (p) => (
        <span className="text-emerald-700 font-medium">
          {p.explanation.matching_skills.length > 0
            ? p.explanation.matching_skills.join(', ')
            : 'Semantic overlap only'}
        </span>
      ),
    },
    {
      label: 'Skills to Learn',
      render: (p) => (
        <span className="text-amber-700">
          {p.explanation.skills_to_learn.length > 0
            ? p.explanation.skills_to_learn.slice(0, 5).join(', ')
            : 'Ready'}
        </span>
      ),
    },
    {
      label: 'Career Relevance',
      render: (p) => <span className="text-slate-600">{p.career_relevance.join(', ')}</span>,
    },
    {
      label: 'Weighted Score Breakdown',
      render: (p) => (
        <div className="space-y-1 text-xs font-mono text-slate-600 tabular-nums">
          <div>Interests: {p.score_breakdown.description_interest}%</div>
          <div>Skills: {p.score_breakdown.technical_skills}%</div>
          <div>Domain: {p.score_breakdown.domain_match}%</div>
          <div>Tech: {p.score_breakdown.technology_match}%</div>
          <div>Career: {p.score_breakdown.career_goal}%</div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-[#101828]">Project Comparison</h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare up to three recommended final-year projects side by side across difficulty, stack, duration, and match score.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {compareIds.length < 3 && allProjects.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  toggleCompare(e.target.value);
                  e.target.value = '';
                }
              }}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white max-w-[240px]"
            >
              <option value="">+ Add project to compare...</option>
              {allProjects
                .filter((p) => !compareIds.includes(p.project_id))
                .map((p) => (
                  <option key={p.project_id} value={p.project_id}>
                    {p.project_id} — {p.title}
                  </option>
                ))}
            </select>
          )}
          {compareIds.length > 0 && (
            <button
              onClick={clearCompare}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 bg-white border border-slate-300 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {compared.length === 0 && !loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Compass className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#101828]">No projects selected for comparison</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Add up to three projects from the dropdown above or click “Add to Compare” on any card in the Recommendations page.
          </p>
          <button
            onClick={() => navigate('recommendations')}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            Browse Recommendations
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                <th className="p-4 text-left text-xs font-semibold text-slate-500 w-48 align-top">
                  Attribute
                </th>
                {compared.map((proj) => (
                  <th key={proj.project_id} className="p-4 text-left align-top border-l border-slate-200">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-slate-500">{proj.project_id}</span>
                        <button
                          onClick={() => navigate('details', proj.project_id)}
                          className="block mt-1 text-sm font-semibold text-[#101828] hover:text-[#2563EB] text-left cursor-pointer leading-snug"
                        >
                          {proj.title}
                        </button>
                      </div>
                      <button
                        onClick={() => removeCompare(proj.project_id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer shrink-0"
                        aria-label={`Remove ${proj.title}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="p-4 text-xs font-semibold text-slate-600 bg-[#F8FAFC]/60 align-top">
                    {row.label}
                  </td>
                  {compared.map((proj) => (
                    <td
                      key={`${row.label}-${proj.project_id}`}
                      className="p-4 border-l border-slate-200 align-top leading-relaxed"
                    >
                      {row.render(proj)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
