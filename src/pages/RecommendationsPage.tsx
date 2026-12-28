import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Filter,
  GitCompare,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildQueryString } from '../utils/api';
import { DIFFICULTY_LEVELS, PROJECT_DOMAINS, RecommendedProject, StudentProfile } from '../types';

interface Facets {
  domains: string[];
  technologies: string[];
  languages: string[];
  durations: string[];
}

export const RecommendationsPage: React.FC = () => {
  const {
    navigate,
    student,
    studentToken,
    updateStudentState,
    compareIds,
    toggleCompare,
    showToast,
  } = useApp();

  const [recs, setRecs] = useState<RecommendedProject[]>([]);
  const [facets, setFacets] = useState<Facets>({
    domains: [...PROJECT_DOMAINS],
    technologies: [],
    languages: [],
    durations: ['3 Months', '4 Months', '5 Months', '6 Months'],
  });
  const [loading, setLoading] = useState(true);
  const [usingSample, setUsingSample] = useState(true);
  const [showFilters, setShowFilters] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [technology, setTechnology] = useState('All');
  const [language, setLanguage] = useState('All');
  const [duration, setDuration] = useState('All');
  const [minScore, setMinScore] = useState(0);
  const [topN, setTopN] = useState(10);

  // Guest quick-tuner overrides (used when not signed in)
  const [showTuner, setShowTuner] = useState(false);
  const [guestDomain, setGuestDomain] = useState('Artificial Intelligence');
  const [guestSkills, setGuestSkills] = useState('Python, Machine Learning, NLP, Pandas');
  const [guestInterests, setGuestInterests] = useState('Healthcare Prediction, Recommendation Systems');
  const [guestTech, setGuestTech] = useState('Scikit-learn, Flask, React');
  const [guestCareer, setGuestCareer] = useState('AI/ML Engineer');

  useEffect(() => {
    apiRequest<{ facets: Facets }>('/api/projects')
      .then((res) => {
        if (res.facets) setFacets(res.facets);
      })
      .catch(() => {});
  }, []);

  const fetchRecommendations = useCallback(
    async (recordHistory = false) => {
      setLoading(true);
      try {
        if (recordHistory || (!studentToken && showTuner)) {
          const payload = {
            filters: {
              search,
              domain,
              difficulty,
              technology,
              language,
              duration,
              min_score: minScore,
              top_n: topN,
            },
            ...(studentToken
              ? {}
              : {
                  profile: {
                    preferred_domain: guestDomain,
                    technical_skills: guestSkills,
                    academic_interests: guestInterests,
                    preferred_technologies: guestTech,
                    career_goal: guestCareer,
                  },
                }),
          };
          const res = await apiRequest<{
            using_sample_profile: boolean;
            recommendations: RecommendedProject[];
          }>('/api/recommendations/generate', { method: 'POST', body: JSON.stringify(payload) }, studentToken);
          setRecs(res.recommendations || []);
          setUsingSample(res.using_sample_profile);
          if (recordHistory) {
            showToast(`Ranked ${res.recommendations.length} matching projects.`, 'success');
          }
        } else {
          const qs = buildQueryString({
            search,
            domain,
            difficulty,
            technology,
            language,
            duration,
            min_score: minScore > 0 ? minScore : undefined,
            top_n: topN,
          });
          const res = await apiRequest<{
            using_sample_profile: boolean;
            recommendations: RecommendedProject[];
          }>(`/api/recommendations${qs}`, {}, studentToken);
          setRecs(res.recommendations || []);
          setUsingSample(res.using_sample_profile);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to load recommendations.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [
      search,
      domain,
      difficulty,
      technology,
      language,
      duration,
      minScore,
      topN,
      studentToken,
      showTuner,
      guestDomain,
      guestSkills,
      guestInterests,
      guestTech,
      guestCareer,
      showToast,
    ]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchRecommendations(false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchRecommendations]);

  const resetFilters = () => {
    setSearch('');
    setDomain('All');
    setDifficulty('All');
    setTechnology('All');
    setLanguage('All');
    setDuration('All');
    setMinScore(0);
    setTopN(10);
  };

  const handleMarkSelected = async (projectId: string) => {
    if (!studentToken || !student) {
      showToast('Sign in to mark projects as already selected.', 'info');
      return;
    }
    try {
      const res = await apiRequest<{ selected: boolean; selected_project_ids: string[] }>(
        '/api/profile/select-project',
        { method: 'POST', body: JSON.stringify({ project_id: projectId }) },
        studentToken
      );
      updateStudentState({ ...student, selected_project_ids: res.selected_project_ids } as StudentProfile);
      showToast(
        res.selected
          ? 'Marked as selected and removed from future recommendations.'
          : 'Restored to recommendation pool.',
        'success'
      );
      fetchRecommendations(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const activeFilterCount = [
    domain !== 'All',
    difficulty !== 'All',
    technology !== 'All',
    language !== 'All',
    duration !== 'All',
    minScore > 0,
    Boolean(search.trim()),
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
            Project Recommendations
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Ranked via TF-IDF Vectorization and Cosine Similarity.
            {usingSample && (
              <span>
                {' '}Currently scoring against the sample profile.{' '}
                <button
                  onClick={() => setShowTuner((v) => !v)}
                  className="text-[#2563EB] font-medium hover:underline cursor-pointer"
                >
                  {showTuner ? 'Hide quick tuner' : 'Tune sample inputs'}
                </button>
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {compareIds.length > 0 && (
            <button
              onClick={() => navigate('compare')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Compare Selected ({compareIds.length}/3)
            </button>
          )}
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#101828] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Filter className="w-3.5 h-3.5" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
          <button
            onClick={() => fetchRecommendations(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Recompute Scores
          </button>
        </div>
      </div>

      {/* Optional Guest Sample Profile Quick-Tuner */}
      {!studentToken && showTuner && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
              <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
              Quick Profile Tuner (Guest Preview)
            </div>
            <button
              onClick={() => navigate('register')}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Save permanently with account
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Preferred Domain</label>
              <select
                value={guestDomain}
                onChange={(e) => setGuestDomain(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {PROJECT_DOMAINS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Skills</label>
              <input
                value={guestSkills}
                onChange={(e) => setGuestSkills(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Interests</label>
              <input
                value={guestInterests}
                onChange={(e) => setGuestInterests(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Technologies</label>
              <input
                value={guestTech}
                onChange={(e) => setGuestTech(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Career Goal</label>
              <input
                value={guestCareer}
                onChange={(e) => setGuestCareer(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, description, skill, technology, or domain..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="top-n-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Show Top
              </label>
              <select
                id="top-n-select"
                value={topN}
                onChange={(e) => setTopN(Number(e.target.value))}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={105}>All (105)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Domain</label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="All">All Domains</option>
                {facets.domains.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="All">All Levels</option>
                {DIFFICULTY_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Technology</label>
              <select
                value={technology}
                onChange={(e) => setTechnology(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="All">All Technologies</option>
                {facets.technologies.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="All">All Languages</option>
                {facets.languages.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="All">Any Duration</option>
                {facets.durations.map((dur) => (
                  <option key={dur} value={dur}>{dur}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1 tabular-nums">
                Min Match: {minScore}%
              </label>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full mt-2 accent-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {recs.length} matching {recs.length === 1 ? 'project' : 'projects'}
            </span>
            {activeFilterCount > 0 && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#101828] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid lg:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : recs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="text-lg font-semibold text-[#101828]">No matching projects found</h2>
          <p className="mt-2 text-sm text-slate-600">
            Try lowering the minimum similarity score or clearing one of your active filters.
          </p>
          <button
            onClick={resetFilters}
            className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {recs.map((project) => {
            const inCompare = compareIds.includes(project.project_id);
            const scoreColor =
              project.match_score >= 70
                ? 'text-emerald-700'
                : project.match_score >= 45
                ? 'text-[#2563EB]'
                : 'text-slate-700';

            return (
              <article
                key={project.project_id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  {/* Quiet metadata header row — zero pill boxes */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono font-medium text-slate-700 tabular-nums">
                        #{project.rank}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700">{project.domain}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.duration}</span>
                    </div>
                    <div className={`text-right shrink-0 ${scoreColor}`}>
                      <span className="font-mono text-xl font-bold tabular-nums">
                        {project.match_score}%
                      </span>
                      <p className="text-[11px] text-slate-500">match</p>
                    </div>
                  </div>

                  <h2 className="mt-3 text-lg font-semibold text-[#101828] leading-snug">
                    {project.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {project.description}
                  </p>

                  {/* Score progress strip */}
                  <div className="mt-4 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        project.match_score >= 70
                          ? 'bg-emerald-600'
                          : project.match_score >= 45
                          ? 'bg-[#2563EB]'
                          : 'bg-slate-400'
                      }`}
                      style={{ width: `${project.match_score}%` }}
                    />
                  </div>

                  {/* Dynamic explanation */}
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs leading-relaxed">
                    <p className="text-slate-700">
                      <span className="font-semibold text-[#101828]">Why recommended: </span>
                      {project.explanation.summary}
                    </p>
                    {project.explanation.matching_skills.length > 0 && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-emerald-700">Matching skills: </span>
                        {project.explanation.matching_skills.join(', ')}
                      </p>
                    )}
                    {project.explanation.skills_to_learn.length > 0 && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-amber-700">Skills to learn: </span>
                        {project.explanation.skills_to_learn.slice(0, 4).join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action bar */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate('details', project.project_id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#101828] hover:bg-[#2563EB] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => toggleCompare(project.project_id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        inCompare
                          ? 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      {inCompare ? 'In Compare' : 'Add to Compare'}
                    </button>
                  </div>

                  {studentToken && (
                    <button
                      onClick={() => handleMarkSelected(project.project_id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer whitespace-nowrap"
                      title="Mark as chosen to hide from recommendations"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Select Project
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
