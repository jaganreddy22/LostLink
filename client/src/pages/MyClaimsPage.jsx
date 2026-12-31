import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiCheck,
  FiX,
  FiSend,
  FiMessageSquare,
  FiShield,
  FiCheckCircle,
  FiInbox,
} from 'react-icons/fi';
import { claimService } from '../services/claimService';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { StatusBadge, TypeBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/UIState';
import { formatDate, formatRelativeTime } from '../utils/formatters';

const ClaimCard = ({ claim, mode, currentUserId, onStatusChange, onSendMessage }) => {
  const [messageText, setMessageText] = useState('');
  const [showThread, setShowThread] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const handleAction = async (status) => {
    try {
      setBusy(true);
      await onStatusChange(claim._id, {
        status,
        ...(status === 'recovered'
          ? { handoverNotes: reviewNotes.trim() || 'Handover completed safely.' }
          : { reviewNotes: reviewNotes.trim() }),
      });
      setReviewNotes('');
    } finally {
      setBusy(false);
    }
  };

  const handleMessageSubmit = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    try {
      setBusy(true);
      await onSendMessage(claim._id, messageText.trim());
      setMessageText('');
      setShowThread(true);
    } finally {
      setBusy(false);
    }
  };

  const counterparty = mode === 'submitted' ? claim.owner?.name : claim.claimant?.name;

  return (
    <div className="card overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={claim.status} />
            {claim.item?.type && <TypeBadge type={claim.item.type} />}
            <span className="text-xs text-slate-400">
              Submitted {formatDate(claim.createdAt)}
            </span>
          </div>
          <Link
            to={claim.item?._id ? `/items/${claim.item._id}` : '#'}
            className="mt-2 block font-display text-lg font-bold text-slate-900 hover:text-brand-700"
          >
            {claim.item?.title || 'Item Report'}
          </Link>
          <p className="mt-0.5 text-xs text-slate-500">
            {mode === 'submitted' ? 'Reporter: ' : 'Claimant: '}
            <span className="font-semibold text-slate-700">{counterparty || 'Member'}</span>
            {claim.item?.location ? ` · ${claim.item.location}` : ''}
          </p>
        </div>
      </div>

      {/* Private verification details */}
      <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <FiShield className="h-3.5 w-3.5 text-brand-700" />
          Private Ownership Verification Details
        </p>
        <p className="mt-1.5 text-sm text-slate-800">{claim.verificationDetails}</p>
        {claim.proofReference && (
          <p className="mt-2 text-xs text-slate-600">
            <span className="font-semibold">Proof note:</span> {claim.proofReference}
          </p>
        )}
      </div>

      {/* Review / Handover Notes */}
      {(claim.reviewNotes || claim.handoverNotes) && (
        <div className="mt-3 rounded-xl bg-brand-50/70 px-4 py-3 text-xs text-brand-900">
          {claim.reviewNotes && (
            <p>
              <span className="font-bold">Review note:</span> {claim.reviewNotes}
            </p>
          )}
          {claim.handoverNotes && (
            <p className={claim.reviewNotes ? 'mt-1' : ''}>
              <span className="font-bold">Handover record:</span> {claim.handoverNotes}
              {claim.recoveredAt ? ` (${formatDate(claim.recoveredAt)})` : ''}
            </p>
          )}
        </div>
      )}

      {/* Owner Review Actions */}
      {mode === 'received' && ['pending', 'approved'].includes(claim.status) && (
        <div className="mt-4 space-y-3 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
          <input
            type="text"
            className="input-field !py-2 !text-xs"
            placeholder={
              claim.status === 'pending'
                ? 'Optional note for approval or rejection...'
                : 'Optional handover note (e.g. Returned at campus security desk)...'
            }
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {claim.status === 'pending' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction('approved')}
                  className="btn-primary !py-2 !text-xs"
                >
                  <FiCheck className="h-3.5 w-3.5" />
                  Approve Claim
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction('rejected')}
                  className="btn-danger !py-2 !text-xs"
                >
                  <FiX className="h-3.5 w-3.5" />
                  Reject Claim
                </button>
              </>
            )}
            {claim.status === 'approved' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction('recovered')}
                className="btn-primary !bg-sky-600 !py-2 !text-xs hover:!bg-sky-700"
              >
                <FiCheckCircle className="h-3.5 w-3.5" />
                Record Handover &amp; Mark Recovered
              </button>
            )}
          </div>
        </div>
      )}

      {/* In-app Secure Messaging */}
      <div className="mt-4 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setShowThread((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800"
        >
          <FiMessageSquare className="h-4 w-4" />
          {showThread ? 'Hide' : 'Open'} In-App Messages ({claim.messages?.length || 0})
        </button>

        {showThread && (
          <div className="mt-3 space-y-3">
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
              {claim.messages?.length > 0 ? (
                claim.messages.map((msg) => {
                  const isMine = String(msg.sender?._id || msg.sender) === String(currentUserId);
                  return (
                    <div
                      key={msg._id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                          isMine
                            ? 'bg-brand-700 text-white'
                            : 'border border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        <p className="font-medium leading-relaxed">{msg.text}</p>
                      </div>
                      <span className="mt-0.5 text-[10px] text-slate-400">
                        {isMine ? 'You' : msg.sender?.name || 'Member'} ·{' '}
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="py-3 text-center text-xs text-slate-400">
                  No messages yet. Coordinate verification or safe handover here without sharing
                  private emails or phone numbers.
                </p>
              )}
            </div>

            <form onSubmit={handleMessageSubmit} className="flex gap-2">
              <input
                type="text"
                className="input-field !py-2 !text-xs"
                placeholder="Write a message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                maxLength={800}
              />
              <button
                type="submit"
                disabled={busy || !messageText.trim()}
                className="btn-primary !px-4 !py-2 !text-xs"
              >
                <FiSend className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export const MyClaimsPage = () => {
  const { user } = useAuth();
  const { fetchNotifications } = useNotifications();
  const [activeTab, setActiveTab] = useState('submitted');
  const [submitted, setSubmitted] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadClaims = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await claimService.getMyClaims();
      setSubmitted(data.submitted || []);
      setReceived(data.received || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load claims.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const handleStatusChange = async (claimId, payload) => {
    try {
      const data = await claimService.updateClaimStatus(claimId, payload);
      toast.success(data.message || 'Claim updated.');
      fetchNotifications();
      await loadClaims();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update claim status.');
    }
  };

  const handleSendMessage = async (claimId, text) => {
    try {
      const data = await claimService.sendMessage(claimId, text);
      const replaceClaim = (list) =>
        list.map((c) => (c._id === claimId ? data.claim : c));
      setSubmitted(replaceClaim);
      setReceived(replaceClaim);
      toast.success('Message sent.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not send message.');
    }
  };

  const list = activeTab === 'submitted' ? submitted : received;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">
          Claims &amp; Recovery Center
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track submitted claims, verify ownership requests on your reports, and coordinate safe
          handovers privately.
        </p>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('submitted')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'submitted'
              ? 'bg-brand-700 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          }`}
        >
          Submitted by Me ({submitted.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('received')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'received'
              ? 'bg-brand-700 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          }`}
        >
          Received on My Reports ({received.length})
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card h-44 animate-pulse bg-slate-200/70" />
          ))
        ) : list.length === 0 ? (
          <EmptyState
            icon={FiInbox}
            title={
              activeTab === 'submitted'
                ? 'No submitted claims yet'
                : 'No incoming claims to review'
            }
            description={
              activeTab === 'submitted'
                ? 'Browse reports or view your potential matches to submit a private ownership claim.'
                : 'When someone claims one of your reported items, their private verification details appear here.'
            }
            action={
              activeTab === 'submitted' && (
                <Link to="/browse" className="btn-primary">
                  Browse Items
                </Link>
              )
            }
          />
        ) : (
          list.map((claim) => (
            <ClaimCard
              key={claim._id}
              claim={claim}
              mode={activeTab}
              currentUserId={user?._id}
              onStatusChange={handleStatusChange}
              onSendMessage={handleSendMessage}
            />
          ))
        )}
      </div>
    </div>
  );
};
