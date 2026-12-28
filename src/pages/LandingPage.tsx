import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, BarChart3, CheckCircle2, FileDown, GitCompare, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../utils/api';
import { AnalyticsSummary } from '../types';

export const LandingPage: React.FC = () => {
  const { navigate, studentToken } = useApp();
  const [stats, setStats] = useState<{ projects: number; domains: number; students: number }>({
    projects: 105,
    domains: 15,
    students: 0,
  });

  useEffect(() => {
    apiRequest<AnalyticsSummary>('/api/analytics')
      .then((data) => {
        setStats({
          projects: data.totals.projects,
          domains: data.totals.domains,
          students: data.totals.students,
        });
      })
      .catch(() => {
        // Leave baseline static counts
      });
  }, []);

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#2563EB] mb-4">
              Data Alcott Systems · Project AI-PR-001
            </p>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-[#101828] leading-[1.1] text-balance">
              Match final-year projects to your real skills and goals
            </h1>
            <p className="mt-6 text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl">
              An explainable NLP recommendation engine using TF-IDF vectorization and Cosine Similarity to rank 105 academic project ideas across 15 engineering domains—without external APIs or black-box guesses.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate(studentToken ? 'dashboard' : 'register')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 whitespace-nowrap"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('recommendations')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#101828] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Sample Matches
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[300px] lg:min-h-[400px]">
              <img
                src="/src/assets/images/hero_academic_ai_1798300486540.jpg"
                alt="Modern university research workspace displaying data visualization charts"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101828]/80 via-[#101828]/20 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                <p className="text-xs font-mono text-slate-200 tabular-nums">
                  Cosine Similarity = (A · B) / (||A|| × ||B||)
                </p>
                <p className="mt-1 text-sm text-slate-100 font-medium">
                  Weighted scoring across interests, skills, domain, technologies, and career direction.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width Metric Strip below the hero split */}
        <div className="border-t border-slate-200 bg-[#F8FAFC]">
          <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-3xl font-bold text-[#101828] tabular-nums">{stats.projects}</p>
              <p className="text-sm text-slate-600 mt-1">Curated Final-Year Projects</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#101828] tabular-nums">{stats.domains}</p>
              <p className="text-sm text-slate-600 mt-1">Academic Engineering Domains</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#101828] tabular-nums">5-Factor</p>
              <p className="text-sm text-slate-600 mt-1">Weighted TF-IDF Scoring Model</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#101828] tabular-nums">CSV / PDF</p>
              <p className="text-sm text-slate-600 mt-1">Exportable Advisor Reports</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
            How the recommendation pipeline works
          </h2>
          <p className="mt-3 text-slate-600 leading-relaxed">
            Every score is computed dynamically from real text preprocessing and mathematical vector similarity rather than hardcoded tags.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-slate-200 pt-10">
          {[
            {
              step: '01. Profile Input',
              desc: 'Capture your academic interests, programming languages, technical skills, preferred domain, difficulty level, and career goal.',
            },
            {
              step: '02. NLP Normalization',
              desc: 'Lowercase conversion, punctuation stripping, stop-word removal, technical phrase normalization, and Porter-style stemming.',
            },
            {
              step: '03. TF-IDF & Cosine',
              desc: 'Build smoothed TF-IDF vectors and calculate Cosine Similarity across five weighted project dimensions totaling 100%.',
            },
            {
              step: '04. Clear Explanations',
              desc: 'Inspect matched skills, technology overlap, skills you need to learn next, side-by-side comparisons, and CSV/PDF reports.',
            },
          ].map((item) => (
            <div key={item.step}>
              <h3 className="text-base font-semibold text-[#101828]">{item.step}</h3>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Asymmetric Capabilities Grid */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
                Built for academic discovery and review
              </h2>
              <p className="mt-2 text-slate-600">
                Everything students and faculty advisors need to shortlist, justify, and export final-year topics.
              </p>
            </div>
            <button
              onClick={() => navigate('about')}
              className="text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
            >
              Read full methodology
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 p-7 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between">
              <div>
                <Search className="w-5 h-5 text-[#2563EB] mb-4" />
                <h3 className="text-lg font-semibold text-[#101828]">
                  Multi-Facet Filtering & Explainable Ranking
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                  Combine domain, difficulty, programming language, technology stack, duration, and minimum similarity score filters. Every card reports why it matched and which skills to pick up before starting development.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-x-6 gap-y-2 text-xs font-mono text-slate-600 tabular-nums">
                <span>Interests & Description · 30%</span>
                <span>Technical Skills · 25%</span>
                <span>Domain · 20%</span>
                <span>Technology · 15%</span>
                <span>Career Goal · 10%</span>
              </div>
            </div>

            <div className="p-7 rounded-xl border border-slate-200 bg-white">
              <GitCompare className="w-5 h-5 text-[#7C3AED] mb-4" />
              <h3 className="text-lg font-semibold text-[#101828]">Side-by-Side Comparison</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Select up to three candidate projects to evaluate difficulty, duration, required skills, tech stack, and component scores in one clean matrix.
              </p>
            </div>

            <div className="p-7 rounded-xl border border-slate-200 bg-white">
              <BarChart3 className="w-5 h-5 text-[#2563EB] mb-4" />
              <h3 className="text-lg font-semibold text-[#101828]">Dataset Trend Analysis</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Inspect live distributions across all 15 domains, difficulty tiers, durations, and most popular technologies using interactive charts.
              </p>
            </div>

            <div className="p-7 rounded-xl border border-slate-200 bg-white">
              <FileDown className="w-5 h-5 text-[#101828] mb-4" />
              <h3 className="text-lg font-semibold text-[#101828]">CSV & PDF Exports</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Generate downloadable reports containing your profile summary, match scores, skill gaps, and generated recommendation explanations.
              </p>
            </div>

            <div className="p-7 rounded-xl border border-slate-200 bg-white">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-4" />
              <h3 className="text-lg font-semibold text-[#101828]">Protected Admin Dataset Console</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Administrators can add, edit, or delete project entries in the JSON catalog and inspect student registrations and recommendation logs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Technology & Attribution Band */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="rounded-xl bg-[#101828] text-white p-8 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-sm text-slate-300 mb-2">Internship Capstone · Suriya Priyan (DAS017656)</p>
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-balance">
              Ready to find your strongest final-year project?
            </h2>
            <p className="mt-3 text-slate-300 text-sm leading-relaxed">
              Create your student profile in under two minutes or browse the live recommendation engine right away.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => navigate('register')}
              className="px-6 py-3 text-sm font-semibold bg-[#2563EB] hover:bg-blue-600 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Register Student Account
            </button>
            <button
              onClick={() => navigate('recommendations')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Browse Catalog
            </button>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Core Stack: TypeScript · React · Express · Tailwind CSS · Recharts · jsPDF · JSON Storage</span>
          <span>Zero external AI APIs · Zero database setup required</span>
        </div>
      </section>
    </div>
  );
};
