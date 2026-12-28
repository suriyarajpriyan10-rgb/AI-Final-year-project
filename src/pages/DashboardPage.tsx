import React, { useEffect, useState } from 'react';
import { ArrowRight, Download, GitCompare, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { AnalyticsSummary, RecommendationHistoryEntry, RecommendedProject } from '../types';

export const DashboardPage: React.FC = () => {
  const { navigate, student, studentToken, compareIds, toggleCompare } = useApp();
  const [recs, setRecs] = useState<RecommendedProject[]>([]);
  const [profileName, setProfileName] = useState<string>('Suriya Priyan');
  const [usingSample, setUsingSample] = useState<boolean>(true);
  const [totalProjects, setTotalProjects] = useState<number>(105);
  const [history, setHistory] = useState<RecommendationHistoryEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const reqs: Promise<unknown>[] = [
      apiRequest<{
        using_sample_profile: boolean;
        profile_summary: { full_name: string };
        recommendations: RecommendedProject[];
      }>('/api/recommendations?top_n=6', {}, studentToken),
      apiRequest<AnalyticsSummary>('/api/analytics'),
    ];

    if (studentToken) {
      reqs.push(
        apiRequest<{ history: RecommendationHistoryEntry[] }>(
          '/api/recommendations/history',
          {},
          studentToken
        )
      );
    }

    Promise.all(reqs)
      .then((results) => {
        if (!active) return;
        const recData = results[0] as {
          using_sample_profile: boolean;
          profile_summary: { full_name: string };
          recommendations: RecommendedProject[];
        };
        const analyticsData = results[1] as AnalyticsSummary;
        setRecs(recData.recommendations || []);
        setProfileName(recData.profile_summary?.full_name || 'Student');
        setUsingSample(recData.using_sample_profile);
        setTotalProjects(analyticsData.totals.projects);

        if (results[2]) {
          const histData = results[2] as { history: RecommendationHistoryEntry[] };
          setHistory(histData.history || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentToken, student?.updated_at]);

  // Calculate genuine profile completion from populated fields
  const activeCompletion = (() => {
    if (!student) return 85;
    const fields = [
      Boolean(student.full_name),
      Boolean(student.college_name),
      Boolean(student.department),
      Boolean(student.year_of_study),
      student.academic_interests.length > 0,
      student.technical_skills.length > 0,
      student.programming_languages.length > 0,
      Boolean(student.preferred_domain),
      Boolean(student.preferred_difficulty),
      student.preferred_technologies.length > 0,
      Boolean(student.career_goal),
    ];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  })();

  const topDomain = recs[0]?.domain || student?.preferred_domain || 'Artificial Intelligence';
  const avgScore =
    recs.length > 0
      ? Math.round(recs.reduce((acc, r) => acc + r.match_score, 0) / recs.length)
      : 0;

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
            Welcome, {profileName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {usingSample
              ? 'Showing live TF-IDF matches for the sample student profile. Register or sign in to personalize and save your own profile.'
              : `Your recommendations are calibrated to ${student?.preferred_domain} and ${student?.technical_skills.length || 0} listed technical skills.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => navigate('exports')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#101828] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
          <button
            onClick={() => navigate('recommendations')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            View All Matches
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Profile Completion</p>
          <p className="mt-2 text-3xl font-bold text-[#101828] tabular-nums">{activeCompletion}%</p>
          <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2563EB] rounded-full"
              style={{ width: `${activeCompletion}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Available Projects</p>
          <p className="mt-2 text-3xl font-bold text-[#101828] tabular-nums">{totalProjects}</p>
          <p className="mt-2 text-xs text-slate-500">Across 15 academic domains</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Top Matching Domain</p>
          <p className="mt-2 text-lg font-bold text-[#101828] leading-snug">{topDomain}</p>
          <p className="mt-2 text-xs text-slate-500">Highest concentration in top picks</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Average Top-6 Match</p>
          <p className="mt-2 text-3xl font-bold text-[#2563EB] tabular-nums">{avgScore}%</p>
          <p className="mt-2 text-xs text-slate-500">Weighted TF-IDF similarity</p>
        </div>
      </div>

      {/* Top Recommendations Preview */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#101828]">Top Recommended Projects</h2>
          <button
            onClick={() => navigate('recommendations')}
            className="text-sm font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            Explore & filter all
          </button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-52 rounded-xl bg-white border border-slate-200 animate-pulse p-6" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recs.map((project) => {
              const inCompare = compareIds.includes(project.project_id);
              return (
                <div
                  key={project.project_id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{project.domain}</span>
                      <span className="font-mono font-semibold text-[#2563EB] tabular-nums shrink-0">
                        {project.match_score}% match
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-base font-semibold text-[#101828] leading-snug">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {project.explanation.summary}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {project.difficulty} · {project.duration}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleCompare(project.project_id)}
                        className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                          inCompare
                            ? 'bg-[#101828] text-white border-[#101828]'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                        title={inCompare ? 'Remove from comparison' : 'Add to comparison'}
                        aria-label={inCompare ? 'Remove from comparison' : 'Add to comparison'}
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => navigate('details', project.project_id)}
                        className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Split: Quick Actions + History */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
            <UserCheck className="w-4 h-4 text-[#2563EB]" />
            Profile Actions
          </div>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Updating your technical skills, programming languages, or target career role recalculates all project similarity scores immediately.
          </p>
          <div className="mt-5 space-y-2.5">
            <button
              onClick={() => navigate(studentToken ? 'profile' : 'register')}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#101828] hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              {studentToken ? 'Update Academic Profile' : 'Register Your Profile'}
            </button>
            <button
              onClick={() => navigate('analytics')}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#101828] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Explore Project Trend Analytics
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-[#101828]">Recent Recommendation Runs</h3>
          {history.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              {studentToken
                ? 'Run a customized search on the Recommendations page to log saved snapshots here.'
                : 'Sign in with a student account to save and review past recommendation runs.'}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 pr-4 font-medium">Top Domain</th>
                    <th className="py-2 pr-4 font-medium text-right">Top-N</th>
                    <th className="py-2 font-medium text-right">Avg Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.slice(0, 5).map((entry) => (
                    <tr key={entry.request_id}>
                      <td className="py-2.5 pr-4 text-slate-600 font-mono text-xs tabular-nums">
                        {new Date(entry.generated_at).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 pr-4 text-[#101828] font-medium">{entry.top_domain}</td>
                      <td className="py-2.5 pr-4 text-right text-slate-600 tabular-nums">{entry.top_n}</td>
                      <td className="py-2.5 text-right font-mono font-semibold text-[#2563EB] tabular-nums">
                        {entry.average_score}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
