import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Sun,
  Moon,
  Monitor,
  Bell,
  ShieldCheck,
  LogOut,
  RotateCcw,
  Save,
  Cpu,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ConfirmModal from '../components/ConfirmModal';

export default function Settings() {
  const {
    profile,
    updateProfile,
    theme,
    setTheme,
    notifications,
    updateNotifications,
    logout,
    resetDemoWorkspace,
    pushToast,
  } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState(profile);
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile(form);
  };

  const handlePasswordSim = (e) => {
    e.preventDefault();
    if (newPass.length < 6) {
      pushToast('Password must be at least 6 characters.', 'warning');
      return;
    }
    if (newPass !== confirmPass) {
      pushToast('Passwords do not match.', 'error');
      return;
    }
    setNewPass('');
    setConfirmPass('');
    pushToast('Password updated (frontend simulation).', 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your developer profile, workspace appearance, notification preferences, and local demo data.
        </p>
      </div>

      {/* Developer Profile */}
      <form onSubmit={handleSaveProfile} className="card space-y-4 p-6">
        <div className="flex items-center gap-2.5">
          <User className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Developer Profile
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Full Name</label>
            <input
              className="input-field"
              value={form.name || ''}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Email Address</label>
            <input
              type="email"
              className="input-field"
              value={form.email || ''}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Role / Title</label>
            <input
              className="input-field"
              value={form.role || ''}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text">Studio / Team</label>
            <input
              className="input-field"
              value={form.organization || ''}
              onChange={(e) => setForm((p) => ({ ...p, organization: e.target.value }))}
            />
          </div>
        </div>
        <div>
          <label className="label-text">Developer Bio</label>
          <textarea
            rows={2}
            className="input-field"
            value={form.bio || ''}
            onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary text-xs">
            <Save className="h-4 w-4" /> Save Profile
          </button>
        </div>
      </form>

      {/* Theme Selection */}
      <div className="card space-y-4 p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Theme Selection
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose your preferred DevBrief workspace theme. Saved in LocalStorage.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: 'light', label: 'Light Mode', desc: 'Clean bright workspace', icon: Sun },
            { id: 'dark', label: 'Dark Mode', desc: 'Low-glare night theme', icon: Moon },
            { id: 'system', label: 'System Default', desc: 'Match OS preference', icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                  active
                    ? 'border-[#2563EB] bg-blue-50/60 ring-2 ring-blue-500/20 dark:border-cyan-400 dark:bg-blue-950/30'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    active
                      ? 'bg-[#2563EB] text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {opt.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {opt.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="card space-y-4 p-6">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-[#7C3AED]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Notification &amp; Workspace Preferences
          </h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {[
            {
              key: 'criticalGapAlerts',
              title: 'Critical Requirement Gate Alerts',
              desc: 'Warn before advancing past Screen 1 if critical requirements remain unconfirmed.',
            },
            {
              key: 'clarificationReminders',
              title: 'Clarification Follow-Up Indicators',
              desc: 'Highlight projects awaiting external client replies on the dashboard.',
            },
            {
              key: 'demoReviewAlerts',
              title: 'Demo Review Reminders',
              desc: 'Track demos awaiting recorded client approval or feedback revisions.',
            },
            {
              key: 'autoSaveDrafts',
              title: 'Auto-Save Changes to LocalStorage',
              desc: 'Persist every project edit immediately in browser storage.',
            },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {item.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {item.desc}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(notifications[item.key])}
                onClick={() => updateNotifications({ [item.key]: !notifications[item.key] })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  notifications[item.key] ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    notifications[item.key] ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Account Settings + AI Backend Note */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form onSubmit={handlePasswordSim} className="card space-y-3.5 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Account Security
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Developer password update simulation (no backend server connected).
          </p>
          <input
            type="password"
            placeholder="New password (min 6 chars)"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            className="input-field"
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            className="input-field"
          />
          <button type="submit" className="btn-secondary w-full text-xs">
            Update Password
          </button>
        </form>

        <div className="card flex flex-col justify-between space-y-4 p-6">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-[#06B6D4]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                AI Engine Architecture
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              This build currently uses a <strong>Simulated AI Heuristic Engine</strong> isolated inside{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">
                src/utils/analysisSimulator.js
              </code>
              . When your backend API is ready, swap those two async functions with your live LLM endpoint without touching any React screens.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="btn-secondary flex-1 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Sample Data
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="btn-danger flex-1 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={resetOpen}
        variant="warning"
        title="Reset Sample Workspace?"
        message="This will clear any custom projects you created in LocalStorage and restore DevBrief's 5 realistic starter projects."
        confirmLabel="Restore Sample Data"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoWorkspace();
          setResetOpen(false);
        }}
      />
    </div>
  );
}
