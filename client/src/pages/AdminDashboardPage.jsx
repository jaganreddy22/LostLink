import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiUsers,
  FiAlertTriangle,
  FiCheckCircle,
  FiTrendingUp,
  FiShield,
  FiTrash2,
  FiCheck,
  FiX,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { adminService } from '../services/adminService';
import { claimService } from '../services/claimService';
import { StatCard } from '../components/UIState';
import { StatusBadge, TypeBadge } from '../components/StatusBadge';
import { formatDate } from '../utils/formatters';

const PIE_COLORS = ['#0f766e', '#f59e0b', '#0284c7', '#94a3b8'];

export const AdminDashboardPage = () => {
  const [tab, setTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAllAdminData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [dashRes, usersRes, reportsRes, claimsRes] = await Promise.all([
        adminService.getDashboard(),
        adminService.getUsers(),
        adminService.getReports(),
        adminService.getClaims(),
      ]);
      setDashboard(dashRes);
      setUsers(usersRes.users || []);
      setReports(reportsRes.reports || []);
      setClaims(claimsRes.claims || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleModerateReport = async (reportId, status) => {
    try {
      const data = await adminService.updateReportStatus(reportId, {
        status,
        reason: status === 'removed' ? 'Removed by administrator moderation.' : '',
      });
      toast.success(data.message);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Moderation update failed.');
    }
  };

  const handleReviewClaim = async (claimId, status) => {
    try {
      const data = await claimService.updateClaimStatus(claimId, {
        status,
        reviewNotes: `Reviewed by admin (${status}).`,
      });
      toast.success(data.message);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not review claim.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-slate-200/70" />
          ))}
        </div>
        <div className="card h-80 animate-pulse bg-slate-200/70" />
      </div>
    );
  }

  const stats = dashboard?.stats || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-0.5 text-xs font-bold text-brand-700">
            <FiShield className="h-3.5 w-3.5" />
            Administrator Console
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            Platform Operations &amp; Moderation
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor lost &amp; found trends, review ownership claims, and moderate reports.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Registered Users"
          value={stats.totalUsers ?? 0}
          icon={FiUsers}
          accent="slate"
        />
        <StatCard
          label="Total Lost Items"
          value={stats.totalLost ?? 0}
          icon={FiAlertTriangle}
          accent="rose"
        />
        <StatCard
          label="Total Found Items"
          value={stats.totalFound ?? 0}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <StatCard
          label="Successful Recoveries"
          value={stats.totalRecovered ?? 0}
          icon={FiTrendingUp}
          accent="sky"
          hint={`${stats.recoveryRate ?? 0}% recovery rate · ${stats.pendingClaims ?? 0} pending claims`}
        />
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {[
          { id: 'overview', label: 'Analytics Overview' },
          { id: 'reports', label: `Manage Reports (${reports.length})` },
          { id: 'claims', label: `Review Claims (${claims.length})` },
          { id: 'users', label: `Users (${users.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === t.id
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Charts */}
      {tab === 'overview' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Lost vs Found by Category
            </h2>
            <p className="mb-4 text-xs text-slate-500">Active platform inventory</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard?.charts?.byCategory || []} margin={{ top: 8, right: 8, left: -16, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    angle={-20}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="lost" name="Lost" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="found" name="Found" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">Report Status Mix</h2>
            <p className="mb-4 text-xs text-slate-500">Across all submitted reports</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboard?.charts?.byStatus || []}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {(dashboard?.charts?.byStatus || []).map((entry, idx) => (
                      <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Manage Reports Table */}
      {tab === 'reports' && (
        <div className="card mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Report</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Reporter</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <tr key={report._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/items/${report._id}`}
                        className="font-semibold text-slate-900 hover:text-brand-700"
                      >
                        {report.title}
                      </Link>
                      <p className="text-xs text-slate-500">{report.category} · {report.location}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <TypeBadge type={report.type} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-slate-800">{report.reportedBy?.name}</p>
                      <p className="text-[11px] text-slate-500">{report.reportedBy?.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={report.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(report.date)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {report.status === 'removed' ? (
                          <button
                            type="button"
                            onClick={() => handleModerateReport(report._id, 'active')}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Restore
                          </button>
                        ) : (
                          <>
                            {report.status !== 'recovered' && (
                              <button
                                type="button"
                                onClick={() => handleModerateReport(report._id, 'recovered')}
                                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                              >
                                Mark Recovered
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleModerateReport(report._id, 'removed')}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <FiTrash2 className="h-3 w-3" />
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Claims */}
      {tab === 'claims' && (
        <div className="mt-6 space-y-4">
          {claims.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No claims submitted on the platform yet.
            </div>
          ) : (
            claims.map((claim) => (
              <div key={claim._id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={claim.status} />
                      <span className="text-xs text-slate-400">{formatDate(claim.createdAt)}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">
                      {claim.item?.title || 'Deleted report'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Claimant: <strong>{claim.claimant?.name}</strong> → Owner:{' '}
                      <strong>{claim.owner?.name}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {claim.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReviewClaim(claim._id, 'approved')}
                          className="btn-primary !px-3 !py-1.5 !text-xs"
                        >
                          <FiCheck className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewClaim(claim._id, 'rejected')}
                          className="btn-danger !px-3 !py-1.5 !text-xs"
                        >
                          <FiX className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                    {claim.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleReviewClaim(claim._id, 'recovered')}
                        className="btn-primary !bg-sky-600 !px-3 !py-1.5 !text-xs hover:!bg-sky-700"
                      >
                        Mark Recovered
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <strong>Verification proof:</strong> {claim.verificationDetails}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Users Table */}
      {tab === 'users' && (
        <div className="card mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Reports</th>
                  <th className="px-4 py-3.5">Claims</th>
                  <th className="px-5 py-3.5 text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-brand-50 text-brand-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-xs font-semibold text-slate-700">
                      {u.reportCount}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-xs font-semibold text-slate-700">
                      {u.claimCount}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500">
                      {formatDate(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
