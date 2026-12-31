import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Download,
  Trash2,
  Loader2,
  FileText,
  FileDown,
  Globe,
  Image as ImageIcon,
  PlayCircle,
  Sparkles,
  Github,
  Server,
  Triangle,
  HardDrive,
  Figma,
  CheckCircle2,
  AlertCircle,
  Shield,
  Sliders,
  Bell,
  Database,
  HelpCircle,
  ArrowRight,
  Info,
  MessageSquare,
  Layers,
  FileCheck2,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ==================== HISTORY ==================== */
export function HistorySection({ projects }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectId, setProjectId] = useState('');
  const [activityType, setActivityType] = useState('all');
  const [q, setQ] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .workspaceHistory({ project_id: projectId || undefined, activity_type: activityType, q })
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [projectId, activityType, q]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#26332C]">History</h1>
        <p className="mt-1 text-sm text-[#68766C]">
          Real revision and activity timeline across your projects, requirements, AI updates, and approvals.
        </p>
      </div>

      <div className="db-surface flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8A978D]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search activity…"
            className="db-input w-full py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="db-input px-3 py-2 text-xs">
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
        <select value={activityType} onChange={(e) => setActivityType(e.target.value)} className="db-input px-3 py-2 text-xs">
          <option value="all">All Types</option>
          <option value="project_created">Project Created</option>
          <option value="requirement">Requirements</option>
          <option value="image_upload">Uploaded Images</option>
          <option value="ai_activity">AI Activity</option>
          <option value="documentation">Documentation</option>
          <option value="feature">Features</option>
          <option value="approval">Approvals</option>
        </select>
      </div>

      {loading ? (
        <div className="db-surface flex items-center justify-center rounded-2xl py-12 text-xs text-[#68766C]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#285943]" /> Loading activity history…
        </div>
      ) : rows.length === 0 ? (
        <div className="db-surface rounded-2xl py-12 text-center text-sm text-[#68766C]">
          No matching activity recorded yet.
        </div>
      ) : (
        <div className="db-surface divide-y divide-[#DFE6DD] rounded-2xl">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[#26332C]">{r.title}</p>
                <p className="mt-0.5 text-xs text-[#68766C]">
                  <strong>{r.project_title}</strong> · v{r.revision_number} · {r.activity_type.replace(/_/g, ' ')} ·{' '}
                  {r.created_at ? new Date(r.created_at).toLocaleString() : ''}
                </p>
              </div>
              <Link
                to={`/projects/${r.project_id}`}
                className="db-btn-secondary px-3 py-1 text-xs"
              >
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==================== LIBRARY ==================== */
export function LibrarySection({ onNotice, onError }) {
  const [data, setData] = useState({ items: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('newest');

  const load = () => {
    setLoading(true);
    api
      .workspaceLibrary()
      .then((res) => setData(res || { items: [], counts: {} }))
      .catch(() => setData({ items: [], counts: {} }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const iconFor = (cat) => {
    if (cat === 'image') return ImageIcon;
    if (cat === 'pdf') return FileDown;
    if (cat === 'docx' || cat === 'document') return FileText;
    if (cat === 'website') return Globe;
    return PlayCircle;
  };

  const handleDownload = async (item) => {
    if (!item.download_url) return;
    try {
      const blob = await api.downloadByPath(item.download_url);
      downloadBlob(blob, item.name);
      onNotice(`Downloaded ${item.name}`);
    } catch (err) {
      onError(err.message || 'Could not download file.');
    }
  };

  const handleDeleteImage = async (item) => {
    if (item.category !== 'image') return;
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.deleteProjectImage(item.project_id, item.raw_id);
      onNotice('Reference image deleted.');
      load();
    } catch (err) {
      onError(err.message || 'Could not delete image.');
    }
  };

  const filtered = (data.items || [])
    .filter((it) => filter === 'all' || it.category === filter)
    .filter((it) => !q.trim() || it.name.toLowerCase().includes(q.toLowerCase()) || it.project_title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime();
      const tb = new Date(b.created_at || 0).getTime();
      return sort === 'newest' ? tb - ta : ta - tb;
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#26332C]">Library</h1>
        <p className="mt-1 text-sm text-[#68766C]">
          Manage uploaded reference images, project documents, PDFs, DOCX files, generated websites, and demo previews.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['all', 'All Resources'],
          ['image', `Uploaded Images (${data.counts?.images || 0})`],
          ['document', `Project Docs (${data.counts?.documents || 0})`],
          ['pdf', `PDFs (${data.counts?.pdfs || 0})`],
          ['docx', `DOCX (${data.counts?.docx || 0})`],
          ['website', `Websites (${data.counts?.websites || 0})`],
          ['demo', `Demos (${data.counts?.demos || 0})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === id
                ? 'bg-[#285943] text-white'
                : 'border border-[#DFE6DD] bg-white text-[#26332C] hover:bg-[#EEF2EB]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="db-surface flex flex-wrap gap-3 rounded-2xl p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8A978D]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by filename or project…" className="db-input w-full py-2 pl-9 pr-3 text-xs" />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="db-input px-3 py-2 text-xs">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {loading ? (
        <div className="db-surface flex items-center justify-center rounded-2xl py-12 text-xs text-[#68766C]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#285943]" /> Loading library…
        </div>
      ) : filtered.length === 0 ? (
        <div className="db-surface rounded-2xl py-12 text-center text-sm text-[#68766C]">
          No files in this section yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const Icon = iconFor(item.category);
            return (
              <div key={item.id} className="db-surface flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-md bg-[#EEF2EB] px-2 py-0.5 text-[10px] font-bold uppercase text-[#285943]">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-3 truncate text-sm font-bold text-[#26332C]" title={item.name}>{item.name}</p>
                  <p className="mt-0.5 text-xs text-[#68766C]">
                    {item.project_title}
                    {item.size_bytes ? ` · ${formatBytes(item.size_bytes)}` : ''}
                  </p>
                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#68766C]">{item.description}</p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DFE6DD] pt-3">
                  <Link to={`/projects/${item.project_id}`} className="text-[11px] font-semibold text-[#285943] hover:underline">
                    Open Project
                  </Link>
                  <div className="flex gap-1.5">
                    {item.download_url && item.category !== 'demo' && (
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        className="rounded-lg border border-[#DFE6DD] p-1.5 text-[#285943] hover:bg-[#EEF2EB]"
                        title="Download"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {item.category === 'image' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(item)}
                        className="rounded-lg border border-[#DFE6DD] p-1.5 text-[#68766C] hover:bg-rose-50 hover:text-rose-700"
                        title="Delete image"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ==================== TOOLS & CONNECTORS ==================== */
export function ConnectorsSection() {
  const [connectors, setConnectors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .workspaceConnectors()
      .then((res) => setConnectors(Array.isArray(res) ? res : []))
      .catch(() => setConnectors([]))
      .finally(() => setLoading(false));
  }, []);

  const iconMap = {
    gemini: Sparkles,
    github: Github,
    railway: Server,
    vercel: Triangle,
    gdrive: HardDrive,
    figma: Figma,
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#26332C]">Tools &amp; Connectors</h1>
        <p className="mt-1 text-sm text-[#68766C]">
          Real backend integration status. Connectors show <strong>Connected</strong> only when verified — no secrets are exposed.
        </p>
      </div>

      {loading ? (
        <div className="db-surface flex items-center justify-center rounded-2xl py-12 text-xs text-[#68766C]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#285943]" /> Checking integration status…
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {connectors.map((c) => {
            const Icon = iconMap[c.id] || Sparkles;
            const connected = c.status === 'connected';
            return (
              <div key={c.id} className="db-surface flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        connected
                          ? 'bg-[#285943] text-white'
                          : 'border border-amber-300 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {connected ? 'Connected' : 'Not Configured'}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#26332C]">{c.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#68766C]">{c.description}</p>
                  <p className="mt-3 rounded-xl bg-[#F6F5EF] p-2.5 text-[11px] text-[#26332C]">
                    {c.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ==================== ABOUT THE TOOL ==================== */
export function AboutToolSection() {
  const steps = [
    {
      num: '01',
      title: 'Describe & Analyze Requirements',
      desc: 'Enter your website title, category, and idea in plain language, and optionally upload reference images. Gemini AI identifies confirmed, missing, unclear, and conflicting requirements and asks focused clarification questions.',
      icon: Layers,
    },
    {
      num: '02',
      title: 'Chat with AI & Edit Documentation',
      desc: 'Discuss features, pages, and design preferences in the live AI chatbox. DevBrief automatically structures and updates your editable specification while preserving your manual edits.',
      icon: MessageSquare,
    },
    {
      num: '03',
      title: 'Preview Demos & Generate Website',
      desc: 'Review three interactive website walkthrough previews (Homepage, Features & UX, and Responsive Desktop/Tablet/Mobile). Request changes through chat or approve to export a starter website, DOCX, or PDF.',
      icon: PlayCircle,
    },
  ];

  const keyFeatures = [
    {
      title: 'AI Requirement Analysis',
      desc: 'Turns high-level website ideas into clear, structured functional and non-functional requirements with zero guesswork.',
      icon: Sparkles,
    },
    {
      title: 'Reference Image Understanding',
      desc: 'Upload PNG, JPG, JPEG, or WEBP inspiration images so AI extracts layout cues, color palettes, typography direction, and page structure.',
      icon: ImageIcon,
    },
    {
      title: 'Live Collaborative Chatbox',
      desc: 'Add, refine, or remove features and requirements through natural conversation with context-aware Gemini AI.',
      icon: MessageSquare,
    },
    {
      title: 'Editable Docs & Exports',
      desc: 'Maintain versioned 11-section website specifications and download clean, formatted DOCX and PDF files anytime.',
      icon: FileCheck2,
    },
    {
      title: 'Three Interactive Demo Previews',
      desc: 'Explore proposed homepage, user flow, and responsive views before committing to website creation.',
      icon: Globe,
    },
    {
      title: 'Starter Website Export',
      desc: 'Generate and download a safe, responsive HTML/CSS starter site directly from your approved documentation.',
      icon: FileDown,
    },
  ];

  return (
    <div className="space-y-6">
      <div
        className="rounded-3xl border border-[#DFE6DD] p-6 shadow-soft sm:p-8"
        style={{
          background: 'linear-gradient(125deg, #EEF2EB 0%, #F6F5EF 55%, #FFFFFF 100%)',
        }}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A8BFA8] bg-white px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#285943]">
          <Info className="h-3 w-3 text-[#789B82]" /> About the Tool
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#26332C] sm:text-3xl">
          What is DevBrief?
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#26332C]">
          <strong>DevBrief</strong> is an AI-powered website planning and creation workspace that transforms early ideas into clear requirements, living project documentation, interactive demo previews, and starter websites — all in one guided flow.
        </p>
      </div>

      {/* Purpose */}
      <div className="db-surface rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#26332C]">Purpose of the Tool</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#68766C]">
          Starting a website project often fails when key details — pages, user flows, integrations, or visual style — are missing or misunderstood. DevBrief bridges that gap by guiding you step by step with AI analysis, structured clarification, visual reference interpretation, and versioned documentation before a single line of final code is built.
        </p>
      </div>

      {/* How users create websites using AI */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#26332C]">How to Create Websites Using AI</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="db-surface rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-extrabold tracking-widest text-[#789B82]">
                    {s.num}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#26332C]">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#68766C]">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key features */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#26332C]">Key Features &amp; Functionalities</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {keyFeatures.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="db-surface rounded-2xl p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-[#26332C]">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#68766C]">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reference images & generating website requirements */}
      <div className="db-surface rounded-2xl p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#26332C]">
          <Upload className="h-4 w-4 text-[#285943]" />
          Uploading Reference Images &amp; Generating Requirements
        </h2>
        <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#68766C]">
          <li>
            <strong className="text-[#26332C]">1. Start in Build Website:</strong> Enter your project title, pick a category, and describe the pages, features, and goals you have in mind.
          </li>
          <li>
            <strong className="text-[#26332C]">2. Attach visual references:</strong> Upload up to 6 images (PNG, JPG, JPEG, or WEBP, up to 5 MB each) such as mockups, competitor screenshots, logos, or color inspiration.
          </li>
          <li>
            <strong className="text-[#26332C]">3. Run AI analysis:</strong> DevBrief analyzes both your text description and uploaded images using Gemini Vision to detect layout style, color themes, UI components, and page structure.
          </li>
          <li>
            <strong className="text-[#26332C]">4. Answer &amp; refine:</strong> Review the four requirement groups (Confirmed, Missing, Unclear, Conflicting), answer clarification questions, and carry the confirmed requirements directly into your live documentation and demos.
          </li>
        </ol>
      </div>
    </div>
  );
}

/* ==================== ACCOUNT ==================== */
export function SettingsSection({ user, storageBytes, onUserUpdated, onLogout, onNotice, onError }) {
  const prefKey = `devbrief_prefs_${user?.id || 'default'}`;
  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);

  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(prefKey) || '{}');
      return {
        aiStyle: saved.aiStyle || 'Concise & structured',
        docFormat: saved.docFormat || 'DOCX + PDF',
        siteTheme: saved.siteTheme || 'Semi-Green (#285943)',
        responsiveLayout: saved.responsiveLayout || 'Mobile-first responsive',
        frontendStack: saved.frontendStack || 'React + Tailwind CSS',
        notifyProject: saved.notifyProject ?? true,
        notifyWebsite: saved.notifyWebsite ?? true,
        notifyDocs: saved.notifyDocs ?? true,
      };
    } catch {
      return {
        aiStyle: 'Concise & structured',
        docFormat: 'DOCX + PDF',
        siteTheme: 'Semi-Green (#285943)',
        responsiveLayout: 'Mobile-first responsive',
        frontendStack: 'React + Tailwind CSS',
        notifyProject: true,
        notifyWebsite: true,
        notifyDocs: true,
      };
    }
  });

  const savePrefs = (next) => {
    setPrefs(next);
    try {
      localStorage.setItem(prefKey, JSON.stringify(next));
      onNotice('Preferences saved.');
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingName(true);
    try {
      await api.updateProfile(name.trim());
      await onUserUpdated();
      onNotice('Profile updated.');
    } catch (err) {
      onError(err.message || 'Could not update profile.');
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePw = async (e) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      const res = await api.changePassword(currPw, newPw);
      setCurrPw('');
      setNewPw('');
      onNotice(res.message || 'Password updated.');
    } catch (err) {
      onError(err.message || 'Could not change password.');
    } finally {
      setChangingPw(false);
    }
  };

  const handleExport = async () => {
    try {
      const data = await api.exportAccountData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      downloadBlob(blob, 'devbrief_account_export.json');
      onNotice('Project data exported as JSON.');
    } catch (err) {
      onError(err.message || 'Export failed.');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Permanently delete your account and ALL your projects? This cannot be undone.')) return;
    try {
      await api.deleteAccount();
      onLogout();
    } catch (err) {
      onError(err.message || 'Could not delete account.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#26332C]">Account</h1>
        <p className="mt-1 text-sm text-[#68766C]">
          Manage your profile, security, preferences, notifications, and account data.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <form onSubmit={handleSaveProfile} className="db-surface rounded-2xl p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#26332C]">
            <CheckCircle2 className="h-4 w-4 text-[#285943]" /> Profile Information
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#26332C]">Full Name</label>
            <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="db-input w-full px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#26332C]">Email Address</label>
            <input disabled value={user?.email || ''} className="db-input w-full bg-[#F6F5EF] px-3 py-2 text-sm text-[#68766C]" />
          </div>
          <button type="submit" disabled={savingName} className="db-btn-primary px-4 py-2 text-xs">
            Save Profile
          </button>
        </form>

        {/* Security */}
        <form onSubmit={handleChangePw} className="db-surface rounded-2xl p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#26332C]">
            <Shield className="h-4 w-4 text-[#285943]" /> Account Security
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#26332C]">Current Password</label>
            <input required type="password" value={currPw} onChange={(e) => setCurrPw(e.target.value)} className="db-input w-full px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#26332C]">New Password (min 8 chars)</label>
            <input required minLength={8} type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="db-input w-full px-3 py-2 text-sm" />
          </div>
          <button type="submit" disabled={changingPw} className="db-btn-primary px-4 py-2 text-xs">
            Change Password
          </button>
        </form>

        {/* AI & Website Preferences */}
        <div className="db-surface rounded-2xl p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#26332C]">
            <Sliders className="h-4 w-4 text-[#285943]" /> AI &amp; Website Preferences
          </h2>
          <p className="text-[11px] text-[#68766C]">Saved locally in your browser for this account.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#26332C]">AI Response Style</label>
              <select value={prefs.aiStyle} onChange={(e) => savePrefs({ ...prefs, aiStyle: e.target.value })} className="db-input w-full px-3 py-2 text-xs">
                <option>Concise &amp; structured</option>
                <option>Detailed technical</option>
                <option>Step-by-step guided</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#26332C]">Default Doc Format</label>
              <select value={prefs.docFormat} onChange={(e) => savePrefs({ ...prefs, docFormat: e.target.value })} className="db-input w-full px-3 py-2 text-xs">
                <option>DOCX + PDF</option>
                <option>DOCX only</option>
                <option>PDF only</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#26332C]">Website Theme</label>
              <select value={prefs.siteTheme} onChange={(e) => savePrefs({ ...prefs, siteTheme: e.target.value })} className="db-input w-full px-3 py-2 text-xs">
                <option>Semi-Green (#285943)</option>
                <option>Minimal Neutral</option>
                <option>High Contrast Dark</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#26332C]">Frontend Stack</label>
              <select value={prefs.frontendStack} onChange={(e) => savePrefs({ ...prefs, frontendStack: e.target.value })} className="db-input w-full px-3 py-2 text-xs">
                <option>React + Tailwind CSS</option>
                <option>HTML5 + CSS3</option>
                <option>Next.js</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notifications & Data Management */}
        <div className="db-surface rounded-2xl p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#26332C]">
            <Bell className="h-4 w-4 text-[#285943]" /> Notifications &amp; Data
          </h2>
          <div className="space-y-2 text-xs text-[#26332C]">
            {[
              ['notifyProject', 'Project update notifications'],
              ['notifyWebsite', 'Website generation notifications'],
              ['notifyDocs', 'Documentation update notifications'],
            ].map(([k, label]) => (
              <label key={k} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[k])}
                  onChange={(e) => savePrefs({ ...prefs, [k]: e.target.checked })}
                  className="rounded border-[#A8BFA8] text-[#285943] focus:ring-[#789B82]"
                />
                {label}
              </label>
            ))}
          </div>
          <div className="border-t border-[#DFE6DD] pt-4 space-y-3">
            <p className="flex items-center gap-1.5 text-xs text-[#68766C]">
              <Database className="h-3.5 w-3.5 text-[#285943]" />
              Uploaded Reference Storage Used: <strong>{formatBytes(storageBytes)}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleExport} className="db-btn-secondary px-3.5 py-1.5 text-xs">
                <Download className="h-3.5 w-3.5" /> Export Project Data (JSON)
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <AlertCircle className="h-3.5 w-3.5" /> Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== HELP & SUPPORT ==================== */
export function HelpSection() {
  const faqs = [
    ['How do I start a new website specification?', 'Click Build Website in the sidebar, enter your title, category, description, and optional reference images, then click Create & Analyze.'],
    ['How do I add or change features?', 'Open Screen 2 (AI Chat & Docs) and ask the Gemini AI assistant to add, edit, or remove any feature. Your live documentation updates automatically while keeping manual edits.'],
    ['Why do Screen 3 demos show an Interactive Preview Fallback badge?', 'External MP4 AI video generation requires configuring VIDEO_API_KEY in backend environment variables. Until then, DevBrief renders honest, interactive animated walkthroughs from your real project brief.'],
    ['How can I export my specification?', 'Use DOWNLOAD DOCX or DOWNLOAD PDF on Screen 2, or access all generated files inside the Library section.'],
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#26332C]">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-[#68766C]">
          Quick guidance for getting the most out of the DevBrief three-screen developer workflow.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {faqs.map(([q, a]) => (
          <div key={q} className="db-surface rounded-2xl p-5">
            <h3 className="flex items-start gap-2 text-sm font-bold text-[#26332C]">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#285943]" />
              {q}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#68766C]">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
