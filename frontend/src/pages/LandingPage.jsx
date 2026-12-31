import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ClipboardList,
  FileText,
  PlayCircle,
  ArrowRight,
  Mail,
  Phone,
  CheckCircle2,
  Send,
  X,
} from 'lucide-react';
import DevBriefLogo from '../components/DevBriefLogo';
import AmbientBackground from '../components/AmbientBackground';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function LandingPage() {
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [contactError, setContactError] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [legalModal, setLegalModal] = useState('');

  const screens = [
    {
      step: 'Screen 1',
      title: 'Requirements & AI Analysis',
      desc: 'Enter your website idea, analyze confirmed requirements and missing information, and answer simple plain-language clarification questions.',
      icon: ClipboardList,
    },
    {
      step: 'Screen 2',
      title: 'Recommendations & Documentation',
      desc: 'Review AI-generated website recommendations, edit structured project documentation, upload reference files, manage integrations, and export PDF or DOCX.',
      icon: FileText,
    },
    {
      step: 'Screen 3',
      title: 'Demo & Create Website',
      desc: 'Preview one complete website demo video, click Create Website to generate your site, and download ready-to-use ZIP, HTML, CSS, JS, or PDF files.',
      icon: PlayCircle,
    },
  ];

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (contactForm.name.trim().length < 2) {
      setContactError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (contactForm.subject.trim().length < 3 || contactForm.message.trim().length < 10) {
      setContactError('Please include a subject and a brief message (at least 10 characters).');
      return;
    }
    setContactError('');
    setContactSent(true);
    setContactForm({ name: '', email: '', subject: '', message: '' });
  };

  const year = new Date().getFullYear();

  return (
    <div id="home" className="relative min-h-screen overflow-hidden text-[#26332C]">
      <AmbientBackground variant="hero" />

      <header className="sticky top-0 z-20 border-b border-[#DFE6DD] bg-[#F6F5EF]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" aria-label="DevBrief Home">
            <DevBriefLogo size="md" showTagline />
          </Link>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeSwitcher compact />
            <a
              href="#contact"
              className="hidden rounded-xl px-3 py-2 text-sm font-medium text-[#26332C] transition hover:bg-[#EEF2EB] sm:inline-block"
            >
              Contact Us
            </a>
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
            AI Requirements Studio &amp; Website Builder
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-[#26332C] sm:text-5xl sm:leading-[1.12]">
            Plan, document, and create{' '}
            <span className="bg-gradient-to-r from-[#285943] via-[#3E745B] to-[#789B82] bg-clip-text text-transparent">
              websites with AI
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#68766C]">
            Analyze requirements, review tailored recommendations and editable documentation, watch
            your demo preview, and generate downloadable website files — all in one workspace.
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

        {/* Three-Screen Workflow */}
        <section id="about" className="mx-auto max-w-6xl px-6 py-10">
          <div className="rounded-3xl border border-[#DFE6DD] bg-[#EEF2EB]/65 p-8 sm:p-10">
            <h2 className="text-center text-2xl font-bold text-[#26332C]">
              How the Three-Screen Workflow Works
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-[#68766C]">
              Requirements Analysis → Recommendations &amp; Documentation → Demo &amp; Website Creation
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

        {/* Contact Us */}
        <section id="contact" className="mx-auto max-w-6xl px-6 py-14">
          <div className="grid gap-8 rounded-3xl border border-[#DFE6DD] bg-white p-8 shadow-soft lg:grid-cols-5 sm:p-10">
            <div className="space-y-4 lg:col-span-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A8BFA8] bg-[#EEF2EB] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#285943]">
                Contact Us
              </span>
              <h2 className="text-3xl font-bold text-[#26332C]">Contact Us</h2>
              <p className="text-sm leading-relaxed text-[#68766C]">
                Have questions or need assistance? We&apos;re here to help.
              </p>
              <div className="space-y-2.5 pt-2 text-sm text-[#26332C]">
                <a
                  href="mailto:devbrief@gmail.com"
                  className="flex items-center gap-2.5 hover:text-[#285943]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                    <Mail className="h-4 w-4" />
                  </span>
                  devbrief@gmail.com
                </a>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                    <Phone className="h-4 w-4" />
                  </span>
                  1234567889
                </div>
              </div>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-4 lg:col-span-3" noValidate>
              {contactError && (
                <p className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                  {contactError}
                </p>
              )}
              {contactSent && (
                <div className="flex items-center gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-3.5 py-2.5 text-xs font-medium text-[#285943]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Thank you! Your message has been recorded. You can also reach us directly at devbrief@gmail.com.
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1 block text-xs font-semibold text-[#26332C]">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your name"
                    className="db-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-1 block text-xs font-semibold text-[#26332C]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="db-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="mb-1 block text-xs font-semibold text-[#26332C]">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  required
                  value={contactForm.subject}
                  onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="How can we help?"
                  className="db-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="mb-1 block text-xs font-semibold text-[#26332C]">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Write your question or feedback…"
                  className="db-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" className="db-btn-primary px-6 py-2.5 text-sm">
                  <Send className="h-4 w-4" /> Send Message
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="mt-8 border-t border-[#DFE6DD] bg-white/90 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-sm">
            <DevBriefLogo size="sm" />
            <p className="mt-2 text-xs leading-relaxed text-[#68766C]">
              AI Requirements Studio — turn ideas into structured specifications, interactive demos, and ready-to-download starter websites.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#26332C]">
            <a href="#home" className="hover:text-[#285943]">Home</a>
            <a href="#about" className="hover:text-[#285943]">About the Tool</a>
            <a href="#contact" className="hover:text-[#285943]">Contact Us</a>
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#285943]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#285943]">
              Terms &amp; Conditions
            </button>
          </nav>
        </div>
        <div className="mx-auto mt-6 max-w-6xl border-t border-[#DFE6DD] px-6 pt-5 text-center text-xs text-[#68766C]">
          © {year} DevBrief — AI Requirements Studio. All rights reserved.
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332C]/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-2xl border border-[#DFE6DD] bg-white p-6 shadow-card">
            <div className="flex items-center justify-between border-b border-[#DFE6DD] pb-3">
              <h3 className="text-base font-bold text-[#26332C]">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
              </h3>
              <button type="button" onClick={() => setLegalModal('')} className="rounded-lg p-1 text-[#68766C] hover:bg-[#EEF2EB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#68766C]">
              {legalModal === 'privacy'
                ? 'DevBrief stores account credentials securely using bcrypt password hashing and isolates projects strictly per account. API keys and database credentials are never exposed in client code. Avoid uploading sensitive personal data.'
                : 'DevBrief generates AI-assisted requirements, documentation, and starter website files based on your inputs. Always review generated specifications, demos, and code before deploying to production.'}
            </p>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setLegalModal('')} className="db-btn-primary px-4 py-1.5 text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
