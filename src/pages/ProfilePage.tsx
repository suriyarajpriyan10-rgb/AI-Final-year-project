import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { DIFFICULTY_LEVELS, PROJECT_DOMAINS, StudentProfile } from '../types';

export const ProfilePage: React.FC = () => {
  const { student, studentToken, updateStudentState, navigate, showToast } = useApp();

  const [fullName, setFullName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('Final Year (4th Year)');
  const [preferredDomain, setPreferredDomain] = useState('Artificial Intelligence');
  const [preferredDifficulty, setPreferredDifficulty] = useState('Intermediate');
  const [preferredProjectType, setPreferredProjectType] = useState('Research & Full-Stack Web App');
  const [careerGoal, setCareerGoal] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (student) {
      setFullName(student.full_name || '');
      setCollegeName(student.college_name || '');
      setDepartment(student.department || '');
      setYearOfStudy(student.year_of_study || 'Final Year (4th Year)');
      setPreferredDomain(student.preferred_domain || 'Artificial Intelligence');
      setPreferredDifficulty(student.preferred_difficulty || 'Intermediate');
      setPreferredProjectType(student.preferred_project_type || '');
      setCareerGoal(student.career_goal || '');
      setInterests(student.academic_interests || []);
      setSkills(student.technical_skills || []);
      setLanguages(student.programming_languages || []);
      setTechnologies(student.preferred_technologies || []);
    }
  }, [student]);

  if (!studentToken || !student) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center">
        <h1 className="text-xl font-bold text-[#101828]">Sign in to manage your student profile</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your skills, programming languages, and career goals are persisted in <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">data/students.json</code> once you create an account.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => navigate('register')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            Register Account
          </button>
          <button
            onClick={() => navigate('login')}
            className="px-5 py-2.5 text-sm font-medium text-[#101828] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ profile: StudentProfile; message: string }>(
        '/api/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            full_name: fullName,
            college_name: collegeName,
            department,
            year_of_study: yearOfStudy,
            preferred_domain: preferredDomain,
            preferred_difficulty: preferredDifficulty,
            preferred_project_type: preferredProjectType,
            career_goal: careerGoal,
            academic_interests: interests,
            technical_skills: skills,
            programming_languages: languages,
            preferred_technologies: technologies,
          }),
        },
        studentToken
      );
      updateStudentState(res.profile);
      showToast('Profile saved. Recommendation scores updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-[#101828]">Student Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Student ID: <span className="font-mono text-xs">{student.student_id}</span> · Changes immediately influence TF-IDF cosine similarity rankings.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email (read-only)</label>
            <input
              disabled
              value={student.email}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">College name</label>
            <input
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Department</label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Year of study</label>
            <select
              value={yearOfStudy}
              onChange={(e) => setYearOfStudy(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option>3rd Year (Junior)</option>
              <option>Final Year (4th Year)</option>
              <option>Postgraduate / M.Sc</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred project type</label>
            <input
              value={preferredProjectType}
              onChange={(e) => setPreferredProjectType(e.target.value)}
              placeholder="e.g. Web Application, Research Prototype"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5 grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred domain</label>
            <select
              value={preferredDomain}
              onChange={(e) => setPreferredDomain(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="Any">Any Domain</option>
              {PROJECT_DOMAINS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Preferred difficulty</label>
            <select
              value={preferredDifficulty}
              onChange={(e) => setPreferredDifficulty(e.target.value)}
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
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              placeholder="e.g. AI/ML Engineer"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5 space-y-5">
          <TagInputField
            label="Academic interests"
            items={interests}
            onChange={setInterests}
            placeholder="Add interest and press Enter (e.g. Healthcare AI)"
          />
          <TagInputField
            label="Technical skills"
            items={skills}
            onChange={setSkills}
            placeholder="Add skill and press Enter (e.g. Machine Learning)"
          />
          <TagInputField
            label="Programming languages"
            items={languages}
            onChange={setLanguages}
            placeholder="Add language and press Enter (e.g. Python)"
          />
          <TagInputField
            label="Preferred technologies"
            items={technologies}
            onChange={setTechnologies}
            placeholder="Add technology and press Enter (e.g. Scikit-learn)"
          />
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('recommendations')}
            className="text-sm font-medium text-slate-600 hover:text-[#101828] cursor-pointer"
          >
            View updated recommendations
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

const TagInputField: React.FC<{
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}> = ({ label, items, onChange, placeholder }) => {
  const [draft, setDraft] = useState('');

  const addItem = () => {
    const val = draft.trim();
    if (!val) return;
    if (!items.some((i) => i.toLowerCase() === val.toLowerCase())) {
      onChange([...items, val]);
    }
    setDraft('');
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        />
        <button
          type="button"
          onClick={addItem}
          className="px-4 py-2 text-sm font-medium text-[#101828] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          Add
        </button>
      </div>
      {items.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {items.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onChange(items.filter((x) => x !== item))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
              title={`Remove ${item}`}
            >
              <span>{item}</span>
              <X className="w-3 h-3 text-slate-500" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
