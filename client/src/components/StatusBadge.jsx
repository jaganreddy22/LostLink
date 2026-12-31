import React from 'react';

const TYPE_STYLES = {
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
  found: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const STATUS_STYLES = {
  active: 'bg-teal-50 text-teal-700 border-teal-200',
  claimed: 'bg-amber-50 text-amber-700 border-amber-200',
  recovered: 'bg-sky-50 text-sky-700 border-sky-200',
  removed: 'bg-slate-100 text-slate-600 border-slate-300',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LABELS = {
  lost: 'Lost',
  found: 'Found',
  active: 'Active',
  claimed: 'Claimed',
  recovered: 'Recovered',
  removed: 'Removed',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const TypeBadge = ({ type, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
      TYPE_STYLES[type] || 'bg-slate-100 text-slate-700 border-slate-200'
    } ${className}`}
  >
    <span
      className={`h-1.5 w-1.5 rounded-full ${
        type === 'lost' ? 'bg-rose-500' : 'bg-emerald-500'
      }`}
    />
    {LABELS[type] || type}
  </span>
);

export const StatusBadge = ({ status, className = '' }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
      STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
    } ${className}`}
  >
    {LABELS[status] || status}
  </span>
);
