/**
 * Template-Based React/JSX/Tailwind Website Project Generator.
 *
 * NOTE: This runs locally using deterministic code templates derived from
 * the approved documentation, accepted features, tech stack, and demo config.
 * When a real AI code-generation backend is connected later, replace
 * `generateWebsiteProject()` with a backend API call returning the same
 * `{ files, summary, techStack, generatedAt, engineMode }` shape.
 */

function safeSlug(str = 'devbrief-app') {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'devbrief-app';
}

function escapeJsx(str = '') {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function generateWebsiteProject(project) {
  const brand = project?.demoConfig?.brandName || project?.name || 'DevBrief Site';
  const tagline =
    project?.demoConfig?.tagline ||
    project?.description ||
    `Modern ${project?.category || 'website'} generated from approved project documentation.`;
  const accent = project?.demoConfig?.accentColor || '#2563EB';
  const cta = project?.demoConfig?.heroCta || 'Get Started';
  const email = project?.demoConfig?.contactEmail || 'hello@example.com';
  const phone = project?.demoConfig?.contactPhone || '+91 98000 00000';
  const location = project?.demoConfig?.location || 'Bengaluru, India';

  const accepted = (project?.features || []).filter((f) => f.status === 'accepted');
  const slug = safeSlug(brand);

  const hasCartFeature = accepted.some((f) =>
    /order|cart|catalog|shop/i.test(`${f.key} ${f.name}`)
  );
  const hasBookingFeature = accepted.some((f) =>
    /reserv|appoint|book/i.test(`${f.key} ${f.name}`)
  );

  const packageJson = JSON.stringify(
    {
      name: slug,
      private: true,
      version: '1.0.0',
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'vite build',
        preview: 'vite preview',
      },
      dependencies: {
        'lucide-react': '^0.468.0',
        react: '^18.3.1',
        'react-dom': '^18.3.1',
      },
      devDependencies: {
        '@vitejs/plugin-react': '^4.3.4',
        autoprefixer: '^10.4.20',
        postcss: '^8.4.49',
        tailwindcss: '^3.4.17',
        vite: '^6.0.3',
      },
    },
    null,
    2
  );

  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${brand}</title>
  </head>
  <body class="bg-slate-50 text-slate-900 antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

  const indexCss = `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --brand-accent: ${accent};
}

html {
  scroll-behavior: smooth;
}
`;

  const mainJsx = `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;

  const projectDataJs = `// Generated from approved DevBrief documentation & accepted features
export const SITE_CONFIG = {
  brandName: '${escapeJsx(brand)}',
  category: '${escapeJsx(project?.category || 'Custom Project')}',
  tagline: '${escapeJsx(tagline)}',
  ctaLabel: '${escapeJsx(cta)}',
  accentColor: '${accent}',
  contactEmail: '${escapeJsx(email)}',
  contactPhone: '${escapeJsx(phone)}',
  location: '${escapeJsx(location)}',
};

export const APPROVED_FEATURES = ${JSON.stringify(
    accepted.map((f) => ({
      name: f.name,
      category: f.category || 'Core',
      description: f.description,
      priority: f.priority,
    })),
    null,
    2
  )};
`;

  const navbarJsx = `import React from 'react';
import { SITE_CONFIG } from '../data/projectData';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#top" className="text-lg font-bold tracking-tight text-slate-900">
          {SITE_CONFIG.brandName}
        </a>
        <nav className="flex items-center gap-5 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-slate-900">Features</a>
          ${hasBookingFeature ? '<a href="#booking" className="hover:text-slate-900">Book Now</a>' : ''}
          ${hasCartFeature ? '<a href="#order" className="hover:text-slate-900">Order</a>' : ''}
          <a
            href="#contact"
            className="rounded-lg px-3.5 py-1.5 text-white"
            style={{ backgroundColor: SITE_CONFIG.accentColor }}
          >
            Contact
          </a>
        </nav>
      </div>
    </header>
  );
}
`;

  const heroJsx = `import React from 'react';
import { SITE_CONFIG } from '../data/projectData';

