import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Plus,
  LogOut,
  ArrowRight,
  Trash2,
  Loader2,
  AlertCircle,
  FolderOpen,
  CheckCircle2,
  Clock,
  Pencil,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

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
    draft: 'bg-slate-100 text-slate-700',
    analyzed: 'bg-blue-50 text-blue-700',
    under_analysis: 'bg-blue-50 text-blue-700',
    requirements_confirmed: 'bg-indigo-50 text-indigo-700',
    brief_ready: 'bg-purple-50 text-purple-700',
    changes_requested: 'bg-amber-50 text-amber-800',
    approved: 'bg-emerald-50 text-emerald-700',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status] || map.draft}`}>
      {(status || 'draft').replace(/_/g, ' ')}
    </span>
  );
}

export default function UnifiedDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Restaurant Website');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingProj, setEditingProj] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('Restaurant Website');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await api.listProjects();
      setProjects(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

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
      setShowCreate(false);
      setTitle('');
      setDescription('');
      navigate(`/projects/${proj.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, projTitle) => {
    if (!window.confirm(`Delete project "${projTitle}" permanently?`)) return;
    try {
      await api.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditProject = (proj) => {
    setEditingProj(proj);
    setEditTitle(proj.title);
    setEditCategory(proj.category);
  };

  const handleSaveEditProject = async (e) => {
    e.preventDefault();
    if (!editingProj || editTitle.trim().length < 2) return;
    setSavingEdit(true);
    setError('');
    try {
      const updated = await api.updateProject(editingProj.id, {
        title: editTitle.trim(),
        category: editCategory,
      });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEditingProj(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const approvedCount = projects.filter((p) => p.is_approved).length;
  const inProgressCount = projects.length - approvedCount;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900">DevBrief</span>
              <span className="ml-2 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                {user?.role}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-600 sm:inline">{user?.name}</span>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {user?.role === 'developer' ? 'Approved Project Briefs' : 'Your Projects'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {user?.role === 'developer'
                ? 'Read-only access to client-approved, developer-ready briefs.'
                : 'Manage requirement analysis, feature selections, briefs, and demo approvals.'}
            </p>
          </div>
          {user?.role === 'client' && (
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> New Project
            </button>
          )}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Projects</p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <FolderOpen className="h-5 w-5 text-blue-600" /> {projects.length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">In Progress</p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Clock className="h-5 w-5 text-amber-500" /> {inProgressCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Approved</p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" /> {approvedCount}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {showCreate && user?.role === 'client' && (
          <form
            onSubmit={handleCreate}
            className="mt-6 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-slate-900">Create a New Project</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Project Title</label>
                <input
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Spice Garden Restaurant"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Describe your website idea
              </label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Example: I need a modern website for my restaurant."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Create &amp; Analyze
              </button>
            </div>
          </form>
        )}

        <div className="mt-8">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading projects…
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
              <FolderOpen className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-base font-semibold text-slate-800">No projects yet</h3>
              <p className="mt-1 text-sm text-slate-500">
                {user?.role === 'developer'
                  ? 'Approved client project briefs will appear here automatically.'
                  : 'Click "New Project" above to start your first three-screen DevBrief flow.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                          {p.category}
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-slate-900">{p.title}</h3>
                      </div>
                      <StatusPill status={p.status} />
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                      {p.original_description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-500">
                      Brief v{p.current_brief_version} · Updated{' '}
                      {new Date(p.updated_at).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      {user?.role === 'client' && (
                        <>
                          <button
                            onClick={() => openEditProject(p)}
                            title="Rename or change category"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id, p.title)}
                            title="Delete project"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <Link
                        to={`/projects/${p.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        {user?.role === 'developer' ? 'View Brief' : 'Continue Project'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {editingProj && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveEditProject}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Edit Project Details</h2>
            <p className="mt-1 text-xs text-slate-500">
              Rename the project or update its category. Original description remains unchanged.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Project Title</label>
                <input
                  required
                  minLength={2}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProj(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
