import { ASSET_BASE_URL } from './constants';

export const resolveImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${ASSET_BASE_URL}${normalized}`;
};

export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatRelativeTime = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  const diffMs = Date.now() - d.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(dateValue);
};

export const toDateInputValue = (dateValue) => {
  if (!dateValue) return new Date().toISOString().slice(0, 10);
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const getScoreBadgeStyle = (score) => {
  if (score >= 80) {
    return {
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-700',
      bar: 'bg-emerald-500',
      ring: 'text-emerald-600',
    };
  }
  if (score >= 60) {
    return {
      bg: 'bg-sky-50 border-sky-200',
      text: 'text-sky-700',
      bar: 'bg-sky-500',
      ring: 'text-sky-600',
    };
  }
  if (score >= 40) {
    return {
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-700',
      bar: 'bg-amber-500',
      ring: 'text-amber-600',
    };
  }
  return {
    bg: 'bg-slate-100 border-slate-200',
    text: 'text-slate-600',
    bar: 'bg-slate-400',
    ring: 'text-slate-500',
  };
};
