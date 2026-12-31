import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, Phone, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import DevBriefLogo from '../components/DevBriefLogo';
import AmbientBackground from '../components/AmbientBackground';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const navigate = useNavigate();
  const { login, register, demoLogin } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoInfo, setDemoInfo] = useState(null);
  const [demoBusy, setDemoBusy] = useState(false);

  useEffect(() => {
    if (isRegister || isForgot || isReset) return;
    api.demoInfo().then(setDemoInfo).catch(() => setDemoInfo(null));
  }, [isRegister, isForgot, isReset]);

  const handleJudgeDemo = async () => {
    setError('');
    setDemoBusy(true);
    try {
      await demoLogin();
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Judge demo login is unavailable.');
    } finally {
      setDemoBusy(false);
    }
  };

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
    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          confirm_password: confirmPassword,
        });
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
    : 'Sign In';

  const subtitle = isRegister
    ? 'Register to analyze requirements, edit project briefs, and create websites with AI.'
    : isForgot
    ? 'Enter your email address and we will issue a password reset token.'
    : isReset
    ? 'Paste your reset token and choose a strong new password.'
    : 'Sign in to access your DevBrief workspace.';

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <AmbientBackground variant="hero" />
      <div className="fixed right-4 top-4 z-30">
        <ThemeSwitcher />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-[#DFE6DD] bg-white p-8 shadow-card">
        <Link to="/" className="mb-6 flex justify-center">
          <DevBriefLogo size="lg" showTagline />
        </Link>

        <h1 className="text-center text-2xl font-bold text-[#26332C]">{heading}</h1>
        <p className="mt-1.5 text-center text-sm text-[#68766C]">{subtitle}</p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-3.5 py-2.5 text-sm text-[#285943]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#285943]" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#26332C]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Asha Rao"
                className="db-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {!isReset && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#26332C]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="db-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {isReset && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#26332C]">Reset Token</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token"
                className="db-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {!isForgot && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-sm font-medium text-[#26332C]">
                  {isReset ? 'New Password' : 'Password'}
                </label>
                {!isRegister && !isReset && (
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#285943] hover:text-[#789B82] hover:underline"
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
                className="db-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {isRegister && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#26332C]">
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="db-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {isRegister && (
            <p className="flex items-start gap-2 rounded-xl border border-[#DFE6DD] bg-[#EEF2EB] px-3.5 py-2.5 text-xs text-[#285943]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#789B82]" />
              <span>
                Your account includes full access to <strong>Your Workspace</strong> and saved projects.
              </span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="db-btn-primary w-full px-4 py-2.5 text-sm shadow-glow"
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

        <div className="mt-6 space-y-2 text-center text-sm text-[#68766C]">
          {isRegister ? (
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#285943] hover:underline">
                Login
              </Link>
            </p>
          ) : isForgot ? (
            <>
              <p>
                Already have a reset token?{' '}
                <Link to="/reset-password" className="font-semibold text-[#285943] hover:underline">
                  Reset Password
                </Link>
              </p>
              <p>
                <Link to="/login" className="font-semibold text-[#26332C] hover:underline">
                  Back to Login
                </Link>
              </p>
            </>
          ) : isReset ? (
            <p>
              <Link to="/login" className="font-semibold text-[#285943] hover:underline">
                Back to Login
              </Link>
            </p>
          ) : (
            <p>
              New to DevBrief?{' '}
              <Link to="/register" className="font-semibold text-[#285943] hover:underline">
                Create an account
              </Link>
            </p>
          )}
        </div>

        {!isRegister && !isForgot && !isReset && (
          <div className="mt-6 space-y-5">
            <div className="rounded-2xl border border-[#A8BFA8] bg-[#EEF2EB]/80 p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#285943]" />
                <p className="text-xs font-bold uppercase tracking-wider text-[#285943]">
                  Judge Demo Access
                </p>
              </div>
              {demoInfo?.enabled ? (
                <>
                  <p className="mt-1.5 text-xs text-[#26332C]">
                    Account: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">{demoInfo.email}</code>
                  </p>
                  <p className="mt-1 text-[11px] text-[#68766C]">{demoInfo.note}</p>
                  <button
                    type="button"
                    onClick={handleJudgeDemo}
                    disabled={demoBusy}
                    className="db-btn-secondary mt-3 w-full bg-white py-2 text-xs"
                  >
                    {demoBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Enter Judge Demo
                  </button>
                </>
              ) : (
                <p className="mt-1.5 text-[11px] text-[#68766C]">
                  {demoInfo?.note ||
                    'Configure DEMO_JUDGE_EMAIL and DEMO_JUDGE_PASSWORD in backend environment variables to enable one-click judge demo login.'}
                </p>
              )}
            </div>

            <div className="border-t border-[#DFE6DD] pt-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#285943]">
                Contact Us
              </p>
              <div className="mt-2.5 flex flex-col items-center gap-1.5 text-xs text-[#68766C] sm:flex-row sm:justify-center sm:gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#789B82]" />
                  Phone: 1234567889
                </span>
                <a
                  href="mailto:devbrief@gmail.com"
                  className="inline-flex items-center gap-1.5 hover:text-[#285943] hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 text-[#789B82]" />
                  Email: devbrief@gmail.com
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
