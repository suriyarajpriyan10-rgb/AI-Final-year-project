import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildQueryString } from '../utils/api';
import { downloadRecommendationsPdf } from '../utils/pdfExport';
import { DIFFICULTY_LEVELS, PROJECT_DOMAINS, RecommendedProject } from '../types';

export const ExportPage: React.FC = () => {
  const { studentToken, showToast } = useApp();
  const [topN, setTopN] = useState(10);
  const [domain, setDomain] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [preview, setPreview] = useState<RecommendedProject[]>([]);
  const [usingSample, setUsingSample] = useState(true);
  const [loading, setLoading] = useState(true);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    setLoading(true);
    const qs = buildQueryString({ top_n: topN, domain, difficulty });
    apiRequest<{
      using_sample_profile: boolean;
      recommendations: RecommendedProject[];
    }>(`/api/recommendations${qs}`, {}, studentToken)
      .then((res) => {
        setPreview(res.recommendations || []);
        setUsingSample(res.using_sample_profile);
      })
      .catch(() => setPreview([]))
      .finally(() => setLoading(false));
  }, [topN, domain, difficulty, studentToken]);

  const handleDownloadCsv = async () => {
    setDownloadingCsv(true);
    try {
      const qs = buildQueryString({ top_n: topN, domain, difficulty });
      const headers: Record<string, string> = {};
      if (studentToken) headers.Authorization = `Bearer ${studentToken}`;
      const res = await fetch(`/api/export/csv${qs}`, { headers });
      if (!res.ok) throw new Error('Failed to generate CSV report.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `project-recommendations-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('CSV report downloaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to export CSV.', 'error');
    } finally {
      setDownloadingCsv(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const qs = buildQueryString({ top_n: topN, domain, difficulty });
      const payload = await apiRequest<Parameters<typeof downloadRecommendationsPdf>[0]>(
        `/api/export/pdf${qs}`,
        {},
        studentToken
      );
      downloadRecommendationsPdf(payload);
      showToast('PDF report downloaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to export PDF.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
          Export Recommendations
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Download structured CSV spreadsheets or formatted PDF reports containing your profile summary, match percentages, matching skills, and explanations.
        </p>
      </div>

      {/* Configuration & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Number of projects</label>
            <select
              value={topN}
              onChange={(e) => setTopN(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white font-mono tabular-nums"
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
              <option value={50}>Top 50</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Filter domain</label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option value="All">All Domains</option>
              {PROJECT_DOMAINS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Filter difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option value="All">All Levels</option>
              {DIFFICULTY_LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            {usingSample ? 'Using sample preview profile. Sign in to export your personal profile.' : 'Ready to export your saved student profile.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleDownloadCsv}
              disabled={downloadingCsv || preview.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#101828] bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              {downloadingCsv ? 'Preparing CSV...' : 'Download CSV'}
            </button>
            <button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf || preview.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
            <FileDown className="w-4 h-4 text-[#2563EB]" />
            Report Preview ({preview.length} rows)
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading preview...</div>
        ) : preview.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No projects match the selected export filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">#</th>
                  <th className="py-3 px-4 font-semibold">Project</th>
                  <th className="py-3 px-4 font-semibold">Domain</th>
                  <th className="py-3 px-4 font-semibold text-right">Match</th>
                  <th className="py-3 px-4 font-semibold">Matching Skills</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.map((row) => (
                  <tr key={row.project_id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">{row.rank}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#101828]">{row.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{row.explanation.summary}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{row.domain}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
                      {row.match_score}%
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {row.explanation.matching_skills.slice(0, 3).join(', ') || 'Semantic overlap'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
