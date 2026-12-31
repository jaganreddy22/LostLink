import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiSearch,
  FiFileText,
  FiCpu,
  FiShield,
  FiCheckCircle,
  FiArrowRight,
  FiMapPin,
} from 'react-icons/fi';
import { itemService } from '../services/itemService';
import { ItemCard } from '../components/ItemCard';
import { ItemCardSkeleton } from '../components/UIState';

const STEPS = [
  {
    icon: FiFileText,
    title: 'Report Lost or Found',
    desc: 'Submit details, location, date, optional image, and private identifying clues in under two minutes.',
  },
  {
    icon: FiCpu,
    title: 'Intelligent Matching',
    desc: 'Our weighted 100-point engine compares category, name, keywords, location, and date proximity.',
  },
  {
    icon: FiShield,
    title: 'Verify Ownership Safely',
    desc: 'Claimants share private proof without exposing personal email or phone numbers publicly.',
  },
  {
    icon: FiCheckCircle,
    title: 'Handover & Recovery',
    desc: 'Coordinate safely using in-app messaging and mark the belonging as successfully recovered.',
  },
];

export const LandingPage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState({
    totalReports: 0,
    totalLost: 0,
    totalFound: 0,
    totalRecovered: 0,
    recoveryRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [itemsRes, statsRes] = await Promise.all([
          itemService.getItems({ limit: 6, sort: 'newest' }),
          itemService.getStats(),
        ]);
        setRecentItems(itemsRes.items || []);
        if (statsRes.stats) setStats(statsRes.stats);
      } catch (_err) {
        // Non-blocking on landing page
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/browse?search=${encodeURIComponent(q)}` : '/browse');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-brand-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-sky-100/60 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700">
              <FiMapPin className="h-3.5 w-3.5" />
              Intelligent Lost &amp; Found Network
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Helping lost belongings{' '}
              <span className="text-brand-700">find their way home.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              One centralized platform for campuses, transit stations, offices, and public spaces.
              Report items, discover weighted matches automatically, and verify ownership privately.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-soft sm:flex-row"
            >
              <div className="relative flex-1">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search wallets, phones, keys, locations..."
                  aria-label="Search lost and found items"
                  className="h-11 w-full rounded-xl bg-transparent pl-11 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary h-11 shrink-0 !px-6">
                Search Reports
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/report-lost" className="btn-secondary !px-5">
                I Lost an Item
              </Link>
              <Link to="/report-found" className="btn-primary !px-5">
                I Found an Item
                <FiArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Live Platform Stats */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Total Reports', value: stats.totalReports },
              { label: 'Lost Items', value: stats.totalLost },
              { label: 'Found Items', value: stats.totalFound },
              { label: 'Recovered', value: stats.totalRecovered },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200/80 bg-white/85 p-5 text-center shadow-card backdrop-blur"
              >
                <p className="tabular-nums font-display text-3xl font-extrabold text-slate-900">
                  {loading ? '—' : item.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
            From missing report to verified handover
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Designed around privacy, transparent scoring, and practical real-world recovery.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div key={step.title} className="card relative p-6">
              <span className="tabular-nums absolute right-5 top-5 text-xs font-bold text-slate-300">
                0{index + 1}
              </span>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <step.icon className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Weighted Matching Highlight */}
      <section className="border-y border-slate-200/70 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
                Transparent Algorithm
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                Real 100-point weighted matching, zero guesswork
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Every time a report is viewed, LostLink scores opposite-type items stored in MongoDB
                across five clear dimensions — showing exact reasons and differences.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  80–100 Strong Match
                </span>
                <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                  60–79 Possible Match
                </span>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  40–59 Weak Match
                </span>
              </div>
            </div>

            <div className="card space-y-4 bg-slate-50/60 p-6">
              {[
                { label: 'Category Similarity', pts: 25, color: 'bg-brand-700' },
                { label: 'Item Name Similarity', pts: 25, color: 'bg-brand-600' },
                { label: 'Description Keyword Overlap', pts: 20, color: 'bg-sky-600' },
                { label: 'Location Similarity', pts: 20, color: 'bg-emerald-600' },
                { label: 'Date Proximity', pts: 10, color: 'bg-amber-500' },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="tabular-nums font-bold text-slate-900">{row.pts} pts</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${row.pts * 3.2}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
              Live Feed
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-900">
              Recently reported items
            </h2>
          </div>
          <Link to="/browse" className="btn-secondary !py-2">
            Browse all items
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, idx) => <ItemCardSkeleton key={idx} />)
          ) : recentItems.length > 0 ? (
            recentItems.map((item) => <ItemCard key={item._id} item={item} />)
          ) : (
            <div className="card col-span-full p-10 text-center text-sm text-slate-500">
              No items have been reported yet. Be the first to submit a lost or found report!
            </div>
          )}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-teal-600 px-6 py-12 text-center text-white shadow-soft sm:px-12">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
            Lost something valuable or found an item nearby?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-teal-50 sm:text-base">
            Create a free account to report items, receive automatic match alerts, and manage
            verified ownership claims securely.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-brand-800 shadow-sm hover:bg-teal-50"
            >
              Create Free Account
              <FiArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Explore Reports
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
