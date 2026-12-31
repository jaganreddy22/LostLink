import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiCpu,
  FiClock,
  FiPlusCircle,
  FiArrowRight,
  FiTrendingUp,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { itemService } from '../services/itemService';
import { useAuth } from '../context/AuthContext';
import { StatCard, EmptyState } from '../components/UIState';
import { TypeBadge, StatusBadge } from '../components/StatusBadge';
import { formatDate, getScoreBadgeStyle } from '../utils/formatters';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const data = await itemService.getDashboardSummary();
        setSummary(data.summary);
      } catch (err) {
        setError(err.friendlyMessage || 'Could not load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-slate-200/70" />
          ))}
        </div>
        <div className="card h-72 animate-pulse bg-slate-200/70" />
      </div>
    );
  }

  const totalMyReports = (summary?.totalLost || 0) + (summary?.totalFound || 0);
  const recoveryPct =
    totalMyReports > 0 ? Math.round(((summary?.totalRecovered || 0) / totalMyReports) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here is a live overview of your reports, intelligent matches, and claims.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/report-lost" className="btn-secondary">
            Report Lost
          </Link>
          <Link to="/report-found" className="btn-primary">
            <FiPlusCircle className="h-4 w-4" />
            Report Found
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Lost Reports"
          value={summary?.totalLost ?? 0}
          icon={FiAlertTriangle}
          accent="rose"
        />
        <StatCard
          label="Total Found Reports"
          value={summary?.totalFound ?? 0}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <StatCard
          label="Potential Matches"
          value={summary?.potentialMatches ?? 0}
          icon={FiCpu}
          accent="brand"
          hint="Score 60% or higher"
        />
        <StatCard
          label="Pending Claims"
          value={summary?.pendingClaims ?? 0}
          icon={FiClock}
          accent="amber"
          hint={`${summary?.receivedClaimsCount || 0} received · ${summary?.submittedClaimsCount || 0} sent`}
        />
      </div>

      {/* Charts & Recovery Stats */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Your Reports by Category
              </h2>
              <p className="text-xs text-slate-500">Distribution of your active and past reports</p>
            </div>
            <Link to="/my-reports" className="text-xs font-semibold text-brand-700 hover:text-brand-800">
              Manage all
            </Link>
          </div>
          {summary?.categoryBreakdown?.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.categoryBreakdown} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 20px -6px rgba(15,23,42,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Reports" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-52 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
              Submit your first report to see category analytics here.
            </div>
          )}
        </div>

        {/* Recovery Summary Card */}
        <div className="card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2 text-brand-700">
              <FiTrendingUp className="h-5 w-5" />
              <h2 className="font-display text-lg font-bold text-slate-900">Recovery Statistics</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">Track successful handovers on your reports</p>

            <div className="mt-6 rounded-2xl bg-brand-50 p-5 text-center">
              <p className="tabular-nums font-display text-4xl font-extrabold text-brand-800">
                {recoveryPct}%
              </p>
              <p className="mt-1 text-xs font-semibold text-brand-700">
                {summary?.totalRecovered || 0} of {totalMyReports} reports recovered
              </p>
            </div>

            <div className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Submitted claims</span>
                <span className="tabular-nums font-bold text-slate-800">
                  {summary?.submittedClaimsCount || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Claims on your reports</span>
                <span className="tabular-nums font-bold text-slate-800">
                  {summary?.receivedClaimsCount || 0}
                </span>
              </div>
            </div>
          </div>

          <Link to="/my-claims" className="btn-secondary mt-6 w-full">
            Open Claims Center
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Top Potential Matches Preview */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Top Potential Matches
            </h2>
            <Link to="/browse" className="text-xs font-semibold text-brand-700 hover:text-brand-800">
              Browse all
            </Link>
          </div>

          {summary?.matchPreview?.length > 0 ? (
            <div className="space-y-3">
              {summary.matchPreview.map((entry) => {
                const style = getScoreBadgeStyle(entry.bestMatch.totalScore);
                return (
                  <Link
                    key={entry.sourceItem._id}
                    to={`/items/${entry.sourceItem._id}`}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {entry.sourceItem.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        Matched with: <span className="font-medium text-slate-700">{entry.bestMatch.item.title}</span>
                      </p>
                    </div>
                    <span
                      className={`tabular-nums shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${style.bg} ${style.text}`}
                    >
                      {entry.bestMatch.totalScore}%
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={FiCpu}
              title="No active match alerts"
              description="Matches scoring 60% or higher against your active reports appear here automatically."
            />
          )}
        </div>

        {/* Recently Reported Items */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">Your Recent Reports</h2>
            <Link to="/my-reports" className="text-xs font-semibold text-brand-700 hover:text-brand-800">
              View all
            </Link>
          </div>

          {summary?.recentItems?.length > 0 ? (
            <div className="space-y-3">
              {summary.recentItems.map((item) => (
                <Link
                  key={item._id}
                  to={`/items/${item._id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:border-brand-300 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <TypeBadge type={item.type} />
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 truncate text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.location} · {formatDate(item.date)}
                    </p>
                  </div>
                  <FiArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FiPlusCircle}
              title="No reports yet"
              description="Start by reporting a lost or found item so LostLink can begin scanning for matches."
              action={
                <Link to="/report-lost" className="btn-primary">
                  Create First Report
                </Link>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
};
