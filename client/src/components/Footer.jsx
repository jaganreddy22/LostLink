import React from 'react';
import { Link } from 'react-router-dom';
import { FiLink } from 'react-icons/fi';

export const Footer = () => (
  <footer className="mt-auto border-t border-slate-200 bg-white">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-700 text-white">
              <FiLink className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-extrabold text-slate-900">
              Lost<span className="text-brand-700">Link</span>
            </span>
          </Link>
          <p className="mt-3 max-w-md text-sm text-slate-500">
            Helping lost belongings find their way home. A centralized, intelligent lost and found
            network powered by weighted matching and verified ownership claims.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Explore</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li>
              <Link to="/browse" className="hover:text-brand-700">
                Browse Reports
              </Link>
            </li>
            <li>
              <Link to="/report-lost" className="hover:text-brand-700">
                Report Lost Item
              </Link>
            </li>
            <li>
              <Link to="/report-found" className="hover:text-brand-700">
                Report Found Item
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Trust &amp; Safety</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li>Private ownership verification</li>
            <li>Masked contact details</li>
            <li>Admin-moderated listings</li>
          </ul>
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
        <p>© {new Date().getFullYear()} LostLink – Intelligent Lost &amp; Found Network.</p>
        <p>Built with MongoDB, Express.js, React.js &amp; Node.js</p>
      </div>
    </div>
  </footer>
);
