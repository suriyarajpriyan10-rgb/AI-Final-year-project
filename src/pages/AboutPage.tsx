import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-12">
      {/* Header Split */}
      <div className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-sm font-medium text-[#2563EB] mb-2">
            Internship Project Documentation
          </p>
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#101828]">
            AI Final Year Project Selector
          </h1>
          <p className="mt-4 text-slate-600 leading-relaxed">
            An explainable content-based recommendation system built to help college students select academically meaningful final-year projects aligned with their skills, interests, preferred domain, and career objectives.
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Project ID</dt>
              <dd className="font-mono font-semibold text-[#101828] mt-0.5">AI-PR-001</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Internship Organization</dt>
              <dd className="font-semibold text-[#101828] mt-0.5">Data Alcott Systems</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Student Name</dt>
              <dd className="font-semibold text-[#101828] mt-0.5">Suriya Priyan</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Student Code</dt>
              <dd className="font-mono font-semibold text-[#101828] mt-0.5">DAS017656</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-full min-h-[240px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <img
              src="/src/assets/images/about_research_studio_1798300486495.jpg"
              alt="Data science research workstation showing graph network nodes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      </div>

      {/* Mathematical Model */}
      <section className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <h2 className="text-xl font-bold text-[#101828]">Recommendation Algorithm</h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          Student preference profiles and all 105 project records pass through a deterministic Natural Language Processing pipeline before smoothed TF-IDF vectorization and Cosine Similarity ranking.
        </p>

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-5 font-mono text-sm text-[#101828] overflow-x-auto space-y-2">
          <div>TF(t, d) = 1 + log(count(t, d))</div>
          <div>IDF(t) = log((1 + N) / (1 + DF(t))) + 1</div>
          <div>Cosine Similarity(A, B) = (A · B) / (||A|| × ||B||)</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Feature Component</th>
                <th className="py-2.5 pr-4 font-semibold">Weight</th>
                <th className="py-2.5 font-semibold">Comparison Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 pr-4 font-medium text-[#101828]">Description & Interests</td>
                <td className="py-3 pr-4 font-mono text-[#2563EB] font-semibold tabular-nums">30%</td>
                <td className="py-3 text-slate-600">Smoothed TF-IDF cosine similarity between student interests and project abstracts</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#101828]">Technical Skills</td>
                <td className="py-3 pr-4 font-mono text-[#2563EB] font-semibold tabular-nums">25%</td>
                <td className="py-3 text-slate-600">Blended cosine similarity and exact normalized skill-coverage ratio</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#101828]">Domain Matching</td>
                <td className="py-3 pr-4 font-mono text-[#2563EB] font-semibold tabular-nums">20%</td>
                <td className="py-3 text-slate-600">Exact preferred domain alignment plus thematic keyword cosine similarity</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#101828]">Technology Matching</td>
                <td className="py-3 pr-4 font-mono text-[#2563EB] font-semibold tabular-nums">15%</td>
                <td className="py-3 text-slate-600">Blended TF-IDF cosine similarity and Jaccard overlap across tech stacks</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#101828]">Career Goal Matching</td>
                <td className="py-3 pr-4 font-mono text-[#2563EB] font-semibold tabular-nums">10%</td>
                <td className="py-3 text-slate-600">TF-IDF cosine similarity against project career relevance pathways</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* NLP Preprocessing Steps */}
      <section className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-bold text-[#101828] mb-3">NLP Preprocessing Pipeline</h3>
          <ol className="space-y-2 text-sm text-slate-600 list-decimal list-inside leading-relaxed">
            <li>Convert all raw text fields to lowercase</li>
            <li>Preserve compound technical tokens (C++, Node.js, Scikit-learn, TF-IDF)</li>
            <li>Remove punctuation and special characters</li>
            <li>Tokenize into clean alphanumeric terms</li>
            <li>Remove English stop words and generic boilerplate terms</li>
            <li>Apply Porter-style stemming and domain synonym normalization</li>
            <li>Deduplicate term sets safely for explanation generation</li>
          </ol>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#101828] mb-3">Storage & Security Architecture</h3>
            <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
              <li>Zero external database required — atomic JSON persistence in <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">data/</code></li>
              <li>Zero paid or third-party AI API dependencies</li>
              <li>Per-user salted <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">scrypt</code> password hashing with constant-time verification</li>
              <li>Signed HMAC Bearer tokens held in memory to protect student and admin endpoints</li>
            </ul>
          </div>
          <div className="mt-6">
            <button
              onClick={() => navigate('recommendations')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
            >
              Try the Recommendation Engine
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
