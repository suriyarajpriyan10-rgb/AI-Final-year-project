import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import {
  AnalyticsSummary,
  DIFFICULTY_LEVELS,
  DifficultyLevel,
  PROJECT_DOMAINS,
  ProjectRecord,
  RecommendationHistoryEntry,
  StudentProfile,
} from '../types';

interface AdminStatus {
  env_configured: boolean;
  claimed: boolean;
  admin_email: string | null;
}

interface AdminOverview {
  analytics: AnalyticsSummary;
  students: StudentProfile[];
  recent_requests: RecommendationHistoryEntry[];
  projects: ProjectRecord[];
}

export const AdminPage: React.FC = () => {
  const { adminToken, setAdminSession, showToast } = useApp();

  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [activeTab, setActiveTab] = useState<'projects' | 'students' | 'requests'>('projects');
  const [search, setSearch] = useState('');

  // Login / First-run Setup form
  const [email, setEmail] = useState('admin@dataalcott.local');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Project editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    project_id: '',
    title: '',
    description: '',
    domain: PROJECT_DOMAINS[0] as string,
    difficulty: 'Intermediate' as DifficultyLevel,
    duration: '4 Months',
    application_area: '',
    required_skills: '',
    programming_languages: '',
    technologies: '',
    keywords: '',
    career_relevance: '',
  });
  const [saveLoading, setSaveLoading] = useState(false);

  useEffect(() => {
    apiRequest<AdminStatus>('/api/admin/status')
      .then(setStatus)
      .catch(() => {});
  }, []);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview', {}, adminToken);
      setOverview(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
      setAdminSession(null, null);
    }
  }, [adminToken, setAdminSession, showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = status && !status.claimed ? '/api/admin/setup' : '/api/admin/login';
      const res = await apiRequest<{ token: string; admin: { email: string } }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setAdminSession(res.token, res.admin.email);
      setPassword('');
      setStatus((prev) => (prev ? { ...prev, claimed: true, admin_email: res.admin.email } : prev));
      showToast(
        endpoint === '/api/admin/setup'
          ? 'Administrator account configured and signed in.'
          : 'Signed in to Admin Console.',
        'success'
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const openCreateModal = () => {
    const nextNum = (overview?.projects.length || 105) + 1;
    setEditingId(null);
    setFormState({
      project_id: `PRJ-${String(nextNum).padStart(3, '0')}`,
      title: '',
      description: '',
      domain: PROJECT_DOMAINS[0],
      difficulty: 'Intermediate',
      duration: '4 Months',
      application_area: '',
      required_skills: 'Python, Machine Learning',
      programming_languages: 'Python',
      technologies: 'Scikit-learn, Flask',
      keywords: '',
      career_relevance: 'AI Engineer',
    });
    setEditorOpen(true);
  };

  const openEditModal = (project: ProjectRecord) => {
    setEditingId(project.project_id);
    setFormState({
      project_id: project.project_id,
      title: project.title,
      description: project.description,
      domain: project.domain,
      difficulty: project.difficulty,
      duration: project.duration,
      application_area: project.application_area,
      required_skills: project.required_skills.join(', '),
      programming_languages: project.programming_languages.join(', '),
      technologies: project.technologies.join(', '),
      keywords: project.keywords.join(', '),
      career_relevance: project.career_relevance.join(', '),
    });
    setEditorOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaveLoading(true);
    try {
      if (editingId) {
        await apiRequest(
          `/api/admin/projects/${encodeURIComponent(editingId)}`,
          { method: 'PUT', body: JSON.stringify(formState) },
          adminToken
        );
        showToast(`Updated ${editingId}.`, 'success');
      } else {
        await apiRequest(
          '/api/admin/projects',
          { method: 'POST', body: JSON.stringify(formState) },
          adminToken
        );
        showToast(`Added ${formState.project_id} to catalog.`, 'success');
      }
      setEditorOpen(false);
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save project.', 'error');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!adminToken) return;
    try {
      await apiRequest(
        `/api/admin/projects/${encodeURIComponent(projectId)}`,
        { method: 'DELETE' },
        adminToken
      );
      showToast(`Deleted ${projectId}.`, 'info');
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete project.', 'error');
    }
  };

  // Unauthenticated gate: supports first-run setup claim OR regular sign-in
  if (!adminToken) {
    const isFirstRun = Boolean(status && !status.claimed && !status.env_configured);
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <ShieldCheck className="w-6 h-6 text-[#2563EB] mb-3" />
          <h1 className="text-2xl font-bold text-[#101828]">
            {isFirstRun ? 'Initialize Admin Account' : 'Admin Console Sign In'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {isFirstRun
              ? 'First-run setup: choose an administrator email and password (min 8 characters) to lock dataset management controls. It will be hashed with scrypt on the server.'
              : status?.env_configured
              ? 'Enter the server administrator passcode configured via ADMIN_PASSCODE.'
              : 'Sign in with your administrator credentials to manage the project dataset and view registered profiles.'}
          </p>

          {authError && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="mt-6 space-y-4">
            {!status?.env_configured && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Admin email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {status?.env_configured ? 'Admin passcode' : isFirstRun ? 'Create admin password (min 8 chars)' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={isFirstRun ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#101828] hover:bg-[#2563EB] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {authLoading
                ? 'Verifying...'
                : isFirstRun
                ? 'Claim & Open Admin Console'
                : 'Sign In as Administrator'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredProjects = (overview?.projects || []).filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      p.project_id.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.domain.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage project records in <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">data/projects.json</code> and monitor student activity.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Projects</p>
          <p className="mt-2 text-3xl font-bold text-[#101828] tabular-nums">
            {overview?.analytics.totals.projects ?? '—'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Student Profiles</p>
          <p className="mt-2 text-3xl font-bold text-[#2563EB] tabular-nums">
            {overview?.analytics.totals.students ?? '—'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Recommendation Runs</p>
          <p className="mt-2 text-3xl font-bold text-[#7C3AED] tabular-nums">
            {overview?.analytics.totals.recommendation_requests ?? '—'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Popular Domain</p>
          <p className="mt-2 text-base font-bold text-[#101828] truncate">
            {overview?.analytics.domain_distribution[0]?.name || '—'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['projects', 'students', 'requests'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors capitalize cursor-pointer whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-white text-[#101828] shadow-sm'
                  : 'text-slate-600 hover:text-[#101828]'
              }`}
            >
              {tab === 'projects'
                ? `Projects (${overview?.projects.length || 0})`
                : tab === 'students'
                ? `Students (${overview?.students.length || 0})`
                : `Requests (${overview?.recent_requests.length || 0})`}
            </button>
          ))}
        </div>

        {activeTab === 'projects' && (
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects by ID, title, or domain..."
            className="w-full sm:w-72 px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        )}
      </div>

      {/* Table Panels */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {activeTab === 'projects' && (
          <div className="overflow-x-auto max-h-[540px]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[#F8FAFC] border-b border-slate-200">
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">ID</th>
                  <th className="py-3 px-4 font-semibold">Title</th>
                  <th className="py-3 px-4 font-semibold">Domain</th>
                  <th className="py-3 px-4 font-semibold">Level</th>
                  <th className="py-3 px-4 font-semibold">Duration</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.map((p) => (
                  <tr key={p.project_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {p.project_id}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#101828] min-w-[240px]">
                      {p.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {p.domain}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {p.difficulty}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {p.duration}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEditModal(p)}
                        className="inline-flex items-center gap-1 p-1.5 text-slate-600 hover:text-[#2563EB] cursor-pointer"
                        title={`Edit ${p.project_id}`}
                        aria-label={`Edit ${p.project_id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(p.project_id)}
                        className="inline-flex items-center gap-1 p-1.5 text-slate-600 hover:text-red-600 ml-1 cursor-pointer"
                        title={`Delete ${p.project_id}`}
                        aria-label={`Delete ${p.project_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="overflow-x-auto">
            {overview?.students.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No registered students yet. Students appear here after completing registration.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-left text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Student ID</th>
                    <th className="py-3 px-4 font-semibold">Full Name</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-4 font-semibold">Preferred Domain</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview?.students.map((s) => (
                    <tr key={s.student_id}>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">{s.student_id}</td>
                      <td className="py-3 px-4 font-medium text-[#101828]">{s.full_name}</td>
                      <td className="py-3 px-4 text-slate-600">{s.email}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{s.department}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{s.preferred_domain}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="overflow-x-auto">
            {overview?.recent_requests.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No recommendation requests logged yet.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-left text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Request ID</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Top Domain</th>
                    <th className="py-3 px-4 font-semibold text-right">Top-N</th>
                    <th className="py-3 px-4 font-semibold text-right">Avg Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview?.recent_requests.map((r) => (
                    <tr key={r.request_id}>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">{r.request_id}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{r.student_id}</td>
                      <td className="py-3 px-4 text-xs font-medium text-[#101828]">{r.top_domain}</td>
                      <td className="py-3 px-4 text-right text-xs tabular-nums">{r.top_n}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                        {r.average_score}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Project Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-[#101828]">
                {editingId ? `Edit Project ${editingId}` : 'Add New Project'}
              </h2>
              <button
                onClick={() => setEditorOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-5 space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Project ID *</label>
                  <input
                    required
                    disabled={Boolean(editingId)}
                    value={formState.project_id}
                    onChange={(e) => setFormState((s) => ({ ...s, project_id: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono disabled:bg-slate-50"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Project Title *</label>
                  <input
                    required
                    value={formState.title}
                    onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Domain</label>
                  <select
                    value={formState.domain}
                    onChange={(e) => setFormState((s) => ({ ...s, domain: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {PROJECT_DOMAINS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty</label>
                  <select
                    value={formState.difficulty}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, difficulty: e.target.value as DifficultyLevel }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {DIFFICULTY_LEVELS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Duration</label>
                  <input
                    required
                    value={formState.duration}
                    onChange={(e) => setFormState((s) => ({ ...s, duration: e.target.value }))}
                    placeholder="4 Months"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Application Area</label>
                  <input
                    value={formState.application_area}
                    onChange={(e) => setFormState((s) => ({ ...s, application_area: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Programming Languages *</label>
                  <input
                    required
                    value={formState.programming_languages}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, programming_languages: e.target.value }))
                    }
                    placeholder="Python, TypeScript"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Required Skills * (comma-separated)</label>
                <input
                  required
                  value={formState.required_skills}
                  onChange={(e) => setFormState((s) => ({ ...s, required_skills: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Technologies * (comma-separated)</label>
                <input
                  required
                  value={formState.technologies}
                  onChange={(e) => setFormState((s) => ({ ...s, technologies: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Keywords</label>
                  <input
                    value={formState.keywords}
                    onChange={(e) => setFormState((s) => ({ ...s, keywords: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Career Relevance</label>
                  <input
                    value={formState.career_relevance}
                    onChange={(e) => setFormState((s) => ({ ...s, career_relevance: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#101828] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saveLoading ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
