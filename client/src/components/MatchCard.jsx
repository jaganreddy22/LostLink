import React from 'react';
import { Link } from 'react-router-dom';
import {
  FiCheckCircle,
  FiAlertCircle,
  FiArrowRight,
  FiMapPin,
  FiCalendar,
} from 'react-icons/fi';
import { TypeBadge } from './StatusBadge';
import { formatDate, getScoreBadgeStyle, resolveImageUrl } from '../utils/formatters';

const FACTOR_LABELS = {
  category: 'Category',
  title: 'Item Name',
  description: 'Description',
  location: 'Location',
  date: 'Date Proximity',
};

export const MatchCard = ({ match }) => {
  const { item, totalScore, classification, breakdown, reasons, differences } = match;
  const style = getScoreBadgeStyle(totalScore);
  const imageSrc = resolveImageUrl(item.image);

  return (
    <div className="card overflow-hidden p-5 transition-shadow hover:shadow-card-hover">
      <div className="flex flex-col gap-5 sm:flex-row">
        {/* Thumbnail */}
        <Link
          to={`/items/${item._id}`}
          className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-40"
        >
          {imageSrc ? (
            <img src={imageSrc} alt={item.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs font-medium text-slate-400">
              No image
            </div>
          )}
          <div className="absolute left-2 top-2">
            <TypeBadge type={item.type} className="bg-white/95" />
          </div>
        </Link>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                to={`/items/${item._id}`}
                className="font-display text-lg font-bold text-slate-900 hover:text-brand-700"
              >
                {item.title}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <FiMapPin className="h-3.5 w-3.5" />
                  {item.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <FiCalendar className="h-3.5 w-3.5" />
                  {formatDate(item.date)}
                </span>
              </div>
            </div>

            <div className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 ${style.bg}`}>
              <span className={`tabular-nums font-display text-xl font-extrabold ${style.text}`}>
                {totalScore}%
              </span>
              <span className={`text-xs font-semibold ${style.text}`}>{classification}</span>
            </div>
          </div>

          {/* Factor breakdown bars */}
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-5">
            {Object.entries(breakdown).map(([key, metric]) => {
              const pct = metric.max > 0 ? Math.round((metric.score / metric.max) * 100) : 0;
              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-600">{FACTOR_LABELS[key]}</span>
                    <span className="tabular-nums font-semibold text-slate-800">
                      {metric.score}/{metric.max}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reasons & Differences */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {reasons?.length > 0 && (
              <div className="rounded-xl bg-emerald-50/60 p-3">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Why it matches
                </p>
                <ul className="space-y-1">
                  {reasons.slice(0, 3).map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                      <FiCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {differences?.length > 0 && (
              <div className="rounded-xl bg-amber-50/60 p-3">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Key differences
                </p>
                <ul className="space-y-1">
                  {differences.slice(0, 3).map((diff, idx) => (
                    <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                      <FiAlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{diff}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <Link to={`/items/${item._id}`} className="btn-secondary !py-2 !text-xs">
              View Matching Report
              <FiArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
