import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { itemService } from '../services/itemService';
import { ItemForm } from '../components/ItemForm';
import { useNotifications } from '../context/NotificationContext';

export const ReportLostPage = () => {
  const navigate = useNavigate();
  const { fetchNotifications } = useNotifications();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (formData) => {
    try {
      setSubmitting(true);
      const data = await itemService.createItem(formData);
      toast.success(
        data.topMatchesCount > 0
          ? `Report published! We found ${data.topMatchesCount} potential match(es).`
          : 'Lost item report published successfully!'
      );
      fetchNotifications();
      navigate(`/items/${data.item._id}`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not submit lost item report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 text-xs font-semibold text-rose-700">
          Lost Item Report
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900">
          Report a Lost Belonging
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Share clear details so our intelligent matching engine can instantly compare it with found
          reports.
        </p>
      </div>

      <ItemForm
        type="lost"
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Publish Lost Report"
      />
    </div>
  );
};
