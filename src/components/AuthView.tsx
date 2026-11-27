import { useEffect, useState } from 'react';
import { Eye, EyeOff, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../types/patient';

interface AuthViewProps {
  currentUser: AuthUser | null;
  statusMessage: string | null;
  onAuthSuccess: (user: AuthUser, token: string) => void;
  onLogout: () => Promise<void>;
  onReturnToDashboard: () => void;
}

export function AuthView({
  currentUser,
  statusMessage,
  onAuthSuccess,
  onLogout,
  onReturnToDashboard,
}: AuthViewProps) {
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/auth/status');
        if (res.ok && active) {
          const data = await res.json();
          setAdminConfigured(Boolean(data?.configured));
          if (typeof data?.username === 'string' && data.username.trim()) {
            setUsername(data.username.trim());
          }
        }
      } catch {
        // Default to standard login view if status request fails
      } finally {
        if (active) {
          setCheckingStatus(false);
        }
      }
    };
    void loadStatus();
    return () => {
      active = false;
    };
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = adminConfigured ? '/api/auth/login' : '/api/auth/setup-admin';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Login failed. Please check your credentials.');
        return;
      }

      setPassword('');
      setAdminConfigured(true);
      onAuthSuccess(data.user, data.token);
    } catch {
      setError('Unable to reach the authentication server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (currentUser) {
    return (
      <div className="mx-auto max-w-lg py-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Admin Session</h1>
            <p className="mt-1 text-sm text-slate-500">
              You are signed in as administrator for the Medical Data Analytics Dashboard.
            </p>
          </div>

          <dl className="mt-5 divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-500">Username</dt>
              <dd className="font-mono text-xs font-medium text-slate-900">{currentUser.username}</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium text-slate-900">Administrator</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-500">Session Status</dt>
              <dd className="font-medium text-emerald-700">Authenticated</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onReturnToDashboard}
              className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap"
            >
              Open Overview
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {adminConfigured ? 'Admin Login' : 'Set Admin Password'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {adminConfigured
              ? 'Sign in with your administrator username and password.'
              : 'First-run setup: choose your administrator password to enable Admin Login.'}
          </p>
        </div>

        {statusMessage && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700"
          >
            {statusMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {checkingStatus ? (
          <div className="space-y-3 py-4">
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="mb-1.5 block text-xs font-medium text-slate-700">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                minLength={2}
                maxLength={64}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                autoComplete="username"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={adminConfigured ? 'Enter admin password' : 'Set admin password (min 6 chars)'}
                  autoComplete={adminConfigured ? 'current-password' : 'new-password'}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {adminConfigured ? (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Signing In...' : 'Login'}
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Saving & Signing In...' : 'Set Password & Login'}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
