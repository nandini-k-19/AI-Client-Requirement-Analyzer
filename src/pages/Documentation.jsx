import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Video,
  Square,
  Download,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Code2,
  ExternalLink,
  RotateCcw,
  HelpCircle,
  ArrowLeft,
  RefreshCw,
  History,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateWebsiteProject } from '../utils/websiteGenerator';
import { generateDocumentation } from '../utils/documentationGenerator';
import { partitionClarificationQuestions } from '../utils/chatSimulator';
import DemoPreview from '../components/DemoPreview';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

export default function Documentation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    projects,
    activeProject,
    getProjectById,
    setActiveProjectId,
    updateProject,
    syncAndRefreshProject,
    pushToast,
  } = useApp();

  const project = (id ? getProjectById(id) : activeProject) || projects[0] || null;

  // Final demo confirmation state
  const [confirmProceedOpen, setConfirmProceedOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  // Real browser screen recording state (Project Demo Walkthrough)
  const [recording, setRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [recordingError, setRecordingError] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
      setFeedbackText(project.demoFeedbackDraft || '');
      // Ensure Screen 3 always loads with at least a clearly labeled draft documentation
      if (!project.documentation) {
        updateProject(project.id, {
          documentation: generateDocumentation(project, { isAutoDraft: true }),
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, project?.demoFeedbackDraft, setActiveProjectId]);

  const qStats = partitionClarificationQuestions(project);
  const pendingQuestions = [...qStats.unanswered, ...qStats.awaitingClient];
  const acceptedCount = (project?.features || []).filter((f) => f.status === 'accepted').length;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
          No project selected
        </h2>
        <Link to="/projects/new" className="btn-primary mt-4 text-xs">
          New Project
        </Link>
      </div>
    );
  }

  const startWalkthroughRecording = async () => {
    setRecordingError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      const msg =
        'Screen recording is not supported in this browser. Please use a recent Chrome, Edge, or Firefox desktop browser.';
      setRecordingError(msg);
      pushToast(msg, 'warning');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);

        if (chunksRef.current.length === 0) {
          setRecordingError('No video frames were captured. Please try recording again.');
          return;
        }

        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });

        updateProject(
          project.id,
          {
            demoVideo: {
              status: 'Recorded in current session',
              durationSec: recordingSec,
              recordedAt: new Date().toISOString(),
              sizeBytes: blob.size,
            },
          },
          {
            type: 'demo_review',
            action: 'Demo Walkthrough Recorded',
            detail: `Recorded browser walkthrough video (${Math.round(blob.size / 1024)} KB, WebM).`,
          }
        );
        pushToast('Demo walkthrough video recorded! Preview or download below.', 'success');
      };

      // Handle user stopping via browser native "Stop sharing" button
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        if (recorder.state !== 'inactive') recorder.stop();
      });

      setRecordingSec(0);
      recorder.start();
      setRecording(true);
      timerRef.current = setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);
    } catch (err) {
      const denied = err?.name === 'NotAllowedError' || err?.name === 'AbortError';
      const msg = denied
        ? 'Screen recording permission was cancelled or denied. No video was recorded.'
        : 'Could not start browser screen recording on this device.';
      setRecordingError(msg);
      pushToast(msg, 'warning');
    }
  };

  const stopWalkthroughRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleRequestChanges = () => {
    const trimmed = feedbackText.trim();
    updateProject(
      project.id,
      {
        demoReviewStatus: 'Changes Required',
        demoApprovedAt: null,
        demoFeedbackDraft: trimmed,
        developerFeedbackLog: trimmed
          ? [
              {
                id: `devfb_${Date.now()}`,
                date: new Date().toISOString(),
                note: trimmed,
                demoRevision: project.demoConfig?.revision || 1,
              },
              ...(project.developerFeedbackLog || []),
            ]
          : project.developerFeedbackLog || [],
      },
      {
        type: 'developer_feedback',
        action: 'Changes Required — Returned to Screen 2',
        detail: trimmed || 'Developer requested feature modifications before website creation.',
      }
    );

    navigate(`/projects/${project.id}/features`, {
      state: { fromDemoReview: true, feedbackNote: trimmed },
    });
  };

  const handleProceedToCreateWebsite = () => {
    const generated = generateWebsiteProject(project);
    const nowIso = new Date().toISOString();

    updateProject(
      project.id,
      {
        demoReviewStatus: 'Demo Approved',
        demoApprovedAt: nowIso,
        generatedWebsite: generated,
        stage: 'approved',
        status:
          project.status === 'Client Approved' || project.status === 'Ready for Development'
            ? project.status
            : 'Demo Ready',
      },
      {
        type: 'website_generated',
        action: 'Website Starter Project Generated',
        detail: `Generated ${generated.files.length} React/JSX/Tailwind source files from approved docs and features (v${generated.revision}).`,
      }
    );

    setConfirmProceedOpen(false);
    pushToast('Website starter project generated! Opening code & live preview.', 'success');
    navigate(`/projects/${project.id}/website`);
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
              Demo Preview &amp; Website Creation
            </h1>
            <StatusBadge status={project.demoReviewStatus || 'Pending Review'} size="xs" />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Review the generated website demo before proceeding with actual website creation. · <span className="font-medium text-slate-700 dark:text-slate-300">{project.name}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/projects/${project.id}/features`}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Features &amp; Docs
          </Link>
          <Link
            to={`/projects/${project.id}/demo`}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Customize Demo
          </Link>
          {project.generatedWebsite && (
            <Link
              to={`/projects/${project.id}/website`}
              className="btn-primary px-3.5 py-2 text-xs"
            >
              <Code2 className="h-3.5 w-3.5" />
              Open Generated Website
            </Link>
          )}
        </div>
      </div>

      {/* Outdated Demo & Cross-Screen Synchronization Banner */}
      {project.syncState?.demoOutdated && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-300 bg-orange-50/90 px-4 py-3 text-xs text-orange-950 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-200">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" />
              Demo &amp; Documentation Outdated — Updates Pending
            </div>
            <p className="opacity-90">
              {project.syncState.outdatedReason || 'Requirements or features changed after this demo was generated.'}
              {(project.syncState.affectedDocSections || []).length > 0 && (
                <> Affected sections marked for review: <strong>{project.syncState.affectedDocSections.length}</strong>.</>
              )}
              {' '}Previous approval has been reset to <strong>Pending Review</strong>.
            </p>
            {(project.syncState.reqConflicts || []).length > 0 && (
              <p className="text-[11px] font-medium text-red-700 dark:text-red-300">
                Conflict flagged: {project.syncState.reqConflicts[0]}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              syncAndRefreshProject(
                project.id,
                project.syncState.outdatedReason || 'Screen 3 manual refresh'
              )
            }
            className="btn-primary shrink-0 px-3.5 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Update Documentation &amp; Demo
          </button>
        </div>
      )}

      {/* Unresolved Requirements / Draft Demo Notice */}
      {(pendingQuestions.length > 0 || project.documentation?.isDraft || acceptedCount === 0) && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <div className="font-semibold">
                Preliminary Demo Preview — Incomplete Requirements Flagged
              </div>
              <p className="mt-0.5 leading-relaxed opacity-90">
                {pendingQuestions.length > 0 && (
                  <>
                    <strong>{pendingQuestions.length}</strong> clarification question{pendingQuestions.length === 1 ? '' : 's'} from Screen 1 {pendingQuestions.length === 1 ? 'is' : 'are'} still unanswered or awaiting client response.{' '}
                  </>
                )}
                {acceptedCount === 0 && (
                  <>No features have been explicitly accepted yet — showing available category template preview. </>
                )}
                Missing details are never assumed confirmed and may change once clarified.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {pendingQuestions.length > 0 && (
              <Link
                to={`/projects/${project.id}/requirements`}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
              >
                <ArrowLeft className="h-3 w-3" />
                Answer on Screen 1
              </Link>
            )}
            <Link
              to={`/projects/${project.id}/features`}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
            >
              Back to Screen 2
            </Link>
          </div>
        </div>
      )}

      {/* Interactive Demo Preview (Desktop / Tablet / Mobile) */}
      <div className="min-h-[580px]">
        <DemoPreview project={project} />
      </div>

      {/* Project Demo Walkthrough (Real Browser Screen Recording) */}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Project Demo Walkthrough
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Record a live walkthrough video of this demo preview using your browser&apos;s screen-capture API (`getDisplayMedia`). Nothing is uploaded automatically or fabricated.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {recording ? (
              <button onClick={stopWalkthroughRecording} className="btn-danger px-4 py-2 text-xs">
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Recording ({formatTimer(recordingSec)})
              </button>
            ) : (
              <button onClick={startWalkthroughRecording} className="btn-secondary px-4 py-2 text-xs">
                <Video className="h-4 w-4 text-[#2563EB]" />
                {recordedUrl ? 'Record Again' : 'Record Demo Walkthrough'}
              </button>
            )}
          </div>
        </div>

        {recordingError && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
            {recordingError}
          </div>
        )}

        {recordedUrl ? (
          <div className="mt-4 space-y-3">
            <video
              controls
              src={recordedUrl}
              className="w-full max-w-3xl rounded-xl border border-slate-200 bg-black dark:border-slate-800"
            />
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={recordedUrl}
                download={`${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-walkthrough.webm`}
                className="btn-primary px-3.5 py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download Walkthrough (.webm)
              </a>
              <span className="text-xs text-slate-400">
                Recorded locally in this browser session (blob videos cannot persist across page reload; download to keep).
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
            No walkthrough video recorded yet in this session.
            {project.demoVideo?.recordedAt && (
              <div className="mt-1 text-[11px] text-slate-400">
                Last session recording metadata: {new Date(project.demoVideo.recordedAt).toLocaleString()}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Final Demo Confirmation */}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Have you reviewed the demo? Does it meet your expectations?
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Approve the demo to proceed to generating the React/JSX/Tailwind website starter project, or return to Screen 2 to modify features.
            </p>
          </div>
          {project.demoApprovedAt && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Demo Approved · {new Date(project.demoApprovedAt).toLocaleString()}
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              setChangesOpen(false);
              setConfirmProceedOpen(true);
            }}
            className="btn-success px-5 py-2.5 text-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            Demo looks good
          </button>

          <button
            onClick={() => setChangesOpen((v) => !v)}
            className="btn-secondary px-5 py-2.5 text-sm"
          >
            <AlertCircle className="h-4 w-4 text-orange-500" />
            Changes required
          </button>
        </div>

        {changesOpen && (
          <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50/50 p-5 animate-fade-in dark:border-orange-900/60 dark:bg-orange-950/20">
            <label htmlFor="demo-feedback" className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Describe the changes required
            </label>
            <textarea
              id="demo-feedback"
              rows={3}
              value={feedbackText}
              onChange={(e) => {
                setFeedbackText(e.target.value);
                updateProject(project.id, { demoFeedbackDraft: e.target.value });
              }}
              placeholder="e.g., Add WhatsApp order confirmation, update booking time options, remove customer login..."
              className="input-field mt-2.5 bg-white dark:bg-slate-900"
            />
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Existing documentation and project history will be preserved.
              </span>
              <button onClick={handleRequestChanges} className="btn-primary text-xs">
                <RotateCcw className="h-3.5 w-3.5" />
                Edit Features (Go to Screen 2)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Preserved Versions & Change History */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-white">
            <History className="h-4 w-4 text-slate-400" />
            Versions &amp; Change History
          </h2>
          <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Doc versions: <strong>{(project.documentationVersions || []).length}</strong></span>
            <span>·</span>
            <span>Demo versions: <strong>{(project.demoVersions || []).length}</strong></span>
            <span>·</span>
            <span>Updated reqs: <strong>{(project.updatedRequirements || []).length}</strong></span>
          </div>
        </div>
        <ol className="mt-3 max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {[...(project.history || [])].reverse().slice(0, 12).map((item) => (
            <li key={item.id} className="flex flex-col justify-between gap-1 py-2 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0">
                <span className="font-semibold text-[#0F172A] dark:text-white">{item.action}</span>
                <span className="mx-1.5 text-slate-300 dark:text-slate-700">—</span>
                <span className="text-slate-500 dark:text-slate-400">{item.detail}</span>
              </div>
              <span className="shrink-0 text-[10px] text-slate-400">
                {new Date(item.date).toLocaleString()}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Proceed to Create Website Confirmation Dialog */}
      <ConfirmModal
        open={confirmProceedOpen}
        variant="warning"
        title="Proceed to Create Website"
        message="Are you ready to proceed with creating the actual website using the approved project documentation and demo?"
        cancelLabel="Cancel"
        confirmLabel="Proceed to Create Website"
        onCancel={() => setConfirmProceedOpen(false)}
        onConfirm={handleProceedToCreateWebsite}
      />
    </div>
  );
}
