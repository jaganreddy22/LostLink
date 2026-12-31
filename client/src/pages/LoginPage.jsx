import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiLink, FiMail, FiLock } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    try {
      setSubmitting(true);
      const data = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      navigate(data.user.role === 'admin' && redirectTo === '/dashboard' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(err.friendlyMessage || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setError('');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
          <FiLink className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Welcome back to LostLink
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Sign in to track reports, matches, and ownership claims.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6 sm:p-8" noValidate>
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="label-text">
            Email Address
          </label>
          <div className="relative">
            <FiMail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="input-field pl-10"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="label-text">
            Password
          </label>
          <div className="relative">
            <FiLock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="input-field pl-10"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full">
          {submitting ? 'Signing in...' : 'Log In'}
        </button>

        {/* Clearly labeled demo accounts helper */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Seeded Demo Accounts
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fillDemo('aarav@lostlink.demo')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-brand-400 hover:text-brand-700"
            >
              User: Aarav
            </button>
            <button
              type="button"
              onClick={() => fillDemo('priya@lostlink.demo')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-brand-400 hover:text-brand-700"
            >
              User: Priya
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@lostlink.demo')}
              className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
            >
              Admin Demo
            </button>
          </div>
        </div>

        <p className="pt-1 text-center text-sm text-slate-600">
          New to LostLink?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:text-brand-800">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
};
