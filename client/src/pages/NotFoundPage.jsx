import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
    <p className="font-display text-6xl font-extrabold text-brand-700">404</p>
    <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">Page not found</h1>
    <p className="mt-2 text-sm text-slate-500">
      The link you followed may be misplaced — just like the items we help recover.
    </p>
    <Link to="/" className="btn-primary mt-6">
      Return Home
    </Link>
  </div>
);
