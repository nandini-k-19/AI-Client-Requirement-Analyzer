import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [role, setRole] = useState('client');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (isForgot) {
      setSubmitting(true);
      try {
        const res = await api.forgotPassword(email.trim());
        setNotice(res.message);
      } catch (err) {
        setError(err.message || 'Could not initiate password reset.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (isReset) {
      if (password.length < 8) {
        setError('New password must be at least 8 characters.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await api.resetPassword(resetToken.trim(), password);
        setNotice(res.message);
        setTimeout(() => navigate('/login'), 1200);
      } catch (err) {
        setError(err.message || 'Could not reset password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (isRegister && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (password.length < (isRegister ? 8 : 1)) {
      setError(isRegister ? 'Password must be at least 8 characters.' : 'Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password, role });
      } else {
        await login(email.trim(), password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const heading = isRegister
    ? 'Create your account'
    : isForgot
    ? 'Forgot your password?'
    : isReset
    ? 'Set a new password'
    : 'Welcome back';

  const subtitle = isRegister
    ? 'Start turning website ideas into developer-ready briefs.'
    : isForgot
    ? 'Enter your email and we will issue a password reset token.'
    : isReset
    ? 'Paste your reset token and choose a strong new password.'
    : 'Sign in to access your DevBrief workspace.';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">DevBrief</span>
        </Link>

        <h1 className="text-center text-2xl font-bold text-slate-900">{heading}</h1>
        <p className="mt-1 text-center text-sm text-slate-500">{subtitle}</p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Asha Rao"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}

          {!isReset && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}

          {isReset && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Reset Token</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}

          {!isForgot && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700">
                  {isReset ? 'New Password' : 'Password'}
                </label>
                {!isRegister && !isReset && (
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister || isReset ? 'Minimum 8 characters' : 'Your password'}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}

          {isRegister && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Account Role</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'client', label: 'Client', desc: 'Create & approve projects' },
                  { id: 'developer', label: 'Developer', desc: 'View approved briefs' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRole(opt.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      role === opt.id
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{opt.label}</p>
                    <p className="text-xs text-slate-500">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isRegister
              ? 'Create Account'
              : isForgot
              ? 'Send Reset Instructions'
              : isReset
              ? 'Update Password'
              : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 space-y-2 text-center text-sm text-slate-600">
          {isRegister ? (
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-600 hover:underline">
                Login
              </Link>
            </p>
          ) : isForgot ? (
            <>
              <p>
                Already have a reset token?{' '}
                <Link to="/reset-password" className="font-semibold text-blue-600 hover:underline">
                  Reset Password
                </Link>
              </p>
              <p>
                <Link to="/login" className="font-semibold text-slate-700 hover:underline">
                  Back to Login
                </Link>
              </p>
            </>
          ) : isReset ? (
            <p>
              <Link to="/login" className="font-semibold text-blue-600 hover:underline">
                Back to Login
              </Link>
            </p>
          ) : (
            <p>
              New to DevBrief?{' '}
              <Link to="/register" className="font-semibold text-blue-600 hover:underline">
                Create an account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
