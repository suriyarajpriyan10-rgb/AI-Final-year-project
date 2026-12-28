import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, GitCompare } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { ProjectRecord, RecommendedProject, StudentProfile } from '../types';

export const ProjectDetailsPage: React.FC = () => {
  const {
    selectedProjectId,
    navigate,
    studentToken,
    student,
    updateStudentState,
    compareIds,
    toggleCompare,
    showToast,
  } = useApp();

  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [match, setMatch] = useState<RecommendedProject | null>(null);
  const [usingSample, setUsingSample] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedProjectId) {
      navigate('recommendations');
      return;
    }
    setLoading(true);
    setError(null);
    apiRequest<{
      project: ProjectRecord;
      match: RecommendedProject | null;
      using_sample_profile: boolean;
    }>(`/api/projects/${encodeURIComponent(selectedProjectId)}`, {}, studentToken)
      .then((res) => {
        setProject(res.project);
        setMatch(res.match);
        setUsingSample(res.using_sample_profile);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load project.');
      })
      .finally(() => setLoading(false));
  }, [selectedProjectId, studentToken, navigate]);

  if (loading) {
    return <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  if (error || !project) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-red-600 font-medium">{error || 'Project not found.'}</p>
        <button
          onClick={() => navigate('recommendations')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer"
        >
          Back to Recommendations
        </button>
      </div>
    );
  }

  const inCompare = compareIds.includes(project.project_id);
  const isChosen = student?.selected_project_ids?.includes(project.project_id) || false;

  const breakdownData = match
    ? [
        { factor: 'Interests (30%)', score: match.score_breakdown.description_interest, color: '#2563EB' },
        { factor: 'Skills (25%)', score: match.score_breakdown.technical_skills, color: '#101828' },
        { factor: 'Domain (20%)', score: match.score_breakdown.domain_match, color: '#7C3AED' },
        { factor: 'Tech (15%)', score: match.score_breakdown.technology_match, color: '#0284C7' },
        { factor: 'Career (10%)', score: match.score_breakdown.career_goal, color: '#16A34A' },
      ]
    : [];

  const handleToggleSelect = async () => {
    if (!studentToken || !student) {
      showToast('Sign in to bookmark or select this project.', 'info');
      return;
    }
    try {
      const res = await apiRequest<{ selected: boolean; selected_project_ids: string[] }>(
        '/api/profile/select-project',
        { method: 'POST', body: JSON.stringify({ project_id: project.project_id }) },
        studentToken
      );
      updateStudentState({ ...student, selected_project_ids: res.selected_project_ids } as StudentProfile);
      showToast(
        res.selected
          ? 'Project marked as chosen (excluded from new recommendations).'
          : 'Project returned to recommendations.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update selection.', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <button
        onClick={() => navigate('recommendations')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#101828] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Recommendations
      </button>

      {/* Main Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">{project.project_id}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{project.domain}</span>
              <span aria-hidden="true">·</span>
              <span>{project.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{project.duration}</span>
              <span aria-hidden="true">·</span>
              <span>{project.application_area}</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
              {project.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {project.description}
            </p>
          </div>

          {match && (
            <div className="md:text-right shrink-0 border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-8">
              <p className="text-xs text-slate-500">
                {usingSample ? 'Sample Match Score' : 'Your Match Score'}
              </p>
              <p className="mt-1 font-mono text-4xl font-bold text-[#2563EB] tabular-nums">
                {match.match_score}%
              </p>
              <p className="text-xs text-slate-500 mt-1">Rank #{match.rank} overall</p>
            </div>
          )}
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <button
            onClick={() => toggleCompare(project.project_id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              inCompare
                ? 'bg-[#101828] text-white border-[#101828]'
                : 'bg-white text-[#101828] border-slate-300 hover:bg-slate-50'
            }`}
          >
            <GitCompare className="w-4 h-4" />
            {inCompare ? 'Added to Comparison' : 'Add to Compare'}
          </button>

          <button
            onClick={handleToggleSelect}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              isChosen
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-[#2563EB] text-white hover:bg-blue-700'
            }`}
          >
            <Check className="w-4 h-4" />
            {isChosen ? 'Selected as My Project' : 'Mark as Chosen Project'}
          </button>
        </div>
      </div>

      {/* Explanation & Weighted Breakdown Chart */}
      {match && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#101828]">
              Weighted Similarity Breakdown
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownData} layout="vertical" margin={{ left: 10, right: 20, top: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                  <YAxis type="category" dataKey="factor" width={98} tick={{ fontSize: 11, fill: '#334155' }} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Similarity']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20}>
                    {breakdownData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#101828]">
              Dynamic Match Explanation
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">{match.explanation.summary}</p>

            <div className="pt-3 border-t border-slate-100 space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-1">Matching Skills</p>
                <p className="text-slate-700">
                  {match.explanation.matching_skills.length > 0
                    ? match.explanation.matching_skills.join(' · ')
                    : 'No direct exact overlap listed — matched through broader semantic terms.'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#2563EB] mb-1">Matching Technologies</p>
                <p className="text-slate-700">
                  {match.explanation.matching_technologies.length > 0
                    ? match.explanation.matching_technologies.join(' · ')
                    : 'Consider adding relevant stack items in your profile.'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-700 mb-1">Skills to Learn Next</p>
                <p className="text-slate-700">
                  {match.explanation.skills_to_learn.length > 0
                    ? match.explanation.skills_to_learn.join(' · ')
                    : 'You already cover the listed requirements.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Technical Specification Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <h3 className="text-xs font-semibold text-slate-500 mb-2">Required Skills</h3>
          <ul className="space-y-1.5 text-sm text-slate-800">
            {project.required_skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold text-slate-500 mb-2">Programming Languages</h3>
          <ul className="space-y-1.5 text-sm text-slate-800">
            {project.programming_languages.map((lang) => (
              <li key={lang}>{lang}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold text-slate-500 mb-2">Technology Stack</h3>
          <ul className="space-y-1.5 text-sm text-slate-800">
            {project.technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold text-slate-500 mb-2">Career Relevance</h3>
          <ul className="space-y-1.5 text-sm text-slate-800">
            {project.career_relevance.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