export default function Hero() {
  return (
    <section
      id="top"
      className="px-4 py-20 text-white sm:px-6"
      style={{ background: \`linear-gradient(135deg, #0F172A 0%, \${SITE_CONFIG.accentColor} 100%)\` }}
    >
      <div className="mx-auto max-w-4xl text-center">
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          {SITE_CONFIG.category}
        </span>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
          {SITE_CONFIG.brandName}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-white/85">
          {SITE_CONFIG.tagline}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <a
            href="#features"
            className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-900 hover:bg-slate-100"
          >
            {SITE_CONFIG.ctaLabel}
          </a>
          <a
            href="#contact"
            className="rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            Learn More
          </a>
        </div>
      </div>
    </section>
  );
}
`;

  const featuresJsx = `import React from 'react';
import { APPROVED_FEATURES, SITE_CONFIG } from '../data/projectData';

export default function FeaturesSection() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Key Features &amp; Modules
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Built directly from the approved DevBrief specification ({APPROVED_FEATURES.length} modules).
        </p>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {APPROVED_FEATURES.map((feat) => (
          <article
            key={feat.name}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <span
              className="inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
              style={{ backgroundColor: SITE_CONFIG.accentColor }}
            >
              {feat.category}
            </span>
            <h3 className="mt-3 text-base font-bold text-slate-900">{feat.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {feat.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
`;

  const bookingJsx = hasBookingFeature
    ? `import React, { useState } from 'react';
import { SITE_CONFIG } from '../data/projectData';

export default function BookingForm() {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('7:00 PM');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section id="booking" className="bg-slate-100 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Reserve / Book Online</h2>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
          <select
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          >
            <option>6:00 PM</option>
            <option>7:00 PM</option>
            <option>8:00 PM</option>
            <option>9:00 PM</option>
          </select>
          <button
            type="submit"
            className="w-full rounded-lg py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: SITE_CONFIG.accentColor }}
          >
            Confirm Request
          </button>
          {submitted && (
            <p className="text-sm font-medium text-green-700">
              Booking request saved for {date} at {time}.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
`
    : null;

  const orderJsx = hasCartFeature
    ? `import React, { useState } from 'react';
import { SITE_CONFIG } from '../data/projectData';

const SAMPLE_ITEMS = [
  { id: 1, name: 'Signature Item One', price: 390 },
  { id: 2, name: 'Popular Choice Two', price: 540 },
  { id: 3, name: 'Classic Bundle Three', price: 720 },
];

export default function InteractiveOrder() {
  const [cart, setCart] = useState([]);
  const total = cart.reduce((sum, item) => sum + item.price, 0);

  return (
    <section id="order" className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900">Quick Order Starter</h2>
        <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
          Cart: {cart.length} items (₹{total})
        </span>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {SAMPLE_ITEMS.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-900">{item.name}</h3>
            <p className="mt-1 text-sm text-slate-500">₹{item.price}</p>
            <button
              onClick={() => setCart((prev) => [...prev, item])}
              className="mt-4 w-full rounded-lg py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: SITE_CONFIG.accentColor }}
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
`
    : null;

  const footerJsx = `import React from 'react';
import { SITE_CONFIG } from '../data/projectData';

export default function Footer() {
  return (
    <footer id="contact" className="bg-slate-900 px-4 py-10 text-sm text-slate-300 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-6">
        <div>
          <div className="text-base font-bold text-white">{SITE_CONFIG.brandName}</div>
          <p className="mt-1 text-xs text-slate-400">{SITE_CONFIG.location}</p>
        </div>
        <div className="space-y-1 text-xs text-slate-400">
          <div>Email: {SITE_CONFIG.contactEmail}</div>
          <div>Phone: {SITE_CONFIG.contactPhone}</div>
        </div>
      </div>
    </footer>
  );
}
`;

  const appJsx = `import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FeaturesSection from './components/FeaturesSection';
${hasCartFeature ? "import InteractiveOrder from './components/InteractiveOrder';" : ''}
${hasBookingFeature ? "import BookingForm from './components/BookingForm';" : ''}
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <Hero />
      <FeaturesSection />
      ${hasCartFeature ? '<InteractiveOrder />' : ''}
      ${hasBookingFeature ? '<BookingForm />' : ''}
      <Footer />
    </div>
  );
}
`;

  const files = [
    { path: 'package.json', language: 'json', code: packageJson },
    { path: 'index.html', language: 'html', code: indexHtml },
    { path: 'src/index.css', language: 'css', code: indexCss },
    { path: 'src/main.jsx', language: 'jsx', code: mainJsx },
    { path: 'src/App.jsx', language: 'jsx', code: appJsx },
    { path: 'src/data/projectData.js', language: 'js', code: projectDataJs },
    { path: 'src/components/Navbar.jsx', language: 'jsx', code: navbarJsx },
    { path: 'src/components/Hero.jsx', language: 'jsx', code: heroJsx },
    { path: 'src/components/FeaturesSection.jsx', language: 'jsx', code: featuresJsx },
    ...(orderJsx ? [{ path: 'src/components/InteractiveOrder.jsx', language: 'jsx', code: orderJsx }] : []),
    ...(bookingJsx ? [{ path: 'src/components/BookingForm.jsx', language: 'jsx', code: bookingJsx }] : []),
    { path: 'src/components/Footer.jsx', language: 'jsx', code: footerJsx },
  ];

  return {
    generatedAt: new Date().toISOString(),
    revision: (project?.generatedWebsite?.revision || 0) + 1,
    engineMode: 'Simulated Local Template Generator (Starter React + Tailwind Project)',
    techStack:
      project?.documentation?.technologyStack ||
      'React.js 18, Vite 6, Tailwind CSS 3, Lucide React',
    summary: `Generated ${files.length} working React/JSX/Tailwind source files from ${accepted.length} accepted feature(s) and approved documentation. Ready for local review and extension — not deployed automatically.`,
    files,
  };
}
