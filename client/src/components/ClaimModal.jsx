import React, { useState } from 'react';
import { FiLock, FiX } from 'react-icons/fi';

export const ClaimModal = ({ item, open, onClose, onSubmit, submitting }) => {
  const [verificationDetails, setVerificationDetails] = useState('');
  const [proofReference, setProofReference] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (verificationDetails.trim().length < 10) {
      setError('Please describe at least 10 characters of private identifying proof.');
      return;
    }
    try {
      await onSubmit({
        itemId: item._id,
        verificationDetails: verificationDetails.trim(),
        proofReference: proofReference.trim(),
      });
      setVerificationDetails('');
      setProofReference('');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not submit claim.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="claim-modal-title" className="font-display text-lg font-bold text-slate-900">
              Submit Ownership Claim
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              For: <span className="font-semibold text-slate-700">{item?.title}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="flex items-start gap-2.5 rounded-xl bg-brand-50 p-3.5 text-xs text-brand-800">
            <FiLock className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <span>
              Your verification details are strictly private and visible only to the item reporter
              and platform administrators. No personal email or phone is exposed publicly.
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="claim-verification" className="label-text">
              Identifying Proof / Verification Details <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="claim-verification"
              rows={4}
              className="input-field resize-y"
              placeholder="Provide details not shown publicly (e.g., wallpaper, engraving, serial suffix, contents inside wallet/bag, exact time lost)..."
              value={verificationDetails}
              onChange={(e) => setVerificationDetails(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="claim-proof-ref" className="label-text">
              Optional Proof Note / Reference
            </label>
            <input
              id="claim-proof-ref"
              type="text"
              className="input-field"
              placeholder="e.g. Have original purchase receipt / spare key available"
              value={proofReference}
              onChange={(e) => setProofReference(e.target.value)}
              maxLength={300}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit Claim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
