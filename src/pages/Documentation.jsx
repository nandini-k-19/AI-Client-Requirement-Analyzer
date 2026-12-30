import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Columns2,
  FileText,
  MonitorPlay,
  Sliders,
  MessageSquarePlus,
  Send,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  X,
  Code2,
  AlertCircle,
  Clock,
  Pencil,
  History,
  ShieldCheck,
  Sparkles,
  ArrowDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateDocumentation } from '../utils/documentationGenerator';
import { DEMO_ACCENT_PRESETS } from '../utils/constants';
import ProgressStepper from '../components/ProgressStepper';
import DocumentationEditor from '../components/DocumentationEditor';
import DemoPreview from '../components/DemoPreview';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

const HISTORY_TYPE_META = {
  feature_added: { label: 'Feature Added', className: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300' },
  feature_edited: { label: 'Feature Edited', className: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' },
  feature_removed: { label: 'Feature Removed', className: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300' },
  feature_decision: { label: 'Decision Changed', className: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300' },
  developer_feedback: { label: 'Dev Feedback', className: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300' },
  demo_review: { label: 'Demo Review', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300' },
  docs_updated: { label: 'Docs & Demo', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' },
  client_approval: { label: 'Client Approval', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' },
};

export default function Documentation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const reviewSectionRef = useRef(null);

  const {
    projects,
    activeProject,
    getProjectById,
    setActiveProjectId,
    updateProject,
    regenerateProjectDocs,
    pushToast,
  } = useApp();

  const project = (id ? getProjectById(id) : activeProject) || projects[0] || null;

  const [paneMode, setPaneMode] = useState('split'); // split | docs | demo
  const [editDemoOpen, setEditDemoOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [demoDraft, setDemoDraft] = useState(project?.demoConfig || {});
  const [fbText, setFbText] = useState('');
  const [fbSentiment, setFbSentiment] = useState('Change Requested');

  // Final Demo Review & Confirmation state
  const [selectedReviewOption, setSelectedReviewOption] = useState(null); // 'changes' | null
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);
  const [devFeedbackText, setDevFeedbackText] = useState(project?.demoFeedbackDraft || '');
  const [showUpdatedBanner, setShowUpdatedBanner] = useState(Boolean(location.state?.demoUpdated));
  const [historyFilter, setHistoryFilter] = useState('all');

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
      setDemoDraft(project.demoConfig || {});
      setDevFeedbackText(project.demoFeedbackDraft || '');
      if (project.demoReviewStatus === 'Changes Required') {
        setSelectedReviewOption('changes');
      } else {
        setSelectedReviewOption(null);
      }
      if (!project.documentation) {
        updateProject(project.id, {
          documentation: generateDocumentation(project),
        });
      }
    }
  }, [project?.id, project?.documentation, project?.demoReviewStatus, setActiveProjectId, updateProject]);

  useEffect(() => {
    if (location.state?.demoUpdated) {
      setShowUpdatedBanner(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state?.demoUpdated, location.pathname, navigate]);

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

  const demoReviewStatus = project.demoReviewStatus || 'Pending Review';

  const handleSaveDocs = (nextDoc) => {
    updateProject(
      project.id,
      { documentation: nextDoc },
      {
        type: 'docs_updated',
        action: 'Documentation Updated',
        detail: 'Developer edited and saved project specification brief.',
      }
    );
  };

  const handleSaveDemoConfig = (e) => {
    e.preventDefault();
    const nextRev = (project.demoConfig?.revision || 1) + 1;
    updateProject(
      project.id,
      {
        demoConfig: { ...demoDraft, revision: nextRev },
        demoStatus: project.demoStatus === 'Changes Requested' ? 'Revised Demo' : project.demoStatus,
        demoReviewStatus: 'Pending Review',
        demoApprovedAt: null,
        status: project.status === 'Changes Requested' ? 'Demo Ready' : project.status,
      },
      {
        type: 'docs_updated',
        action: 'Demo Updated',
        detail: `Updated demo customization (Revision v${nextRev}); demo review reset to Pending Review.`,
      }
    );
    setEditDemoOpen(false);
    pushToast(`Demo updated to revision v${nextRev}. Review & confirm below.`, 'success');
  };

  const handleRecordFeedback = (e) => {
    e.preventDefault();
    if (!fbText.trim()) return;
    const entry = {
      id: `fb_${Date.now()}`,
      date: new Date().toISOString(),
      author: 'Client (recorded externally by Developer)',
      sentiment: fbSentiment,
      note: fbText.trim(),
    };
    const isApproved = fbSentiment === 'Approved';
    const nextDemoStatus = isApproved ? 'Client Approved' : 'Changes Requested';
    const nextProjStatus = isApproved ? 'Client Approved' : 'Changes Requested';

    updateProject(
      project.id,
      {
        feedbackLog: [entry, ...(project.feedbackLog || [])],
        demoStatus: nextDemoStatus,
        status: nextProjStatus,
      },
      {
        type: isApproved ? 'client_approval' : 'developer_feedback',
        action: isApproved ? 'Client Approval Recorded' : 'Client Feedback Recorded',
        detail: fbText.trim().slice(0, 140),
      }
    );
    setFbText('');
    setFeedbackOpen(false);
    pushToast(
      isApproved
        ? 'Client approval recorded! Ready to move into development.'
        : 'Client feedback logged. Update demo and resubmit.',
      isApproved ? 'success' : 'info'
    );
  };

  const setDemoWorkflowStatus = (demoStatus, projStatus, logAction, logDetail, type = 'general') => {
    updateProject(
      project.id,
      {
        demoStatus,
        status: projStatus,
        stage: projStatus === 'Ready for Development' ? 'approved' : project.stage,
      },
      { type, action: logAction, detail: logDetail }
    );
    pushToast(`Status updated: ${demoStatus}`, 'success');
  };

  // --- Final Demo Review Option Handlers ---

  const handleConfirmDemoApproved = () => {
    const nowIso = new Date().toISOString();
    updateProject(
      project.id,
      {
        demoReviewStatus: 'Demo Approved',
        demoApprovedAt: nowIso,
        pendingDemoRefresh: false,
      },
      {
        type: 'demo_review',
        action: 'Demo Approved (Developer Confirmation)',
        detail: `Developer confirmed Demo v${project.demoConfig?.revision || 1} meets project requirements. Note: Client approval remains separate.`,
      }
    );
    setConfirmDemoOpen(false);
    setSelectedReviewOption(null);
    setShowUpdatedBanner(false);
    pushToast('Demo confirmed as "Demo Approved"! Client approval remains separate.', 'success');
  };

  const handleSelectChangesRequired = () => {
    setSelectedReviewOption('changes');
    updateProject(project.id, {
      demoReviewStatus: 'Changes Required',
      demoApprovedAt: null,
    });
  };

  const handleEditFeaturesFromReview = () => {
    const trimmed = devFeedbackText.trim();
    const feedbackEntry = trimmed
      ? {
          id: `devfb_${Date.now()}`,
          date: new Date().toISOString(),
          note: trimmed,
          demoRevision: project.demoConfig?.revision || 1,
        }
      : null;

    updateProject(
      project.id,
      {
        demoReviewStatus: 'Changes Required',
        demoApprovedAt: null,
        demoFeedbackDraft: trimmed,
        developerFeedbackLog: feedbackEntry
          ? [feedbackEntry, ...(project.developerFeedbackLog || [])]
          : project.developerFeedbackLog || [],
      },
      {
        type: 'developer_feedback',
        action: 'Changes Required — Opened Screen 2',
        detail: trimmed
          ? `Developer feedback: "${trimmed.slice(0, 140)}${trimmed.length > 140 ? '…' : ''}"`
          : 'Developer chose to modify features directly on Screen 2.',
      }
    );

    navigate(`/projects/${project.id}/features`, {
      state: { fromDemoReview: true, feedbackNote: trimmed },
    });
  };

  const handleNeedMoreReview = () => {
    setSelectedReviewOption(null);
    updateProject(
      project.id,
      {
        demoReviewStatus: 'Pending Review',
        demoApprovedAt: null,
      },
      {
        type: 'demo_review',
        action: 'Marked Pending Review',
        detail: 'Developer requested more time to review the demo before confirming.',
      }
    );
    pushToast('Demo kept in "Pending Review". Revisit anytime before confirming.', 'info');
  };

  const filteredHistory = [...(project.history || [])]
    .reverse()
    .filter((item) => {
      if (historyFilter === 'all') return true;
      if (historyFilter === 'features') {
        return ['feature_added', 'feature_edited', 'feature_removed', 'feature_decision'].includes(item.type);
      }
      if (historyFilter === 'review') {
        return ['demo_review', 'developer_feedback', 'docs_updated', 'client_approval'].includes(item.type);
      }
      return true;
    });

  return (
    <div className="space-y-5 animate-fade-in">
      <ProgressStepper projectId={project.id} activeStep={3} project={project} />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {project.name}
            </h1>
            <StatusBadge status={project.status} />
            <StatusBadge status={demoReviewStatus} size="xs" />
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Screen 3 · Editable 11-section technical brief paired with dynamic prototype preview
          </p>
        </div>

        {/* Layout switchers */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#2563EB]" />
            Review &amp; Confirm
          </button>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
            {[
              { id: 'docs', icon: FileText, label: 'Docs' },
              { id: 'split', icon: Columns2, label: 'Split' },
              { id: 'demo', icon: MonitorPlay, label: 'Demo' },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  onClick={() => setPaneMode(btn.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    paneMode === btn.id
                      ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {btn.label}
                </button>
              );
            })}
          </div>
          <Link
            to={`/projects/${project.id}/demo`}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Full Demo Studio
          </Link>
        </div>
      </div>

      {/* Updated Demo Banner when returning from Screen 2 */}
      {showUpdatedBanner && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-[#06B6D4] bg-cyan-50/70 p-4 dark:bg-cyan-950/25">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#06B6D4]" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Updated Documentation &amp; Demo Ready (Revision v{project.demoConfig?.revision || 1})
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Your latest accepted features are now reflected in the brief and demo preview. Previous narrative edits were preserved, and final demo review has been reset to <strong>Pending Review</strong>.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowUpdatedBanner(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Developer Demo Workflow Action Bar */}
      <div className="card flex flex-wrap items-center justify-between gap-2.5 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setDemoDraft(project.demoConfig || {});
              setEditDemoOpen(true);
            }}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Sliders className="h-3.5 w-3.5" />
            Edit Demo
          </button>

          <button
            onClick={() =>
              navigate(`/projects/${project.id}/features`, {
                state: { fromDemoReview: true, feedbackNote: devFeedbackText.trim() },
              })
            }
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Pencil className="h-3.5 w-3.5 text-[#7C3AED]" />
            Edit Features
          </button>

          <button
            onClick={() => setFeedbackOpen(true)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-[#2563EB]" />
            Record Client Feedback
          </button>

          <button
            onClick={() =>
              setDemoWorkflowStatus(
                'Ready for Client Review',
                'Demo Ready',
                'Demo Ready for Client Review',
                'Developer marked prototype ready to share externally with client.',
                'demo_review'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
          >
            <Send className="h-3.5 w-3.5" />
            Mark Ready for Client Review
          </button>

          {project.demoStatus === 'Changes Requested' && (
            <button
              onClick={() =>
                setDemoWorkflowStatus(
                  'Revised Demo',
                  'Demo Ready',
                  'Revised Demo Prepared',
                  'Developer updated prototype after incorporating client feedback.',
                  'demo_review'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 dark:border-purple-900 dark:bg-purple-950/40 dark:text-purple-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Mark Revised Demo
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              setDemoWorkflowStatus(
                'Client Approved',
                'Client Approved',
                'Client Approved',
                'Developer recorded external client approval on documentation and demo.',
                'client_approval'
              )
            }
            className="btn-success px-3 py-1.5 text-xs"
            title="Only click once actual client approval has been received externally"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Record Client Approval
          </button>

          {(project.demoStatus === 'Client Approved' ||
            project.status === 'Client Approved' ||
            project.status === 'Ready for Development') && (
            <button
              onClick={() =>
                setDemoWorkflowStatus(
                  'Ready for Development',
                  'Ready for Development',
                  'Ready for Development',
                  'All requirements, documentation, and demo signed off for engineering.',
                  'client_approval'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Code2 className="h-3.5 w-3.5" />
              Ready for Development
            </button>
          )}
        </div>
      </div>

      {/* Main Split-Screen Workspace */}
      <div
        className={`grid gap-5 ${
          paneMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
        }`}
        style={{ minHeight: '640px' }}
      >
        {(paneMode === 'split' || paneMode === 'docs') && (
          <div className="flex min-h-[600px] flex-col">
            <DocumentationEditor
              project={project}
              onSave={handleSaveDocs}
              onRegenerate={() =>
                regenerateProjectDocs(project.id, {
                  preserveEdits: true,
                  resetDemoReview: true,
                })
              }
            />
          </div>
        )}

        {(paneMode === 'split' || paneMode === 'demo') && (
          <div className="flex min-h-[600px] flex-col">
            <DemoPreview project={project} compact={paneMode === 'split'} />
          </div>
        )}
      </div>

      {/* ============================================================
          SECTION: FINAL DEMO REVIEW & CONFIRMATION
         ============================================================ */}
      <section
        ref={reviewSectionRef}
        id="final-demo-review"
        className="card scroll-mt-24 overflow-hidden border border-slate-200 dark:border-slate-800"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
              Internal Developer Verification
            </div>
            <h2 className="mt-0.5 text-base font-bold text-[#0F172A] dark:text-white">
              Final Demo Review &amp; Confirmation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={demoReviewStatus} size="md" />
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Demo v{project.demoConfig?.revision || 1}
            </span>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <p className="max-w-2xl text-sm font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
              After reviewing the final demo, does it meet the project requirements, or do you need to make any changes?
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
              <strong>Note:</strong> Confirming here records <strong>Demo Approved</strong> (internal developer check). Client Approval remains separate.
            </div>
          </div>

          {/* Demo Approved Confirmation Banner */}
          {demoReviewStatus === 'Demo Approved' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50/80 p-4 dark:border-green-900/70 dark:bg-green-950/30">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
                <div>
                  <div className="text-sm font-bold text-green-900 dark:text-green-200">
                    Demo Approved by Developer
                  </div>
                  <p className="mt-0.5 text-xs text-green-800/90 dark:text-green-300">
                    Confirmed on{' '}
                    <strong>
                      {project.demoApprovedAt
                        ? new Date(project.demoApprovedAt).toLocaleString()
                        : 'Recorded'}
                    </strong>
                    . You may now share this demo with the client externally and click <strong>Record Client Approval</strong> once confirmed by the client.
                  </p>
                </div>
              </div>
              <StatusBadge
                status={
                  project.status === 'Client Approved'
                    ? 'Client Approved'
                    : project.demoStatus || 'Ready for Client Review'
                }
                size="xs"
              />
            </div>
          )}

          {/* Three Decision Options */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {/* Option 1: Yes – Demo Looks Good */}
            <button
              type="button"
              onClick={() => setConfirmDemoOpen(true)}
              className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card ${
                demoReviewStatus === 'Demo Approved'
                  ? 'border-[#16A34A] bg-green-50/60 ring-2 ring-green-500/20 dark:border-green-700 dark:bg-green-950/25'
                  : 'border-green-200 bg-white hover:border-[#16A34A] dark:border-green-900/60 dark:bg-slate-900'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-[#16A34A] dark:bg-green-950/60">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                Yes – Demo Looks Good
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Mark this demo as <strong>Demo Approved</strong> with date &amp; time. Client approval stays separate.
              </p>
            </button>

            {/* Option 2: No – Changes Required */}
            <button
              type="button"
              onClick={handleSelectChangesRequired}
              className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card ${
                selectedReviewOption === 'changes' || demoReviewStatus === 'Changes Required'
                  ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/20 dark:border-orange-700 dark:bg-orange-950/25'
                  : 'border-orange-200 bg-white hover:border-orange-500 dark:border-orange-900/60 dark:bg-slate-900'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-950/60">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                No – Changes Required
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Describe modifications and jump straight to <strong>Screen 2</strong> to add, edit, or remove features.
              </p>
            </button>

            {/* Option 3: Need More Review */}
            <button
              type="button"
              onClick={handleNeedMoreReview}
              className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card ${
                demoReviewStatus === 'Pending Review' && selectedReviewOption !== 'changes'
                  ? 'border-amber-400 bg-amber-50/60 ring-2 ring-amber-400/20 dark:border-amber-700 dark:bg-amber-950/20'
                  : 'border-slate-200 bg-white hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60">
                <Clock className="h-5 w-5" />
              </div>
              <div className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                Need More Review
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Keep status as <strong>Pending Review</strong> and revisit the demo anytime without approving.
              </p>
            </button>
          </div>

          {/* Option 2 Feedback Textarea + Edit Features Button */}
          {selectedReviewOption === 'changes' && (
            <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-5 animate-slide-up dark:border-orange-900/60 dark:bg-orange-950/20">
              <label htmlFor="dev-feedback" className="text-sm font-bold text-slate-900 dark:text-white">
                What changes would you like to make to this project?
              </label>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Your note will be saved to the project&apos;s change history and shown on Screen 2 so you can update features directly without returning to Screen 1.
              </p>
              <textarea
                id="dev-feedback"
                rows={4}
                value={devFeedbackText}
                onChange={(e) => {
                  const val = e.target.value;
                  setDevFeedbackText(val);
                  updateProject(project.id, { demoFeedbackDraft: val });
                }}
                placeholder="e.g., Add dietary filters to the restaurant menu, remove customer login for Phase 1, and add WhatsApp order confirmation..."
                className="input-field mt-3 bg-white dark:bg-slate-900"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Clicking <strong>Edit Features</strong> opens Screen 2 with all existing feature decisions intact.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReviewOption(null)}
                    className="btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleEditFeaturesFromReview}
                    className="btn-primary text-xs sm:text-sm"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit Features
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Change History & Feedback Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Project Change History */}
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <History className="h-4 w-4 text-[#7C3AED]" />
              Project Change History ({filteredHistory.length})
            </h3>
            <div className="flex gap-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'features', label: 'Features' },
                { id: 'review', label: 'Reviews' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setHistoryFilter(tab.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                    historyFilter === tab.id
                      ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {filteredHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No changes logged under this filter yet.</p>
            ) : (
              filteredHistory.map((item) => {
                const badge = HISTORY_TYPE_META[item.type];
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.action}
                        </span>
                        {badge && (
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                            {badge.label}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.date).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.detail}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recorded Feedback Log (Developer + Client) */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Feedback Log (Client &amp; Developer)
          </h3>
          <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {(project.feedbackLog || []).length === 0 &&
            (project.developerFeedbackLog || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                No developer or client feedback recorded yet.
              </p>
            ) : (
              <>
                {(project.developerFeedbackLog || []).map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-orange-200/70 bg-orange-50/40 p-3 dark:border-orange-900/50 dark:bg-orange-950/20"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-orange-800 dark:text-orange-300">
                        Developer Review Note (v{fb.demoRevision || 1})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(fb.date).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{fb.note}</p>
                  </div>
                ))}
                {(project.feedbackLog || []).map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {fb.author}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            fb.sentiment === 'Approved'
                              ? 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                              : 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                          }`}
                        >
                          {fb.sentiment}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(fb.date).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{fb.note}</p>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Demo Approved Modal */}
      <ConfirmModal
        open={confirmDemoOpen}
        variant="warning"
        title="Confirm Final Demo"
        message={
          <div className="space-y-2">
            <p className="font-semibold text-slate-900 dark:text-white">
              Are you sure you want to confirm this demo?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This saves the internal review status as <strong>Demo Approved</strong> with the current date and time. Actual <strong>Client Approval</strong> stays separate until you confirm it was received from the client.
            </p>
          </div>
        }
        cancelLabel="Cancel"
        confirmLabel="Confirm"
        onCancel={() => setConfirmDemoOpen(false)}
        onConfirm={handleConfirmDemoApproved}
      />

      {/* Edit Demo Modal */}
      {editDemoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleSaveDemoConfig} className="card w-full max-w-lg p-6 shadow-2xl animate-slide-up">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Customize Demo Preview
                </h3>
                <p className="text-xs text-slate-500">Saving increments the demo revision and resets review to Pending Review.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditDemoOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="label-text">Brand Name</label>
                <input
                  className="input-field"
                  value={demoDraft.brandName || ''}
                  onChange={(e) => setDemoDraft((p) => ({ ...p, brandName: e.target.value }))}
                />
              </div>
              <div>
                <label className="label-text">Hero Tagline</label>
                <input
                  className="input-field"
                  value={demoDraft.tagline || ''}
                  onChange={(e) => setDemoDraft((p) => ({ ...p, tagline: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Primary CTA Label</label>
                  <input
                    className="input-field"
                    value={demoDraft.heroCta || ''}
                    onChange={(e) => setDemoDraft((p) => ({ ...p, heroCta: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label-text">Location</label>
                  <input
                    className="input-field"
                    value={demoDraft.location || ''}
                    onChange={(e) => setDemoDraft((p) => ({ ...p, location: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Accent Theme Color</label>
                <div className="flex flex-wrap gap-2">
                  {DEMO_ACCENT_PRESETS.map((c) => (
                    <button
                      type="button"
                      key={c.hex}
                      title={c.name}
                      onClick={() => setDemoDraft((p) => ({ ...p, accentColor: c.hex }))}
                      className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                        demoDraft.accentColor === c.hex ? 'border-slate-900 ring-2 ring-blue-500/40 dark:border-white' : 'border-white dark:border-slate-700'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Contact Email</label>
                  <input
                    className="input-field"
                    value={demoDraft.contactEmail || ''}
                    onChange={(e) => setDemoDraft((p) => ({ ...p, contactEmail: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label-text">Contact Phone</label>
                  <input
                    className="input-field"
                    value={demoDraft.contactPhone || ''}
                    onChange={(e) => setDemoDraft((p) => ({ ...p, contactPhone: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setEditDemoOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save &amp; Update Demo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Client Feedback Modal */}
      {feedbackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleRecordFeedback} className="card w-full max-w-md p-6 shadow-2xl animate-slide-up">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Record Client Feedback
                </h3>
                <p className="text-xs text-slate-500">
                  Log feedback received from the client via email, call, or WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="label-text">Client Decision</label>
                <select
                  className="input-field"
                  value={fbSentiment}
                  onChange={(e) => setFbSentiment(e.target.value)}
                >
                  <option value="Change Requested">Changes Requested</option>
                  <option value="Approved">Approved</option>
                </select>
              </div>
              <div>
                <label className="label-text">Feedback Notes *</label>
                <textarea
                  rows={4}
                  required
                  value={fbText}
                  onChange={(e) => setFbText(e.target.value)}
                  placeholder="Summarize what the client requested or approved..."
                  className="input-field"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setFeedbackOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className={fbSentiment === 'Approved' ? 'btn-success' : 'btn-primary'}>
                Save Feedback
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
