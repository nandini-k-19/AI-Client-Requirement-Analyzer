import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  SearchCheck,
  Sparkles,
  FileCode2,
  X,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useApp } from '../context/AppContext';

export default function Login() {
  const { login, pushToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('developer@devbrief.io');
  const [password, setPassword] = useState('DevBrief@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid developer email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Please enter your developer password (min 4 characters for demo).');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      login(email.trim(), rememberMe);
      setLoading(false);
      navigate('/dashboard');
    }, 500);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      pushToast('Enter a valid email to simulate password recovery.', 'warning');
      return;
    }
    setResetSent(true);
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Left Brand Showcase Panel */}
      <div className="subtle-grid relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#0F172A] p-12 text-white lg:flex">
        <div className="relative z-10">
          <Logo lightText size="lg" />
        </div>

        <div className="relative z-10 max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
            Internal Developer Workspace
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-white">
            Clear Requirements.
            <br />
            <span className="text-blue-400">Better Development.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Analyze client messages, uncover missing details, confirm recommended features, and generate structured briefs plus interactive demo previews before engineering begins.
          </p>

          <div className="mt-9 space-y-3">
            {[
              {
                icon: SearchCheck,
                title: '1. Requirements Analysis',
                desc: 'Separate confirmed scope from missing, unclear, and conflicting items.',
              },
              {
                icon: Sparkles,
                title: '2. Feature Recommendations',
                desc: 'Review and curate features with YES, NO, and Clarify decisions.',
              },
              {
                icon: FileCode2,
                title: '3. Documentation & Demo',
                desc: 'Export 11-section PDF specs and review interactive demo prototypes.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-blue-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          DevBrief · Three-Screen Website Development Platform · B.Tech CSE (AI &amp; ML)
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo size="lg" />
          </div>

          <div className="card p-7 shadow-card sm:p-8">
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] dark:bg-blue-950/60 dark:text-cyan-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Developer Authentication
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Sign in to DevBrief
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Access your internal requirements analysis workspace.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="label-text">
                  Developer Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="developer@devbrief.io"
                    className="input-field pl-10"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-blue-500"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-semibold text-[#2563EB] hover:text-blue-700 dark:text-cyan-400"
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm">
                {loading ? 'Signing in...' : 'Sign In as Developer'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            {/* Demo note — strictly no client login/signup */}
            <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                Simulated Frontend Authentication
              </div>
              <p className="mt-1 leading-relaxed">
                Demo credentials are prefilled. No client registration or client portal exists — DevBrief is strictly for software developers.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="card w-full max-w-md p-6 shadow-2xl animate-slide-up">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Reset Developer Password
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Frontend simulation — no real email is sent.
                </p>
              </div>
              <button
                onClick={() => setForgotOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {resetSent ? (
              <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-300">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4.5 w-4.5" />
                  Recovery Link Simulated
                </div>
                <p className="mt-1.5 text-xs leading-relaxed">
                  If <strong>{resetEmail}</strong> belongs to a registered developer, a reset link would be dispatched by the backend service.
                </p>
                <button
                  onClick={() => setForgotOpen(false)}
                  className="btn-primary mt-4 w-full py-2 text-xs"
                >
                  Back to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="label-text">Registered Developer Email</label>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="developer@devbrief.io"
                    className="input-field"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Send Reset Link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
