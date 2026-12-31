import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiEdit2, FiTrash2, FiEye, FiPlusCircle, FiFileText } from 'react-icons/fi';
import { itemService } from '../services/itemService';
import { TypeBadge, StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/UIState';
import { formatDate, resolveImageUrl } from '../utils/formatters';

export const MyReportsPage = () => {
  const [items, setItems] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = async (type = '') => {
    try {
      setLoading(true);
      setError('');
      const params = type ? { type } : {};
      const data = await itemService.getMyItems(params);
      setItems(data.items || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load your reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports(filterType);
  }, [filterType]);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}" permanently? Related claims will also be removed.`)) {
      return;
    }
    try {
      await itemService.deleteItem(id);
      toast.success('Report deleted.');
      setItems((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete report.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">My Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            View, edit, delete, and track claim activity on the items you reported.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/report-lost" className="btn-secondary !py-2">
            Report Lost
          </Link>
          <Link to="/report-found" className="btn-primary !py-2">
            <FiPlusCircle className="h-4 w-4" />
            Report Found
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-6 flex gap-2">
        {[
          { value: '', label: 'All' },
          { value: 'lost', label: 'Lost' },
          { value: 'found', label: 'Found' },
        ].map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            onClick={() => setFilterType(tab.value)}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors ${
              filterType === tab.value
                ? 'bg-brand-700 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="card h-24 animate-pulse bg-slate-200/70" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={FiFileText}
            title="No reports found"
            description="You have not submitted any reports matching this filter yet."
            action={
              <Link to="/report-lost" className="btn-primary">
                Create a Report
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const img = resolveImageUrl(item.image);
              return (
                <div
                  key={item._id}
                  className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {img ? (
                        <img src={img} alt={item.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] font-medium text-slate-400">
                          No img
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TypeBadge type={item.type} />
                        <StatusBadge status={item.status} />
                        {item.claimStats?.pendingClaims > 0 && (
                          <Link
                            to="/my-claims"
                            className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-200"
                          >
                            {item.claimStats.pendingClaims} Pending Claim
                            {item.claimStats.pendingClaims > 1 ? 's' : ''}
                          </Link>
                        )}
                      </div>
                      <Link
                        to={`/items/${item._id}`}
                        className="mt-1.5 block truncate font-display text-base font-bold text-slate-900 hover:text-brand-700"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        {item.category} · {item.location} · {formatDate(item.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link to={`/items/${item._id}`} className="btn-secondary !px-3 !py-2 !text-xs">
                      <FiEye className="h-3.5 w-3.5" />
                      View &amp; Matches
                    </Link>
                    <Link
                      to={`/reports/${item._id}/edit`}
                      className="btn-secondary !px-3 !py-2 !text-xs"
                    >
                      <FiEdit2 className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id, item.title)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
