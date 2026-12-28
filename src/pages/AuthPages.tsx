import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { DIFFICULTY_LEVELS, PROJECT_DOMAINS, StudentProfile } from '../types';

export const LoginPage: React.FC = () => {
  const { navigate, setStudentSession, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: StudentProfile }>('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setStudentSession(res.token, res.user);
      showToast(`Welcome back, ${res.user.full_name}.`, 'success');
      navigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <div className="bg-white border border-slate-200 rounded-xl p-8">
        <h1 className="text-2xl font-bold text-[#101828]">Student Sign In</h1>
        <p className="mt-2 text-sm text-slate-600">
          Access your saved profile, personalized TF-IDF project matches, and recommendation history.
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 space-y-3 text-sm text-center">
          <p className="text-slate-600">
            New student?{' '}
            <button
              onClick={() => navigate('register')}
              className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Create an account
            </button>
          </p>
          <p>
            <button
              onClick={() => navigate('recommendations')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#101828] cursor-pointer"
            >
              Continue with sample preview
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { navigate, setStudentSession, showToast } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    college_name: '',
    department: 'Computer Science & Engineering',
    year_of_study: 'Final Year (4th Year)',
    preferred_domain: 'Artificial Intelligence',
    preferred_difficulty: 'Intermediate',
    preferred_project_type: 'Research & Full-Stack Web App',
    academic_interests: 'Machine Learning, NLP, Healthcare',
    technical_skills: 'Python, Pandas, Data Preprocessing, Machine Learning',
    programming_languages: 'Python, JavaScript, SQL',
    preferred_technologies: 'Scikit-learn, Flask, React',
    career_goal: 'AI/ML Engineer',
  });

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.full_name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: StudentProfile }>('/api/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setStudentSession(res.token, res.user);
      showToast('Account created. Generating your recommendations.', 'success');
      navigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-8">
        <h1 className="text-2xl font-bold text-[#101828]">Student Registration</h1>
        <p className="mt-2 text-sm text-slate-600">
          Set up your academic profile so our TF-IDF engine can rank the most relevant final-year projects for you.
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name *</label>
              <input
                required
                value={form.full_name}
                onChange={(e) => handleChange('full_name', e.target.value)}
                placeholder="Suriya Priyan"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email address *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="student@college.edu"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password (min 6 chars) *</label>
              <input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Create a secure password"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">College name</label>
              <input
                value={form.college_name}
                onChange={(e) => handleChange('college_name', e.target.value)}
                placeholder="Your college or university"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Department</label>
              <input
                value={form.department}
                onChange={(e) => handleChange('department', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Year of study</label>
              <select
                value={form.year_of_study}
                onChange={(e) => handleChange('year_of_study', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option>3rd Year (Junior)</option>
                <option>Final Year (4th Year)</option>
                <option>Postgraduate / M.Sc</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred domain</label>
              <select
                value={form.preferred_domain}
                onChange={(e) => handleChange('preferred_domain', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {PROJECT_DOMAINS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred difficulty</label>
              <select
                value={form.preferred_difficulty}
                onChange={(e) => handleChange('preferred_difficulty', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="Any">Any Level</option>
                {DIFFICULTY_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Career goal</label>
              <input
                value={form.career_goal}
                onChange={(e) => handleChange('career_goal', e.target.value)}
                placeholder="e.g. Data Scientist"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-200 pt-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Academic interests <span className="text-slate-400 font-normal">(comma-separated)</span>
              </label>
              <input
                value={form.academic_interests}
                onChange={(e) => handleChange('academic_interests', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Technical skills <span className="text-slate-400 font-normal">(comma-separated)</span>
                </label>
                <input
                  value={form.technical_skills}
                  onChange={(e) => handleChange('technical_skills', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Programming languages <span className="text-slate-400 font-normal">(comma-separated)</span>
                </label>
                <input
                  value={form.programming_languages}
                  onChange={(e) => handleChange('programming_languages', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preferred technologies <span className="text-slate-400 font-normal">(comma-separated)</span>
              </label>
              <input
                value={form.preferred_technologies}
                onChange={(e) => handleChange('preferred_technologies', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3">
            <p className="text-sm text-slate-600">
              Already registered?{' '}
              <button
                type="button"
                onClick={() => navigate('login')}
                className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </p>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Create Student Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
