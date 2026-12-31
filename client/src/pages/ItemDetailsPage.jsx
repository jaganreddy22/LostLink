import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiCalendar,
  FiMapPin,
  FiTag,
  FiUser,
  FiShield,
  FiCpu,
  FiEdit2,
  FiTrash2,
  FiPackage,
  FiLock,
} from 'react-icons/fi';
import { itemService } from '../services/itemService';
import { claimService } from '../services/claimService';
import { useAuth } from '../context/AuthContext';
import { TypeBadge, StatusBadge } from '../components/StatusBadge';
import { MatchCard } from '../components/MatchCard';
import { ClaimModal } from '../components/ClaimModal';
import { EmptyState } from '../components/UIState';
import { formatDate, resolveImageUrl } from '../utils/formatters';

export const ItemDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [error, setError] = useState('');
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimSubmitting, setClaimSubmitting] = useState(false);

  const loadItemAndMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const itemData = await itemService.getItemById(id);
      setItem(itemData.item);

      setMatchesLoading(true);
      try {
        const matchData = await itemService.getMatches(id, { minScore: 25, limit: 6 });
        setMatches(matchData.matches || []);
      } catch (_err) {
        setMatches([]);
      } finally {
        setMatchesLoading(false);
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load this report.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItemAndMatches();
  }, [loadItemAndMatches]);

  const isOwner = item && user && String(item.reportedBy?._id) === String(user._id);
  const canManage = isOwner || isAdmin;

  const handleClaimSubmit = async (payload) => {
    setClaimSubmitting(true);
    try {
      await claimService.submitClaim(payload);
      toast.success('Ownership claim submitted! Check My Claims for updates.');
      setClaimOpen(false);
      navigate('/my-claims');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this report?')) return;
    try {
      await itemService.deleteItem(id);
      toast.success('Report deleted.');
      navigate('/my-reports');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete report.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="card h-96 animate-pulse bg-slate-200/70" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={FiPackage}
          title="Report unavailable"
          description={error || 'This item report may have been deleted or removed.'}
          action={
            <Link to="/browse" className="btn-primary">
              Back to Browse
            </Link>
          }
        />
      </div>
    );
  }

  const imageSrc = resolveImageUrl(item.image);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/browse"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <FiArrowLeft className="h-4 w-4" />
        Back to Browse Reports
      </Link>

      {/* Main Details Card */}
      <div className="card overflow-hidden">
        <div className="grid lg:grid-cols-5">
          {/* Image Column */}
          <div className="relative bg-slate-100 lg:col-span-2">
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={item.title}
                className="h-full min-h-[280px] w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-slate-400">
                <FiPackage className="mb-2 h-12 w-12" />
                <span className="text-sm font-medium">No photo provided</span>
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="flex flex-col p-6 sm:p-8 lg:col-span-3">
            <div className="flex flex-wrap items-center gap-2">
              <TypeBadge type={item.type} />
              <StatusBadge status={item.status} />
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                <FiTag className="h-3 w-3" />
                {item.category}
              </span>
              {item.isDemo && (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                  Demo Seed Data
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {item.title}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {item.description}
            </p>

            {/* Metadata Grid */}
            <div className="mt-6 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <FiMapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {item.type === 'lost' ? 'Last Seen Location' : 'Found Location'}
                  </p>
                  <p className="text-sm font-semibold text-slate-800">{item.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FiCalendar className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {item.type === 'lost' ? 'Date Lost' : 'Date Found'}
                  </p>
                  <p className="text-sm font-semibold text-slate-800">{formatDate(item.date)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FiUser className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Reported By
                  </p>
                  <p className="text-sm font-semibold text-slate-800">
                    {item.reportedBy?.name || 'LostLink Member'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FiLock className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Contact Privacy
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    Protected via in-app claim messaging
                  </p>
                </div>
              </div>
            </div>

            {/* Private identifying features shown only to owner or admin */}
            {canManage && item.identifyingFeatures && (
              <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-800">
                  <FiShield className="h-3.5 w-3.5" />
                  Your Private Verification Notes (Hidden from public)
                </p>
                <p className="mt-1.5 text-sm text-brand-900">{item.identifyingFeatures}</p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
              {canManage ? (
                <>
                  <Link to={`/reports/${item._id}/edit`} className="btn-secondary">
                    <FiEdit2 className="h-4 w-4" />
                    Edit Report
                  </Link>
                  <button type="button" onClick={handleDelete} className="btn-danger">
                    <FiTrash2 className="h-4 w-4" />
                    Delete Report
                  </button>
                </>
              ) : item.status !== 'recovered' ? (
                isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => setClaimOpen(true)}
                    className="btn-primary !px-6"
                  >
                    <FiShield className="h-4 w-4" />
                    {item.type === 'found' ? 'Claim Ownership' : 'I Found / Match This Item'}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: { pathname: `/items/${id}` } }}
                    className="btn-primary !px-6"
                  >
                    Log in to Submit Claim
                  </Link>
                )
              ) : (
                <div className="rounded-xl bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-700">
                  This item has been successfully recovered!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Intelligent Matches Section */}
      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-700">
              <FiCpu className="h-4 w-4" />
              Intelligent Matching Engine
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
              Potential {item.type === 'lost' ? 'Found' : 'Lost'} Matches
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Weighted out of 100 points: Category (25), Name (25), Description (20), Location (20),
              Date Proximity (10).
            </p>
          </div>
        </div>

        {matchesLoading ? (
          <div className="space-y-4">
            <div className="card h-40 animate-pulse bg-slate-200/70" />
            <div className="card h-40 animate-pulse bg-slate-200/70" />
          </div>
        ) : matches.length > 0 ? (
          <div className="space-y-4">
            {matches.map((match) => (
              <MatchCard key={match.item._id} match={match} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FiCpu}
            title="No strong matches detected yet"
            description={`When new ${
              item.type === 'lost' ? 'found' : 'lost'
            } reports are submitted with similar details, LostLink will automatically score and surface them here.`}
          />
        )}
      </section>

      <ClaimModal
        item={item}
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        onSubmit={handleClaimSubmit}
        submitting={claimSubmitting}
      />
    </div>
  );
};
