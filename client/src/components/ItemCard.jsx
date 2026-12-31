import React from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiMapPin, FiTag, FiArrowRight, FiPackage } from 'react-icons/fi';
import { TypeBadge, StatusBadge } from './StatusBadge';
import { formatDate, resolveImageUrl } from '../utils/formatters';

export const ItemCard = ({ item }) => {
  const imageSrc = resolveImageUrl(item.image);

  return (
    <Link to={`/items/${item._id}`} className="card-interactive group flex flex-col overflow-hidden">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-400">
            <FiPackage className="mb-1.5 h-10 w-10" />
            <span className="text-xs font-medium">No image attached</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <TypeBadge type={item.type} className="bg-white/95 backdrop-blur" />
        </div>
        {item.status !== 'active' && (
          <div className="absolute right-3 top-3">
            <StatusBadge status={item.status} className="bg-white/95 backdrop-blur" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-brand-700">
          <FiTag className="h-3.5 w-3.5 shrink-0" />
          <span>{item.category}</span>
        </div>

        <h3 className="mb-2 line-clamp-1 font-display text-base font-bold text-slate-900 group-hover:text-brand-700">
          {item.title}
        </h3>

        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-auto space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <FiMapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <FiCalendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{formatDate(item.date)}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-brand-700 transition-transform group-hover:translate-x-0.5">
              View
              <FiArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};
