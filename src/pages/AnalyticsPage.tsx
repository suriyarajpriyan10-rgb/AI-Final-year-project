import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../utils/api';
import { AnalyticsSummary } from '../types';

const DIFFICULTY_COLORS: Record<string, string> = {
  Beginner: '#16A34A',
  Intermediate: '#2563EB',
  Advanced: '#7C3AED',
};

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AnalyticsSummary>('/api/analytics')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#101828]">
          Project Trend Analysis
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Visual distribution of academic projects, technologies, and difficulty levels across the active catalog.
        </p>
      </div>

      {/* Explicit Transparency Notice */}
      <div className="bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-700">
        <span className="font-semibold text-[#101828]">Data Notice: </span>
        {data.disclaimer}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Catalog Projects</p>
          <p className="mt-2 text-3xl font-bold text-[#101828] tabular-nums">{data.totals.projects}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Active Domains</p>
          <p className="mt-2 text-3xl font-bold text-[#101828] tabular-nums">{data.totals.domains}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Registered Students</p>
          <p className="mt-2 text-3xl font-bold text-[#2563EB] tabular-nums">{data.totals.students}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Recommendation Requests</p>
          <p className="mt-2 text-3xl font-bold text-[#7C3AED] tabular-nums">
            {data.totals.recommendation_requests}
          </p>
        </div>
      </div>

      {/* Domain & Technology Charts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#101828]">Projects per Domain</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Live counts from data/projects.json</p>
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.domain_distribution}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={155}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Projects" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#101828]">Difficulty Distribution</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Share of Beginner, Intermediate, and Advanced</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.difficulty_distribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {data.difficulty_distribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={DIFFICULTY_COLORS[entry.name] || '#64748B'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} projects`, name]}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
            {data.difficulty_distribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span className="text-slate-700">{item.name}</span>
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  {item.count} ({item.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Popular Technologies + Duration */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#101828]">Most Popular Technologies</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Top 12 frameworks and libraries referenced across projects</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.top_technologies} margin={{ top: 4, right: 12, left: -12, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="count" name="Projects" fill="#101828" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#101828]">Project Duration Spread</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Recommended semester timelines</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.duration_distribution} margin={{ top: 4, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
                />
                <Bar dataKey="count" name="Projects" fill="#7C3AED" radius={[4, 4, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Clearly Labeled Illustrative Sample Adoption Trend */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#101828]">
              Multi-Year Domain Interest Index (Sample Data)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Illustrative synthetic trend data created for academic demonstration — not real-world market statistics.
            </p>
          </div>
          <span className="text-xs font-medium text-amber-700">Synthetic Sample Series</span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.yearly_trend_sample} margin={{ top: 8, right: 20, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', fontSize: '12px', borderColor: '#E2E8F0' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="AI & ML" stroke="#2563EB" strokeWidth={2} />
              <Line type="monotone" dataKey="Data Science" stroke="#7C3AED" strokeWidth={2} />
              <Line type="monotone" dataKey="Web & Cloud" stroke="#101828" strokeWidth={2} />
              <Line type="monotone" dataKey="Cybersecurity" stroke="#16A34A" strokeWidth={2} />
              <Line type="monotone" dataKey="IoT & Robotics" stroke="#D97706" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
