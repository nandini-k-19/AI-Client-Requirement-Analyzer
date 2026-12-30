import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Trash2,
  Pencil,
  Save,
  X,
  CheckCircle2,
  History,
  SearchCheck,
  Sparkles,
  FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROJECT_STATUSES, PROJECT_CATEGORIES } from '../utils/constants';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    getProjectById,
    setActiveProjectId,
    updateProject,
    deleteProject,
    pushToast,
  } = useApp();

  const project = getProjectById(id);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('requirements'); // requirements | features | docs

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
      setForm({
        name: project.name,
        clientReference: project.clientReference,
        category: project.category,
        description: project.description || '',
        status: project.status,
      });
    }
  }, [project?.id, setActiveProjectId]);

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
          Project not found
        </h2>
        <p className="mt-1 text-xs text-slate-500">It may have been deleted from local storage.</p>
        <Link to="/projects" className="btn-primary mt-4 text-xs">
          Back to My Projects
        </Link>
      </div>
    );
  }

  const accepted = (project.features || []).filter((f) => f.status === 'accepted');
  const rejected = (project.features || []).filter((f) => f.status === 'rejected');
  const questions = project.analysis?.clarificationQuestions || [];
  const confirmedQs = questions.filter((q) => q.status === 'Confirmed').length;

  // Simple 3-step progress calculation
  const progressPct =
    project.status === 'Client Approved' || project.status === 'Ready for Development'
      ? 100
      : project.documentation
      ? 80
      : accepted.length > 0
      ? 55
      : project.analysis
      ? 30
      : 10;

  const saveEdit = (e) => {
    e.preventDefault();
    if (!form.name?.trim()) return;
    updateProject(
      project.id,
      {
        name: form.name.trim(),
        clientReference: form.clientReference?.trim() || 'Client Reference',
        category: form.category,
        description: form.description?.trim() || '',
        status: form.status,
      },
      { action: 'Project Updated', detail: `Status set to "${form.status}".` }
    );
    setEditing(false);
    pushToast('Project details updated.', 'success');
  };

  const tabs = [
    {
      id: 'requirements',
      label: 'Requirements',
      icon: SearchCheck,
      to: `/projects/${project.id}/requirements`,
    },
    {
      id: 'features',
      label: 'Recommendations & Docs',
      icon: Sparkles,
      to: `/projects/${project.id}/features`,
    },
    {
      id: 'docs',
      label: 'Demo & Website',
      icon: FileText,
      to: `/projects/${project.id}/documentation`,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to My Projects
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditing((v) => !v)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? 'Cancel' : 'Edit'}
          </button>
          <button
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Compact Project Information Section */}
      {editing ? (
        <form onSubmit={saveEdit} className="card space-y-4 p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Edit Project Information
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Project Name</label>
              <input
                className="input-field"
                value={form.name || ''}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label-text">Client Reference</label>
              <input
                className="input-field"
                value={form.clientReference || ''}
                onChange={(e) => setForm((p) => ({ ...p, clientReference: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Workflow Status</label>
              <select
                className="input-field"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.description || ''}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary text-xs">
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              <Save className="h-3.5 w-3.5" /> Save Changes
            </button>
          </div>
        </form>
      ) : (
        <section className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {project.category}
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <StatusBadge status={project.status} size="xs" />
                {project.demoReviewStatus && (
                  <StatusBadge status={project.demoReviewStatus} size="xs" />
                )}
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
                {project.name}
              </h1>
              {project.description && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {project.description}
                </p>
              )}
            </div>

            <div className="text-right text-xs text-slate-400 dark:text-slate-500">
              <div>Updated {new Date(project.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
              <div className="mt-0.5">{project.clientReference}</div>
            </div>
          </div>

          {/* Simple Progress Indicator */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Workflow Progress
              </span>
              <span className="font-semibold text-[#2563EB] dark:text-blue-400">
                {progressPct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Three Main Workflow Navigation Tabs */}
      <section className="card overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800">
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex shrink-0 items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors ${
                  active
                    ? 'text-[#2563EB] dark:text-blue-400'
                    : 'text-slate-500 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>
                  {idx + 1}. {tab.label}
                </span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#2563EB] dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Focused Tab Content */}
        <div className="p-6">
          {activeTab === 'requirements' && (
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
              <div className="min-w-0 flex-1 space-y-3">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Requirements Snapshot
                </h2>
                <blockquote className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 text-xs italic leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                  &ldquo;{project.originalMessage}&rdquo;
                </blockquote>
                <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600 dark:text-slate-300">
                  <span>Confirmed: <strong className="text-emerald-600">{project.analysis?.confirmed?.length || 0}</strong></span>
                  <span>Missing: <strong className="text-amber-600">{project.analysis?.missing?.length || 0}</strong></span>
                  <span>Unclear: <strong className="text-blue-600">{project.analysis?.unclear?.length || 0}</strong></span>
                  <span>Conflicting: <strong className="text-red-600">{project.analysis?.conflicting?.length || 0}</strong></span>
                  <span>Questions: <strong>{confirmedQs}/{questions.length}</strong></span>
                </div>
              </div>
              <Link
                to={`/projects/${project.id}/requirements`}
                className="btn-primary shrink-0 text-xs"
              >
                Open Requirements Analysis
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {activeTab === 'features' && (
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
              <div className="min-w-0 flex-1 space-y-3">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Feature Scope ({accepted.length} accepted · {rejected.length} rejected)
                </h2>
                {accepted.length === 0 ? (
                  <p className="text-xs text-slate-500">No features accepted yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {accepted.slice(0, 8).map((f) => (
                      <div key={f.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="truncate">{f.name}</span>
                      </div>
                    ))}
                  </div>
                )}
                {accepted.length > 8 && (
                  <p className="text-[11px] text-slate-400">+{accepted.length - 8} more accepted features</p>
                )}
              </div>
              <Link
                to={`/projects/${project.id}/features`}
                className="btn-primary shrink-0 text-xs"
              >
                Open Feature Recommendations
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
              <div className="min-w-0 flex-1 space-y-2.5">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Documentation &amp; Demo Preview
                </h2>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {project.documentation
                    ? `11-section project brief generated from ${accepted.length} accepted feature(s). Current demo revision: v${project.demoConfig?.revision || 1}.`
                    : 'No documentation generated yet. Open Screen 3 to generate your project brief and interactive demo preview.'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <StatusBadge status={project.demoReviewStatus || 'Pending Review'} size="xs" />
                  <StatusBadge status={project.demoStatus || 'Draft'} size="xs" />
                  {project.demoApprovedAt && (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      Approved {new Date(project.demoApprovedAt).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {project.generatedWebsite && (
                  <Link
                    to={`/projects/${project.id}/website`}
                    className="btn-secondary text-xs"
                  >
                    Generated Website
                  </Link>
                )}
                <Link
                  to={`/projects/${project.id}/documentation`}
                  className="btn-primary text-xs"
                >
                  Open Demo &amp; Website
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Compact Change History */}
      <section className="card p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-white">
          <History className="h-4 w-4 text-slate-400" />
          Activity History
        </div>
        <ol className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {[...(project.history || [])].reverse().slice(0, 8).map((item) => (
            <li key={item.id} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                  {item.action}
                </span>
                <span className="mx-1.5 text-slate-300 dark:text-slate-700">—</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {item.detail}
                </span>
              </div>
              <span className="shrink-0 text-[11px] text-slate-400">
                {new Date(item.date).toLocaleString()}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <ConfirmModal
        open={deleteOpen}
        title="Delete Project"
        message={
          <>
            Permanently remove <strong>{project.name}</strong> and all of its analysis, features, documentation, and demo revisions?
          </>
        }
        confirmLabel="Delete Permanently"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteProject(project.id);
          navigate('/projects');
        }}
      />
    </div>
  );
}
