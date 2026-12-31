import React from 'react';

export const ItemCardSkeleton = () => (
  <div className="card overflow-hidden">
    <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
    <div className="space-y-3 p-5">
      <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
      <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
      <div className="space-y-1.5">
        <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-100" />
      </div>
      <div className="border-t border-slate-100 pt-3">
        <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
    {Icon && (
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon className="h-7 w-7" />
      </div>
    )}
    <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const StatCard = ({ label, value, icon: Icon, accent = 'brand', hint }) => {
  const accentMap = {
    brand: 'bg-brand-50 text-brand-700',
    rose: 'bg-rose-50 text-rose-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="tabular-nums mt-2 font-display text-3xl font-extrabold text-slate-900">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentMap[accent] || accentMap.brand}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
};
