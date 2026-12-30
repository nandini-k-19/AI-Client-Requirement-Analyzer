import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ClipboardList,
  MessageSquare,
  PlayCircle,
  ArrowRight,
} from 'lucide-react';
import DevBriefLogo from '../components/DevBriefLogo';
import AmbientBackground from '../components/AmbientBackground';

export default function LandingPage() {
  const screens = [
    {
      step: 'Screen 1',
      title: 'Requirements & AI Analysis',
      desc: 'Enter your website concept and run Gemini AI analysis to surface Confirmed, Missing, Unclear, and Conflicting requirements with dynamic follow-up questions.',
      icon: ClipboardList,
    },
    {
      step: 'Screen 2',
      title: 'AI Chatbox & Editable Documentation',
      desc: 'Collaborate side-by-side with an AI chatbox and live editable specification editor. Export updated documentation anytime in DOCX or PDF format.',
      icon: MessageSquare,
    },
    {
      step: 'Screen 3',
      title: 'Demo Walkthrough & Website Creation',
      desc: 'Review an animated walkthrough of the proposed website, explore AI feature suggestions via chat, request changes, or approve to generate your website.',
      icon: PlayCircle,
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden text-[#26332C]">
      <AmbientBackground variant="hero" />

      <header className="sticky top-0 z-20 border-b border-[#DFE6DD] bg-[#F6F5EF]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" aria-label="DevBrief Home">
            <DevBriefLogo size="md" showTagline />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-[#26332C] transition hover:bg-[#EEF2EB]"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-[#285943] px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-[#1F4634]"
            >
              Register
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 pb-16 pt-20 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-1.5 text-xs font-semibold text-[#285943] shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#789B82]" />
            Developer-First AI Specification &amp; Website Studio
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-[#26332C] sm:text-5xl sm:leading-[1.12]">
            Plan, document, and preview{' '}
            <span className="bg-gradient-to-r from-[#285943] via-[#3E745B] to-[#789B82] bg-clip-text text-transparent">
              websites with AI
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#68766C]">
            Analyze requirements, refine live documentation through conversation, review an
            interactive demo walkthrough, and generate your starter website — all in one workspace.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#285943] px-7 py-3 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-[#1F4634]"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-10">
          <div className="rounded-3xl border border-[#DFE6DD] bg-[#EEF2EB]/65 p-8 sm:p-10">
            <h2 className="text-center text-2xl font-bold text-[#26332C]">
              How the Three-Screen Workflow Works
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-center text-sm text-[#68766C]">
              Requirements Analysis → AI Chat &amp; Editable Docs → Demo Walkthrough &amp; Website Creation.
            </p>
            <div className="mt-9 grid gap-6 md:grid-cols-3">
              {screens.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="group rounded-2xl border border-[#DFE6DD] bg-white p-6 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-[#A8BFA8] hover:shadow-card"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943] transition group-hover:bg-[#285943] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#789B82]">
                      {s.step}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#26332C]">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#68766C]">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-14 border-t border-[#DFE6DD] bg-white/75 py-6 text-center text-xs text-[#68766C]">
        © 2026 DevBrief — Developer AI Specification Studio
      </footer>
    </div>
  );
}
