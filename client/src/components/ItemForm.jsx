import React, { useState } from 'react';
import { FiUploadCloud, FiX, FiShield } from 'react-icons/fi';
import { ITEM_CATEGORIES, ITEM_STATUSES } from '../utils/constants';
import { resolveImageUrl, toDateInputValue } from '../utils/formatters';

export const ItemForm = ({
  type,
  initialValues = null,
  onSubmit,
  submitting = false,
  submitLabel,
  allowStatusEdit = false,
}) => {
  const [title, setTitle] = useState(initialValues?.title || '');
  const [category, setCategory] = useState(initialValues?.category || ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState(initialValues?.description || '');
  const [location, setLocation] = useState(initialValues?.location || '');
  const [date, setDate] = useState(toDateInputValue(initialValues?.date));
  const [identifyingFeatures, setIdentifyingFeatures] = useState(
    initialValues?.identifyingFeatures || ''
  );
  const [status, setStatus] = useState(initialValues?.status || 'active');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(
    initialValues?.image ? resolveImageUrl(initialValues.image) : ''
  );
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or less.');
      return;
    }

    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreviewUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 2) {
      setError('Please enter a descriptive item name (at least 2 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide at least 10 characters in the description.');
      return;
    }
    if (location.trim().length < 2) {
      setError('Please specify where the item was lost or found.');
      return;
    }
    if (!date) {
      setError('Please select a valid date.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('category', category);
    formData.append('type', initialValues?.type || type);
    formData.append('description', description.trim());
    formData.append('location', location.trim());
    formData.append('date', date);
    formData.append('identifyingFeatures', identifyingFeatures.trim());
    formData.append('status', status);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    await onSubmit(formData);
  };

  const effectiveType = initialValues?.type || type;
  const isLost = effectiveType === 'lost';

  return (
    <form onSubmit={handleSubmit} className="card space-y-6 p-6 sm:p-8" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="item-title" className="label-text">
            Item Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="item-title"
            type="text"
            className="input-field"
            placeholder={
              isLost
                ? 'e.g. Black iPhone 14 Pro, Brown Leather Wallet'
                : 'e.g. Silver Honda Keys with Red Tag'
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
          />
        </div>

        <div>
          <label htmlFor="item-category" className="label-text">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            id="item-category"
            className="input-field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="item-date" className="label-text">
            {isLost ? 'Date Lost' : 'Date Found'} <span className="text-rose-500">*</span>
          </label>
          <input
            id="item-date"
            type="date"
            className="input-field"
            value={date}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="item-location" className="label-text">
            {isLost ? 'Last Seen Location' : 'Found Location'}{' '}
            <span className="text-rose-500">*</span>
          </label>
          <input
            id="item-location"
            type="text"
            className="input-field"
            placeholder="e.g. Central Library 2nd Floor, City Railway Station Platform 2"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="item-description" className="label-text">
            Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="item-description"
            rows={4}
            className="input-field resize-y"
            placeholder="Include color, brand, size, case/cover details, or nearby landmarks to help our intelligent matching engine identify pairs."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1500}
            required
          />
          <p className="mt-1 text-xs text-slate-400">
            Tip: Clear keywords (brand, color, model, specific area) improve match accuracy.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="item-features" className="label-text flex items-center gap-1.5">
            <FiShield className="h-4 w-4 text-brand-700" />
            Private Identifying Characteristics{' '}
            <span className="text-xs font-normal text-slate-400">(optional, kept private)</span>
          </label>
          <textarea
            id="item-features"
            rows={2}
            className="input-field resize-y"
            placeholder="e.g. Engraved initials, lock-screen wallpaper, card ending in 4419, unique scratch mark..."
            value={identifyingFeatures}
            onChange={(e) => setIdentifyingFeatures(e.target.value)}
            maxLength={600}
          />
          <p className="mt-1 text-xs text-slate-500">
            Never shown publicly. Used only by you and admins to verify ownership claims.
          </p>
        </div>

        {(allowStatusEdit || !isLost) && (
          <div>
            <label htmlFor="item-status" className="label-text">
              Current Item Status
            </label>
            <select
              id="item-status"
              className="input-field"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {ITEM_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sm:col-span-2">
          <span className="label-text">Item Photo (optional, max 5 MB)</span>
          {previewUrl ? (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              <img
                src={previewUrl}
                alt="Item preview"
                className="h-56 w-full object-contain p-2"
              />
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove image"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/30">
              <FiUploadCloud className="mb-2 h-8 w-8 text-brand-700" />
              <span className="text-sm font-semibold text-slate-700">
                Click to upload an image
              </span>
              <span className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP up to 5 MB</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <button type="submit" disabled={submitting} className="btn-primary !px-6">
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Saving report...
            </>
          ) : (
            submitLabel || (isLost ? 'Submit Lost Report' : 'Submit Found Report')
          )}
        </button>
      </div>
    </form>
  );
};
