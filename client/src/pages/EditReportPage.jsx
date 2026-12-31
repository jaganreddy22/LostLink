import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft } from 'react-icons/fi';
import { itemService } from '../services/itemService';
import { ItemForm } from '../components/ItemForm';
import { useAuth } from '../context/AuthContext';

export const EditReportPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadItem = async () => {
      try {
        setLoading(true);
        const data = await itemService.getItemById(id);
        const isOwner = user && String(data.item.reportedBy?._id) === String(user._id);
        if (!isOwner && !isAdmin) {
          setError('You are not authorized to edit this report.');
        } else {
          setItem(data.item);
        }
      } catch (err) {
        setError(err.friendlyMessage || 'Could not load report.');
      } finally {
        setLoading(false);
      }
    };
    loadItem();
  }, [id, user, isAdmin]);

  const handleUpdate = async (formData) => {
    try {
      setSubmitting(true);
      await itemService.updateItem(id, formData);
      toast.success('Report updated successfully.');
      navigate(`/items/${id}`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="card h-96 animate-pulse bg-slate-200/70" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
          {error || 'Report not found.'}
        </p>
        <Link to="/my-reports" className="btn-secondary mt-5">
          Back to My Reports
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={`/items/${id}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <FiArrowLeft className="h-4 w-4" />
        Back to Report
      </Link>
      <h1 className="font-display text-3xl font-extrabold text-slate-900">Edit Report</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Update details, status, or photo for <span className="font-semibold">{item.title}</span>.
      </p>
      <ItemForm
        type={item.type}
        initialValues={item}
        onSubmit={handleUpdate}
        submitting={submitting}
        submitLabel="Save Changes"
        allowStatusEdit
      />
    </div>
  );
};
