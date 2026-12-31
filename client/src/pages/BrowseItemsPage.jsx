import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { FiSearch, FiFilter, FiX, FiInbox } from 'react-icons/fi';
import { itemService } from '../services/itemService';
import { useDebounce } from '../hooks/useDebounce';
import { ITEM_CATEGORIES } from '../utils/constants';
import { ItemCard } from '../components/ItemCard';
import { ItemCardSkeleton, EmptyState } from '../components/UIState';
import { Pagination } from '../components/Pagination';

export const BrowseItemsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [type, setType] = useState(searchParams.get('type') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedSearch = useDebounce(search, 300);
  const debouncedLocation = useDebounce(location, 300);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        setError('');
        const params = {
          page,
          limit: 9,
          sort,
        };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (type) params.type = type;
        if (category && category !== 'all') params.category = category;
        if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;

        const data = await itemService.getItems(params);
        setItems(data.items || []);
        setPagination(data.pagination || { total: 0, page: 1, pages: 1 });

        const nextQuery = {};
        Object.entries(params).forEach(([k, v]) => {
          if (k !== 'limit' && v !== '' && v !== undefined) {
            nextQuery[k] = String(v);
          }
        });
        setSearchParams(nextQuery, { replace: true });
      } catch (err) {
        setError(err.friendlyMessage || 'Failed to load items.');
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, [debouncedSearch, type, category, debouncedLocation, dateFrom, dateTo, sort, page, setSearchParams]);

  const resetFilters = () => {
    setSearch('');
    setType('');
    setCategory('all');
    setLocation('');
    setDateFrom('');
    setDateTo('');
    setSort('newest');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    search || type || (category && category !== 'all') || location || dateFrom || dateTo
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Browse Lost &amp; Found Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter by category, location, or date, and inspect intelligent matches.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/report-lost" className="btn-secondary !py-2">
            Report Lost
          </Link>
          <Link to="/report-found" className="btn-primary !py-2">
            Report Found
          </Link>
        </div>
      </div>

      {/* Filters Card */}
      <div className="card mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-800">
            <FiFilter className="h-4 w-4 text-brand-700" />
            Search &amp; Filters
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <FiX className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          )}
        </div>

        {/* Type Pills */}
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            { value: '', label: 'All Reports' },
            { value: 'lost', label: 'Lost Items' },
            { value: 'found', label: 'Found Items' },
          ].map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => {
                setType(tab.value);
                setPage(1);
              }}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors ${
                type === tab.value
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="input-field pl-10"
              placeholder="Keywords (e.g., iPhone, wallet, keys)..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search keywords"
            />
          </div>

          <select
            className="input-field"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="input-field"
            placeholder="Location..."
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by location"
          />

          <select
            className="input-field"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort items"
          >
            <option value="newest">Newest Reported</option>
            <option value="oldest">Oldest Reported</option>
            <option value="date_desc">Latest Incident Date</option>
            <option value="date_asc">Earliest Incident Date</option>
          </select>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="date-from" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Date From
            </label>
            <input
              id="date-from"
              type="date"
              className="input-field !py-2"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div>
            <label htmlFor="date-to" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Date To
            </label>
            <input
              id="date-to"
              type="date"
              className="input-field !py-2"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <p className="text-xs text-slate-500">
              Showing <span className="tabular-nums font-bold text-slate-800">{items.length}</span> of{' '}
              <span className="tabular-nums font-bold text-slate-800">{pagination.total}</span>{' '}
              matching report{pagination.total === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => <ItemCardSkeleton key={idx} />)
        ) : items.length > 0 ? (
          items.map((item) => <ItemCard key={item._id} item={item} />)
        ) : (
          <div className="col-span-full">
            <EmptyState
              icon={FiInbox}
              title="No matching reports found"
              description="Try widening your search keywords, date range, or location filter — or submit a new report so our matching engine can alert you."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {hasActiveFilters && (
                    <button type="button" onClick={resetFilters} className="btn-secondary">
                      Reset Filters
                    </button>
                  )}
                  <Link to="/report-lost" className="btn-primary">
                    Report Lost Item
                  </Link>
                </div>
              }
            />
          </div>
        )}
      </div>

      {!loading && (
        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          onPageChange={(next) => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}
    </div>
  );
};
