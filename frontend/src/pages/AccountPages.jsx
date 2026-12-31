import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Flag,
  Keyboard,
  LifeBuoy,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import AmbientBackground from '../components/AmbientBackground';
import DevBriefLogo from '../components/DevBriefLogo';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { SettingsSection, HelpSection } from '../components/WorkspaceSections';
import { getInitials } from '../components/AccountMenu';

function AccountShell({ title, subtitle, children }) {
  return (
    <div className="relative min-h-screen text-[#26332C]">
      <AmbientBackground variant="subtle" />
      <header className="sticky top-0 z-20 border-b border-[#DFE6DD] bg-[#F6F5EF]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              aria-label="Back to Dashboard"
              className="rounded-lg p-1.5 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <DevBriefLogo size="sm" />
          </div>
          <ThemeSwitcher compact />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#26332C]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#68766C]">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

export function UpgradePage() {
  const { user } = useAuth();
  const currentPlan = user?.plan || 'Free';
  const plans = [
    {
      name: 'Free',
      price: '$0',
      desc: 'Everything you need to analyze ideas and create starter websites.',
      features: [
        'Evidence-based requirement analysis',
        'Recommendations & live documentation',
        'Single demo preview & HD video renderer',
        'ZIP, HTML, CSS, JS, DOCX & PDF exports',
      ],
      active: currentPlan.toLowerCase() === 'free',
    },
    {
      name: 'Pro',
      price: 'Coming soon',
      desc: 'Placeholder preview for future team collaboration and external integrations.',
      features: [
        'Team workspaces & shared review links',
        'External AI video generation (Veo / Runway)',
        'Direct GitHub, Vercel & Drive sync',
        'Priority support & custom branding',
      ],
      active: false,
    },
  ];

  return (
    <AccountShell
      title="Upgrade plan"
      subtitle="Plan comparison placeholder — no billing or payment integration is enabled."
    >
      <div className="grid gap-5 md:grid-cols-2">
        {plans.map((p) => (
          <div key={p.name} className={`db-surface rounded-2xl p-6 ${p.active ? 'ring-2 ring-[#789B82]' : ''}`}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#26332C]">
                {p.name === 'Pro' && <Sparkles className="h-4 w-4 text-[#789B82]" />}
                {p.name}
              </h2>
              {p.active && (
                <span className="rounded-full bg-[#EEF2EB] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#285943]">
                  Current plan
                </span>
              )}
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#285943]">{p.price}</p>
            <p className="mt-1 text-xs text-[#68766C]">{p.desc}</p>
            <ul className="mt-4 space-y-2 text-xs text-[#26332C]">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#789B82]" />
                  {f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled
              className="mt-6 w-full rounded-xl border border-[#DFE6DD] bg-[#EEF2EB] py-2 text-xs font-semibold text-[#68766C] cursor-not-allowed"
            >
              {p.active ? 'Active Plan' : 'Billing Not Enabled (Placeholder)'}
            </button>
          </div>
        ))}
      </div>
    </AccountShell>
  );
}

export function PersonalizationPage() {
  const { theme, setTheme, themes } = useTheme();
  return (
    <AccountShell
      title="Personalization"
      subtitle="Choose your preferred color theme across every DevBrief screen."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {themes.map((t) => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`db-surface flex items-center justify-between gap-4 rounded-2xl p-5 text-left transition ${
                active ? 'ring-2 ring-[#789B82]' : 'hover:border-[#A8BFA8]'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-[#26332C]">{t.label}</p>
                <p className="mt-0.5 text-xs text-[#68766C]">{t.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {t.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="h-6 w-6 rounded-full border border-black/10"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                {active && <CheckCircle2 className="ml-1 h-4 w-4 text-[#285943]" />}
              </div>
            </button>
          );
        })}
      </div>
    </AccountShell>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const displayName = user?.name?.trim() || 'User';
  const planName = user?.plan || 'Free';
  return (
    <AccountShell
      title="Profile"
      subtitle="Your account identity and active plan details."
    >
      <div className="db-surface max-w-xl rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white"
            style={{ backgroundColor: '#E06D53' }}
          >
            {getInitials(displayName)}
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#26332C]">{displayName}</h2>
            <p className="text-sm text-[#68766C]">{user?.email || 'Not available'}</p>
            <span className="mt-1.5 inline-block rounded-full border border-[#DFE6DD] bg-[#EEF2EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#285943]">
              Plan: {planName}
            </span>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3 border-t border-[#DFE6DD] pt-4">
          <Link to="/settings" className="db-btn-primary px-4 py-2 text-xs">
            Edit Profile &amp; Security
          </Link>
          <Link to="/personalization" className="db-btn-secondary px-4 py-2 text-xs">
            Change Theme
          </Link>
        </div>
      </div>
    </AccountShell>
  );
}

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  return (
    <AccountShell
      title="Settings"
      subtitle="Manage your profile, password, preferences, and account data."
    >
      {notice && (
        <div className="mb-4 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-2.5 text-xs text-[#285943]">
          {notice}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {error}
        </div>
      )}
      <SettingsSection
        user={user}
        storageBytes={0}
        onUserUpdated={refreshUser}
        onLogout={() => {
          logout();
          navigate('/login');
        }}
        onNotice={(m) => {
          setError('');
          setNotice(m);
        }}
        onError={(m) => {
          setNotice('');
          setError(m);
        }}
      />
    </AccountShell>
  );
}

export function HelpCenterPage() {
  return (
    <AccountShell
      title="Help center"
      subtitle="Quick answers, issue reporting, and keyboard shortcuts."
    >
      <div className="mb-6 flex flex-wrap gap-2.5">
        <Link to="/help/report" className="db-btn-secondary px-4 py-2 text-xs">
          <Flag className="h-3.5 w-3.5" /> Report a problem
        </Link>
        <Link to="/help/shortcuts" className="db-btn-secondary px-4 py-2 text-xs">
          <Keyboard className="h-3.5 w-3.5" /> Keyboard shortcuts
        </Link>
      </div>
      <HelpSection />
    </AccountShell>
  );
}

export function ReportProblemPage() {
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) return;
    setSubmitted(true);
    setSubject('');
    setDetails('');
  };

  return (
    <AccountShell
      title="Report a problem"
      subtitle="Placeholder feedback form — for urgent issues, email devbrief@gmail.com."
    >
      <form onSubmit={handleSubmit} className="db-surface max-w-xl space-y-4 rounded-2xl p-6">
        {submitted && (
          <div className="flex items-center gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-3.5 py-2.5 text-xs font-medium text-[#285943]">
            <LifeBuoy className="h-4 w-4 shrink-0" />
            Thank you! Your report was recorded locally. You can also email devbrief@gmail.com.
          </div>
        )}
        <div>
          <label htmlFor="report-subject" className="mb-1 block text-xs font-semibold text-[#26332C]">
            Subject
          </label>
          <input
            id="report-subject"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary of the issue"
            className="db-input w-full px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="report-details" className="mb-1 block text-xs font-semibold text-[#26332C]">
            Details
          </label>
          <textarea
            id="report-details"
            required
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Steps to reproduce or what went wrong…"
            className="db-input w-full px-3.5 py-2 text-sm"
          />
        </div>
        <button type="submit" className="db-btn-primary px-5 py-2 text-xs">
          Submit Report
        </button>
      </form>
    </AccountShell>
  );
}

export function ShortcutsPage() {
  const shortcuts = [
    ['Escape', 'Close open account menu, dialogs, or drawers'],
    ['Tab / Shift + Tab', 'Move focus through sidebar items and menu entries'],
    ['Enter / Space', 'Activate focused menu item or button'],
    ['Esc (Voice / AI)', 'Exit full-screen demo preview mode'],
  ];
  return (
    <AccountShell
      title="Keyboard shortcuts"
      subtitle="Navigate DevBrief quickly without leaving your keyboard."
    >
      <div className="db-surface max-w-xl divide-y divide-[#DFE6DD] rounded-2xl">
        {shortcuts.map(([keys, desc]) => (
          <div key={keys} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
            <span className="text-[#26332C]">{desc}</span>
            <kbd className="rounded-lg border border-[#DFE6DD] bg-[#EEF2EB] px-2.5 py-1 font-mono text-xs font-semibold text-[#285943]">
              {keys}
            </kbd>
          </div>
        ))}
      </div>
    </AccountShell>
  );
}
