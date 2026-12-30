import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  ClipboardList,
  Layers,
  FileCheck2,
  ArrowRight,
  ShieldCheck,
  FileDown,
} from 'lucide-react';

export default function LandingPage() {
  const screens = [
    {
      step: 'Screen 1',
      title: 'Requirements & AI Analysis',
      desc: 'Describe your website in plain English. Gemini AI extracts Confirmed, Missing, Unclear, and Conflicting requirements and asks dynamic follow-up questions.',
      icon: ClipboardList,
    },
    {
      step: 'Screen 2',
      title: 'Smart Feature Recommendations',
      desc: 'Review AI-suggested features tailored to your category with simple YES/NO decisions, or add your own custom features and save instantly.',
      icon: Layers,
    },
    {
      step: 'Screen 3',
      title: 'Brief, PDF & Demo Approval',
      desc: 'Generate an editable 11-section developer brief, download it as PDF, preview a safe interactive demo, and approve or request changes.',
      icon: FileCheck2,
    },
  ];

  const benefits = [
    'Eliminates vague or missing client specs before coding starts',
    'Never repeats answered questions — tracks full revision history',
    'Role-based access: clients manage projects, developers view approved briefs',
    'Strict Pydantic validation for every AI response and real MySQL storage',
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">DevBrief</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Register
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-20 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Three-Screen Website Development Platform
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Turn unclear client ideas into{' '}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              developer-ready project briefs
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            When a client says “I need a modern website for my restaurant,” DevBrief finds what’s
            missing, asks the right clarification questions, recommends features, generates a
            versioned brief &amp; PDF, and collects explicit demo approval.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-blue-700"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Sign In to Workspace
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-center text-2xl font-bold text-slate-900">
            How the Three-Screen Workflow Works
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {screens.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.step}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-xs font-bold uppercase tracking-wider text-blue-600">
                    {s.step}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-14">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Built for Hackathon Teams &amp; Real Clients</h2>
                <p className="mt-1 text-sm text-slate-600">
                  React (Vite) + FastAPI + MySQL 8.0 + Google Gemini AI
                </p>
              </div>
              <div className="flex gap-3 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" /> JWT &amp; bcrypt
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5">
                  <FileDown className="h-4 w-4 text-blue-600" /> PDF Export
                </span>
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {benefits.map((b) => (
                <div key={b} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        DevBrief — AI-Powered Three-Screen Website Development Platform
      </footer>
    </div>
  );
}
