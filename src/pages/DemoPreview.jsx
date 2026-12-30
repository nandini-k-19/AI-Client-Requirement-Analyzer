import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sliders,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  RotateCcw,
  Save,
  History,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_ACCENT_PRESETS } from '../utils/constants';
import DemoPreview from '../components/DemoPreview';
import StatusBadge from '../components/StatusBadge';

export default function DemoPreviewPage() {
  const { id } = useParams();
  const {
    projects,
    activeProject,
    getProjectById,
    setActiveProjectId,
    updateProject,
    pushToast,
  } = useApp();

  const project = (id ? getProjectById(id) : activeProject) || projects[0] || null;
  const [config, setConfig] = useState(project?.demoConfig || {});
  const [feedbackNote, setFeedbackNote] = useState('');
  const [feedbackDecision, setFeedbackDecision] = useState('Change Requested');

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
      setConfig(project.demoConfig || {});
    }
  }, [project?.id, setActiveProjectId]);

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">No project selected</h2>
        <Link to="/projects/new" className="btn-primary mt-4">
          Create New Project
        </Link>
      </div>
    );
  }

  const saveCustomization = (e) => {
    e.preventDefault();
    const nextRev = (project.demoConfig?.revision || 1) + 1;
    updateProject(
      project.id,
      {
        demoConfig: { ...config, revision: nextRev },
        demoStatus: project.demoStatus === 'Changes Requested' ? 'Revised Demo' : project.demoStatus,
        demoReviewStatus: 'Pending Review',
        demoApprovedAt: null,
      },
      {
        type: 'docs_updated',
        action: 'Demo Revised',
        detail: `Updated preview brand/content (v${nextRev}); demo review reset to Pending Review.`,
      }
    );
    pushToast(`Demo preview updated (v${nextRev}).`, 'success');
  };

  const logFeedback = (e) => {
    e.preventDefault();
    if (!feedbackNote.trim()) return;
    const isApproved = feedbackDecision === 'Approved';
    const entry = {
      id: `fb_${Date.now()}`,
      date: new Date().toISOString(),
      author: 'Client (recorded by Developer)',
      sentiment: feedbackDecision,
      note: feedbackNote.trim(),
    };
    updateProject(
      project.id,
      {
        feedbackLog: [entry, ...(project.feedbackLog || [])],
        demoStatus: isApproved ? 'Client Approved' : 'Changes Requested',
        status: isApproved ? 'Client Approved' : 'Changes Requested',
      },
      {
        action: isApproved ? 'Client Approved Demo' : 'Changes Requested on Demo',
        detail: feedbackNote.trim(),
      }
    );
    setFeedbackNote('');
    pushToast(
      isApproved ? 'Client approval recorded!' : 'Feedback logged. Update demo when ready.',
      isApproved ? 'success' : 'info'
    );
  };

  const liveProjectPreview = { ...project, demoConfig: config };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/projects/${project.id}/documentation`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline dark:text-cyan-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Split Screen
            </Link>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Demo Website Studio — {project.name}
            </h1>
            <StatusBadge status={project.demoStatus || 'Draft'} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              updateProject(
                project.id,
                { demoStatus: 'Ready for Client Review', status: 'Demo Ready' },
                { action: 'Marked Ready for Client Review', detail: 'Developer prepared demo for external sharing.' }
              );
              pushToast('Marked Ready for Client Review.', 'success');
            }}
            className="btn-secondary text-xs"
          >
            <Send className="h-3.5 w-3.5" /> Mark Ready for Review
          </button>
          <button
            onClick={() => {
              updateProject(
                project.id,
                { demoStatus: 'Client Approved', status: 'Client Approved' },
                { action: 'Client Approved Demo', detail: 'Developer recorded approval received outside DevBrief.' }
              );
              pushToast('Client approval recorded!', 'success');
            }}
            className="btn-success text-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Record Approval
          </button>
        </div>
      </div>

      {/* Studio Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Live Preview Canvas */}
        <div className="xl:col-span-8">
          <DemoPreview project={liveProjectPreview} />
        </div>

        {/* Right Developer Controls */}
        <div className="space-y-5 xl:col-span-4">
          <form onSubmit={saveCustomization} className="card space-y-3.5 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sliders className="h-4 w-4 text-[#2563EB]" />
              Live Demo Editor
            </div>
            <div>
              <label className="label-text">Brand Name</label>
              <input
                className="input-field"
                value={config.brandName || ''}
                onChange={(e) => setConfig((p) => ({ ...p, brandName: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Hero Tagline</label>
              <textarea
                rows={2}
                className="input-field"
                value={config.tagline || ''}
                onChange={(e) => setConfig((p) => ({ ...p, tagline: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">CTA Button Text</label>
              <input
                className="input-field"
                value={config.heroCta || ''}
                onChange={(e) => setConfig((p) => ({ ...p, heroCta: e.target.value }))}
              />
            </div>
            <div>
              <label className="label-text">Accent Palette</label>
              <div className="flex flex-wrap gap-2">
                {DEMO_ACCENT_PRESETS.map((c) => (
                  <button
                    type="button"
                    key={c.hex}
                    onClick={() => setConfig((p) => ({ ...p, accentColor: c.hex }))}
                    title={c.name}
                    className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${
                      config.accentColor === c.hex ? 'border-slate-900 ring-2 ring-blue-500/40 dark:border-white' : 'border-white dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-primary flex-1 text-xs">
                <Save className="h-3.5 w-3.5" /> Save Revision
              </button>
              <button
                type="button"
                onClick={() => {
                  updateProject(project.id, { demoStatus: 'Revised Demo', status: 'Demo Ready' });
                  pushToast('Marked as Revised Demo.', 'info');
                }}
                className="btn-secondary text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          <form onSubmit={logFeedback} className="card space-y-3 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <MessageSquarePlus className="h-4 w-4 text-[#7C3AED]" />
              Record External Feedback
            </div>
            <select
              className="input-field text-xs"
              value={feedbackDecision}
              onChange={(e) => setFeedbackDecision(e.target.value)}
            >
              <option value="Change Requested">Changes Requested</option>
              <option value="Approved">Approved</option>
            </select>
            <textarea
              rows={3}
              required
              value={feedbackNote}
              onChange={(e) => setFeedbackNote(e.target.value)}
              placeholder="Paste feedback received from client via WhatsApp, email, or call..."
              className="input-field text-xs"
            />
            <button type="submit" className="btn-primary w-full text-xs">
              Log Client Feedback
            </button>
          </form>

          {/* Revision History */}
          <div className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-white">
                <History className="h-4 w-4 text-slate-400" />
                Revision History
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                v{project.demoConfig?.revision || 1}
              </span>
            </div>
            <ol className="mt-3 max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {[...(project.history || [])]
                .reverse()
                .filter((h) =>
                  ['docs_updated', 'demo_review', 'developer_feedback', 'client_approval'].includes(h.type) ||
                  /demo|revision|approved|feedback/i.test(h.action || '')
                )
                .slice(0, 8)
                .map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A] dark:text-white">
                        {item.action}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {new Date(item.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.detail}
                    </p>
                  </li>
                ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
