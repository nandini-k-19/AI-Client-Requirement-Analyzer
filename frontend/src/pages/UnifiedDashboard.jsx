import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Clock,
  Pencil,
  Upload,
  X,
  Image as ImageIcon,
  Globe,
  FileText,
  Sparkles,
  Menu,
  Search,
  Download,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AmbientBackground from '../components/AmbientBackground';
import { DevBriefBotAvatar } from '../components/DevBriefLogo';
import DeveloperSidebar from '../components/DeveloperSidebar';
import {
  HistorySection,
  LibrarySection,
  ConnectorsSection,
  SettingsSection,
  HelpSection,
} from '../components/WorkspaceSections';

const CATEGORIES = [
  'Restaurant Website',
  'E-commerce Website',
  'Portfolio Website',
  'Clinic / Healthcare Website',
  'Education / LMS Website',
  'SaaS Landing Page',
  'Other Website',
];

function StatusPill({ status }) {
  const map = {
    draft: 'bg-[#EEF2EB] text-[#68766C] border-[#DFE6DD]',
    analyzed: 'bg-[#EEF2EB] text-[#285943] border-[#A8BFA8]',
    under_analysis: 'bg-[#EEF2EB] text-[#285943] border-[#A8BFA8]',
    requirements_confirmed: 'bg-[#E2EBE0] text-[#285943] border-[#789B82]',
    brief_ready: 'bg-[#DDE7DA] text-[#285943] border-[#789B82]',
    changes_requested: 'bg-amber-50 text-amber-800 border-amber-300',
    approved: 'bg-[#285943] text-white border-[#285943]',
  };
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${map[status] || map.draft}`}>
      {(status || 'draft').replace(/_/g, ' ')}
    </span>
  );
}

export default function UnifiedDashboard() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Build Website form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Restaurant Website');
  const [description, setDescription] = useState('');
  const [refImages, setRefImages] = useState([]);
  const [creating, setCreating] = useState(false);

  // My Websites & Recent filters
  const [webFilter, setWebFilter] = useState('all');
  const [webSearch, setWebSearch] = useState('');
  const [recentSort, setRecentSort] = useState('updated');

  // Edit modal
  const [editingProj, setEditingProj] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('Restaurant Website');
  const [savingEdit, setSavingEdit] = useState(false);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rows, ov] = await Promise.all([
        api.listProjects(),
        api.workspaceOverview().catch(() => null),
      ]);
      setProjects(rows || []);
      setOverview(ov);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handlePickImages = (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    const next = [];
    for (const f of picked) {
      if (!allowed.includes(f.type) && !/\.(png|jpe?g|webp)$/i.test(f.name)) {
        setError(`Unsupported format: "${f.name}". Allowed: PNG, JPG, JPEG, WEBP.`);
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        setError(`"${f.name}" exceeds the 5 MB limit.`);
        return;
      }
      next.push({ file: f, previewUrl: URL.createObjectURL(f) });
    }
    setError('');
    setRefImages((prev) => [...prev, ...next].slice(0, 6));
    e.target.value = '';
  };

  const removePickedImage = (idx) => {
    setRefImages((prev) => {
      if (prev[idx]) URL.revokeObjectURL(prev[idx].previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const proj = await api.createProject({
        title: title.trim(),
        category,
        original_description: description.trim(),
      });
      if (refImages.length > 0) {
        await api.uploadProjectImages(proj.id, refImages.map((r) => r.file));
      }
      refImages.forEach((r) => URL.revokeObjectURL(r.previewUrl));
      setTitle('');
      setDescription('');
      setRefImages([]);
      navigate(`/projects/${proj.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, projTitle) => {
    if (!window.confirm(`Delete "${projTitle}" permanently?`)) return;
    try {
      await api.deleteProject(id);
      await loadWorkspace();
      flash(`Deleted "${projTitle}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownloadSite = async (p) => {
    try {
      const blob = await api.downloadWebsiteHtml(p.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${p.title.replace(/\s+/g, '_')}_website_v${p.current_brief_version || 1}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      flash('Downloaded starter website HTML.');
    } catch (err) {
      setError(err.message || 'Generate documentation on Screen 2 before downloading.');
    }
  };

  const handleSaveEditProject = async (e) => {
    e.preventDefault();
    if (!editingProj || editTitle.trim().length < 2) return;
    setSavingEdit(true);
    setError('');
    try {
      await api.updateProject(editingProj.id, { title: editTitle.trim(), category: editCategory });
      setEditingProj(null);
      await loadWorkspace();
      flash('Project details updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const stats = overview?.stats || {
    total_websites: projects.filter((p) => p.current_brief_version > 0).length,
    websites_in_progress: projects.filter((p) => !p.is_approved).length,
    completed_websites: projects.filter((p) => p.is_approved).length,
    saved_projects: projects.length,
    total_ai_conversations: 0,
    documentation_files: 0,
    storage_bytes: 0,
  };

  const filteredWebsites = projects
    .filter((p) => {
      if (webFilter === 'completed') return p.is_approved;
      if (webFilter === 'in_progress') return !p.is_approved && p.current_brief_version > 0;
      if (webFilter === 'draft') return p.current_brief_version === 0;
      return true;
    })
    .filter((p) => !webSearch.trim() || p.title.toLowerCase().includes(webSearch.toLowerCase()));

  const sortedRecent = [...projects].sort((a, b) => {
    if (recentSort === 'created') return new Date(b.created_at) - new Date(a.created_at);
    if (recentSort === 'title') return a.title.localeCompare(b.title);
    return new Date(b.updated_at) - new Date(a.updated_at);
  });

  return (
    <div className="relative flex min-h-screen text-[#26332C]">
      <AmbientBackground variant="subtle" />

      <DeveloperSidebar
        active={section}
        onSelect={setSection}
        onLogout={handleLogout}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        userName={user?.name}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (mobile hamburger + breadcrumb) */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#DFE6DD] bg-[#F6F5EF]/90 px-5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-[#26332C] hover:bg-[#EEF2EB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold capitalize text-[#26332C]">
              {section === 'build' ? 'Build Website' : section === 'websites' ? 'My Websites' : section === 'recent' ? 'Recent Projects' : section === 'connectors' ? 'Tools & Connectors' : section === 'help' ? 'Help & Support' : section}
            </span>
          </div>
          <button type="button" onClick={() => setSection('build')} className="db-btn-primary px-3.5 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Build Website
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7">
          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-3 text-sm text-[#285943]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* ============ DASHBOARD OVERVIEW ============ */}
          {section === 'dashboard' && (
            <div className="space-y-7">
              <div
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#DFE6DD] px-6 py-5 shadow-soft"
                style={{
                  background:
                    'linear-gradient(125deg, #EEF2EB 0%, #F6F5EF 55%, #FFFFFF 100%)',
                }}
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A8BFA8] bg-white px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#285943]">
                    <Sparkles className="h-3 w-3 text-[#789B82]" /> AI Developer Workspace
                  </span>
                  <h1 className="mt-2 text-2xl font-bold text-[#26332C]">Welcome back, Developer!</h1>
                  <p className="mt-1 text-sm text-[#68766C]">
                    Manage your projects, create websites and continue your development journey.
                  </p>
                </div>
                <div className="hidden items-center gap-3 rounded-2xl border border-[#DFE6DD] bg-white/85 px-4 py-3 sm:flex">
                  <DevBriefBotAvatar size="xl" className="db-float-slow" />
                  <div className="max-w-[160px] text-[11px] leading-snug text-[#68766C]">
                    <p className="font-bold text-[#285943]">DevBrief AI Ready</p>
                    <p className="mt-0.5">Analyze specs, chat live, and preview demos.</p>
                  </div>
                </div>
              </div>

              {/* 6 Real DB-Driven Stat Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Total Websites', value: stats.total_websites, icon: Globe },
                  { label: 'Websites In Progress', value: stats.websites_in_progress, icon: Clock },
                  { label: 'Completed Websites', value: stats.completed_websites, icon: CheckCircle2 },
                  { label: 'Saved Projects', value: stats.saved_projects, icon: FolderOpen },
                  { label: 'Total AI Conversations', value: stats.total_ai_conversations, icon: Sparkles },
                  { label: 'Documentation Files', value: stats.documentation_files, icon: FileText },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div key={card.label} className="db-surface rounded-2xl p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#68766C]">
                          {card.label}
                        </p>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2EB] text-[#285943]">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-3xl font-extrabold text-[#26332C]">
                        {loading ? '—' : card.value}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Quick Actions */}
              <div className="db-surface rounded-2xl p-5">
                <h2 className="text-sm font-bold text-[#26332C]">Quick Actions</h2>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button onClick={() => setSection('build')} className="db-btn-primary px-4 py-2 text-xs">
                    + Build New Website
                  </button>
                  <button onClick={() => setSection('websites')} className="db-btn-secondary px-4 py-2 text-xs">
                    View My Websites
                  </button>
                  {projects[0] && (
                    <Link to={`/projects/${projects[0].id}`} className="db-btn-secondary px-4 py-2 text-xs">
                      Continue Recent Project
                    </Link>
                  )}
                  <button onClick={() => setSection('library')} className="db-btn-secondary px-4 py-2 text-xs">
                    Upload Reference Images
                  </button>
                  <button onClick={() => setSection('history')} className="db-btn-secondary px-4 py-2 text-xs">
                    View Activity History
                  </button>
                  <button onClick={() => setSection('connectors')} className="db-btn-secondary px-4 py-2 text-xs">
                    Open AI &amp; Connectors
                  </button>
                </div>
              </div>

              {/* Recent Projects + Recent Activity */}
              <div className="grid gap-6 lg:grid-cols-5">
                <div className="space-y-3 lg:col-span-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#26332C]">Recent Projects</h2>
                    <button onClick={() => setSection('recent')} className="text-xs font-semibold text-[#285943] hover:underline">
                      View all →
                    </button>
                  </div>
                  {(overview?.recent_projects || []).length === 0 ? (
                    <div className="db-surface rounded-2xl py-10 text-center text-xs text-[#68766C]">
                      No projects yet — click <strong>+ Build New Website</strong> to get started.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {overview.recent_projects.slice(0, 4).map((p) => (
                        <div key={p.id} className="db-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                          <div>
                            <p className="text-sm font-bold text-[#26332C]">{p.title}</p>
                            <p className="text-xs text-[#68766C]">
                              {p.category} · {p.workflow_stage} · {new Date(p.updated_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusPill status={p.status} />
                            <Link to={`/projects/${p.id}`} className="db-btn-primary px-3 py-1.5 text-xs">
                              Open <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3 lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#26332C]">Recent Activity</h2>
                    <button onClick={() => setSection('history')} className="text-xs font-semibold text-[#285943] hover:underline">
                      Full log →
                    </button>
                  </div>
                  <div className="db-surface divide-y divide-[#DFE6DD] rounded-2xl">
                    {(overview?.recent_activity || []).length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#68766C]">No activity yet.</p>
                    ) : (
                      overview.recent_activity.slice(0, 6).map((a) => (
                        <div key={a.id} className="px-4 py-3 text-xs">
                          <p className="font-semibold text-[#26332C]">{a.title}</p>
                          <p className="mt-0.5 text-[#68766C]">
                            {a.project_title} · {a.created_at ? new Date(a.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : ''}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============ BUILD WEBSITE ============ */}
          {section === 'build' && (
            <form onSubmit={handleCreate} className="db-surface mx-auto max-w-3xl rounded-2xl p-6 sm:p-8">
              <h1 className="text-2xl font-bold text-[#26332C]">Build Website</h1>
              <p className="mt-1 text-sm text-[#68766C]">
                Describe your website and upload reference images (PNG, JPG, JPEG, WEBP — up to 6 images, 5 MB each) for AI requirements and visual analysis.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#26332C]">Project Title</label>
                  <input required minLength={2} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Spice Garden Restaurant" className="db-input w-full px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#26332C]">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="db-input w-full px-3.5 py-2.5 text-sm">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-sm font-medium text-[#26332C]">Description</label>
                <textarea required minLength={10} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Explain website requirements, expected functionality, and project goals…" className="db-input w-full px-3.5 py-2.5 text-sm" />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#26332C]">
                  <ImageIcon className="h-4 w-4 text-[#789B82]" /> Browse &amp; Upload Reference Images
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#A8BFA8] bg-[#EEF2EB]/50 px-4 py-6 text-center transition hover:bg-[#EEF2EB]">
                  <Upload className="h-5 w-5 text-[#285943]" />
                  <span className="mt-1.5 text-xs font-semibold text-[#285943]">Click to browse PNG, JPG, JPEG, or WEBP</span>
                  <span className="mt-0.5 text-[11px] text-[#68766C]">Layout, color preferences, logo references, or page designs</span>
                  <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" multiple onChange={handlePickImages} className="hidden" />
                </label>
                {refImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
                    {refImages.map((img, idx) => (
                      <div key={img.previewUrl} className="relative overflow-hidden rounded-xl border border-[#DFE6DD] bg-white">
                        <img src={img.previewUrl} alt={img.file.name} className="h-20 w-full object-cover" />
                        <button type="button" onClick={() => removePickedImage(idx)} className="absolute right-1 top-1 rounded-full bg-[#26332C]/80 p-1 text-white hover:bg-rose-700">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setSection('dashboard')} className="rounded-xl border border-[#DFE6DD] px-4 py-2 text-sm font-medium text-[#26332C] hover:bg-[#EEF2EB]">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="db-btn-primary px-6 py-2.5 text-sm shadow-glow">
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />} Create &amp; Analyze
                </button>
              </div>
            </form>
          )}

          {/* ============ MY WEBSITES ============ */}
          {section === 'websites' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#26332C]">My Websites</h1>
                <p className="mt-1 text-sm text-[#68766C]">Manage, preview, rename, download, or delete your websites.</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    ['all', 'All Websites'],
                    ['in_progress', 'In Progress'],
                    ['completed', 'Completed'],
                    ['draft', 'Draft'],
                  ].map(([id, label]) => (
                    <button key={id} onClick={() => setWebFilter(id)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${webFilter === id ? 'bg-[#285943] text-white' : 'border border-[#DFE6DD] bg-white text-[#26332C] hover:bg-[#EEF2EB]'}`}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative min-w-[200px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8A978D]" />
                  <input value={webSearch} onChange={(e) => setWebSearch(e.target.value)} placeholder="Search websites…" className="db-input w-full py-2 pl-9 pr-3 text-xs" />
                </div>
              </div>

              {filteredWebsites.length === 0 ? (
                <div className="db-surface rounded-2xl py-12 text-center text-sm text-[#68766C]">No websites match this filter.</div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {filteredWebsites.map((p) => (
                    <div key={p.id} className="db-surface overflow-hidden rounded-2xl">
                      <div className="flex h-24 items-center justify-between px-5 text-white" style={{ background: 'linear-gradient(135deg, #285943 0%, #5B8168 65%, #789B82 100%)' }}>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#EEF2EB]/80">{p.category}</p>
                          <h3 className="text-lg font-bold">{p.title}</h3>
                        </div>
                        <StatusPill status={p.status} />
                      </div>
                      <div className="space-y-3 p-5">
                        <p className="line-clamp-2 text-xs text-[#68766C]">{p.original_description}</p>
                        <p className="text-[11px] text-[#68766C]">
                          Spec v{p.current_brief_version} · Created {new Date(p.created_at).toLocaleDateString()} · Updated {new Date(p.updated_at).toLocaleDateString()}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 border-t border-[#DFE6DD] pt-3">
                          <Link to={`/projects/${p.id}`} className="db-btn-primary px-3 py-1.5 text-xs">
                            Open Website
                          </Link>
                          {p.current_brief_version > 0 && (
                            <button onClick={() => handleDownloadSite(p)} className="db-btn-secondary px-3 py-1.5 text-xs">
                              <Download className="h-3.5 w-3.5" /> Source HTML
                            </button>
                          )}
                          <button onClick={() => { setEditingProj(p); setEditTitle(p.title); setEditCategory(p.category); }} className="rounded-lg p-1.5 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]" title="Rename">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDelete(p.id, p.title)} className="rounded-lg p-1.5 text-[#68766C] hover:bg-rose-50 hover:text-rose-700" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============ RECENT PROJECTS ============ */}
          {section === 'recent' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#26332C]">Recent Projects</h1>
                  <p className="mt-1 text-sm text-[#68766C]">Pick up any saved project from its current workflow stage.</p>
                </div>
                <select value={recentSort} onChange={(e) => setRecentSort(e.target.value)} className="db-input px-3 py-2 text-xs">
                  <option value="updated">Sort: Recently Updated</option>
                  <option value="created">Sort: Recently Created</option>
                  <option value="title">Sort: Title (A–Z)</option>
                </select>
              </div>
              {sortedRecent.length === 0 ? (
                <div className="db-surface rounded-2xl py-12 text-center text-sm text-[#68766C]">No saved projects yet.</div>
              ) : (
                <div className="db-surface divide-y divide-[#DFE6DD] rounded-2xl">
                  {sortedRecent.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div>
                        <p className="text-sm font-bold text-[#26332C]">{p.title}</p>
                        <p className="mt-0.5 text-xs text-[#68766C]">
                          {p.category} · {p.is_approved ? 'Completed' : p.current_brief_version > 0 ? 'Screen 3 — Demo & Website' : p.requirements_confirmed ? 'Screen 2 — AI Chat & Docs' : 'Screen 1 — Requirements & Analysis'} · Updated {new Date(p.updated_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusPill status={p.status} />
                        <Link to={`/projects/${p.id}`} className="db-btn-primary px-3.5 py-1.5 text-xs">
                          Continue Project <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'history' && <HistorySection projects={projects} />}
          {section === 'library' && <LibrarySection onNotice={flash} onError={setError} />}
          {section === 'connectors' && <ConnectorsSection />}
          {section === 'settings' && (
            <SettingsSection
              user={user}
              storageBytes={stats.storage_bytes || 0}
              onUserUpdated={refreshUser}
              onLogout={handleLogout}
              onNotice={flash}
              onError={setError}
            />
          )}
          {section === 'help' && <HelpSection />}
        </main>
      </div>

      {editingProj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332C]/35 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleSaveEditProject} className="w-full max-w-md rounded-2xl border border-[#DFE6DD] bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-[#26332C]">Rename / Edit Project</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#26332C]">Project Title</label>
                <input required minLength={2} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="db-input w-full px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#26332C]">Category</label>
                <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="db-input w-full px-3.5 py-2 text-sm">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingProj(null)} className="rounded-xl border border-[#DFE6DD] px-4 py-2 text-sm">Cancel</button>
              <button type="submit" disabled={savingEdit} className="db-btn-primary px-4 py-2 text-sm">Save Changes</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
