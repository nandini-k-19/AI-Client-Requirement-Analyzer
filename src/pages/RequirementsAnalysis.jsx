import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Lightbulb,
  MessageSquareText,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { simulateRequirementsAnalysis } from '../utils/analysisSimulator';
import ProgressStepper from '../components/ProgressStepper';
import RequirementCard from '../components/RequirementCard';
import QuestionCard from '../components/QuestionCard';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

export default function RequirementsAnalysis() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    projects,
    activeProject,
    getProjectById,
    setActiveProjectId,
    updateProject,
    pushToast,
  } = useApp();

  const project = (id ? getProjectById(id) : activeProject) || projects[0] || null;

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [gateModalOpen, setGateModalOpen] = useState(false);
  const [questionFilter, setQuestionFilter] = useState('All');
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);

  useEffect(() => {
    if (project && project.id) {
      setActiveProjectId(project.id);
    }
  }, [project?.id, setActiveProjectId]);

  const runAnalysis = useCallback(
    async (targetProj) => {
      if (!targetProj) return;
      setAnalyzing(true);
      setAnalysisStep(1);
      const t1 = setTimeout(() => setAnalysisStep(2), 450);
      const t2 = setTimeout(() => setAnalysisStep(3), 950);

      try {
        const result = await simulateRequirementsAnalysis(targetProj);
        updateProject(
          targetProj.id,
          {
            analysis: result,
            status: 'Awaiting Client Clarification',
            stage: 'requirements',
          },
          {
            action: 'AI Analysis Completed',
            detail: `Flagged ${result.missing.length} missing, ${result.unclear.length} unclear, and ${result.conflicting.length} conflicting requirements.`,
          }
        );
        pushToast('Simulated AI analysis complete! Review gaps & questions.', 'success');
      } finally {
        clearTimeout(t1);
        clearTimeout(t2);
        setAnalyzing(false);
        setAnalysisStep(0);
      }
    },
    [updateProject, pushToast]
  );

  // Auto-run analysis when navigating from New Project or opening unanalyzed project
  useEffect(() => {
    if (!project) return;
    if (location.state?.autoAnalyze || (!project.analysis && !analyzing)) {
      if (location.state?.autoAnalyze) {
        // Clear route state so refresh doesn't re-trigger
        navigate(location.pathname, { replace: true, state: {} });
      }
      runAnalysis(project);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  const analysis = project?.analysis;

  const summaryStats = useMemo(() => {
    if (!analysis) {
      return {
        confirmedCount: 0,
        missingCount: 0,
        unclearCount: 0,
        conflictingCount: 0,
        criticalOpenQuestions: [],
        criticalOpenReqs: [],
        questionsConfirmed: 0,
        questionsTotal: 0,
      };
    }

    const questions = analysis.clarificationQuestions || [];
    const criticalOpenQuestions = questions.filter(
      (q) => q.priority === 'Critical' && q.status !== 'Confirmed'
    );
    const allOpenFlagged = [
      ...(analysis.missing || []),
      ...(analysis.unclear || []),
      ...(analysis.conflicting || []),
    ];
    const criticalOpenReqs = allOpenFlagged.filter(
      (r) => r.priority === 'Critical' && r.status !== 'confirmed'
    );

    return {
      confirmedCount: (analysis.confirmed || []).length,
      missingCount: (analysis.missing || []).length,
      unclearCount: (analysis.unclear || []).length,
      conflictingCount: (analysis.conflicting || []).length,
      criticalOpenQuestions,
      criticalOpenReqs,
      questionsConfirmed: questions.filter((q) => q.status === 'Confirmed').length,
      questionsTotal: questions.length,
    };
  }, [analysis]);

  const hasCriticalBlockers =
    summaryStats.criticalOpenQuestions.length > 0 || summaryStats.criticalOpenReqs.length > 0;

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">No project selected</h2>
        <p className="mt-1 text-sm text-slate-500">Create a project first to run Screen 1 requirements analysis.</p>
        <Link to="/projects/new" className="btn-primary mt-4">
          Create New Project
        </Link>
      </div>
    );
  }

  const handleToggleReqConfirm = (categoryKey, itemId) => {
    if (!analysis) return;
    const nextList = analysis[categoryKey].map((item) =>
      item.id === itemId
        ? { ...item, status: item.status === 'confirmed' ? 'open' : 'confirmed' }
        : item
    );
    updateProject(project.id, {
      analysis: { ...analysis, [categoryKey]: nextList },
    });
  };

  const handleToggleAssumption = (asmpId) => {
    if (!analysis) return;
    const next = (analysis.assumptions || []).map((a) =>
      a.id === asmpId ? { ...a, verified: !a.verified } : a
    );
    updateProject(project.id, {
      analysis: { ...analysis, assumptions: next },
    });
  };

  const handleUpdateQuestion = (qId, patch) => {
    if (!analysis) return;
    const nextQuestions = analysis.clarificationQuestions.map((q) =>
      q.id === qId ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q
    );

    const allConfirmed = nextQuestions.every((q) => q.status === 'Confirmed');
    const anySent = nextQuestions.some((q) => q.status === 'Sent to Client' || q.status === 'Answered');
    const nextStatus = allConfirmed
      ? 'Requirements Confirmed'
      : anySent
      ? 'Awaiting Client Clarification'
      : project.status;

    updateProject(
      project.id,
      {
        analysis: { ...analysis, clarificationQuestions: nextQuestions },
        status:
          project.status === 'Client Approved' || project.status === 'Ready for Development'
            ? project.status
            : nextStatus,
      },
      patch.status === 'Confirmed'
        ? { action: 'Requirement Confirmed', detail: `Clarification question confirmed by developer.` }
        : patch.clientResponse
        ? { action: 'Client Response Recorded', detail: 'Developer logged client answer received outside DevBrief.' }
        : null
    );

    if (patch.status === 'Confirmed') {
      pushToast('Clarification marked as confirmed.', 'success');
    } else if (patch.status === 'Sent to Client') {
      pushToast('Marked as sent externally — awaiting client reply.', 'info');
    } else if (patch.status === 'Unresolved') {
      pushToast('Marked as unresolved critical/open item.', 'warning');
    } else if (patch.clientResponse) {
      pushToast('Client response saved.', 'success');
    }
  };

  const handleCopyQuestions = async () => {
    if (!analysis?.clarificationQuestions?.length) return;
    const formatted = [
      `Hi, before we finalize the technical plan for "${project.name}", could you clarify these quick points?`,
      '',
      ...analysis.clarificationQuestions.map(
        (q) => `${q.number}. [${q.priority}] ${q.question}`
      ),
      '',
      'Thank you! Once confirmed, we will share the finalized feature list and demo preview.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedQuestions(true);
      pushToast('Clarification questions copied! Share externally with your client.', 'success');
      setTimeout(() => setCopiedQuestions(false), 2500);
    } catch {
      pushToast('Clipboard permission blocked — please copy questions manually.', 'warning');
    }
  };

  const handleConfirmAllQuestions = () => {
    if (!analysis) return;
    const nextQuestions = analysis.clarificationQuestions.map((q) => ({
      ...q,
      status: 'Confirmed',
      updatedAt: new Date().toISOString(),
    }));
    const markConfirmed = (arr = []) => arr.map((i) => ({ ...i, status: 'confirmed' }));
    updateProject(
      project.id,
      {
        analysis: {
          ...analysis,
          clarificationQuestions: nextQuestions,
          missing: markConfirmed(analysis.missing),
          unclear: markConfirmed(analysis.unclear),
          conflicting: markConfirmed(analysis.conflicting),
          clarityScore: Math.max(analysis.clarityScore || 60, 92),
        },
        status: 'Requirements Confirmed',
      },
      {
        action: 'All Requirements Confirmed',
        detail: 'Developer confirmed all clarification questions and flagged gaps.',
      }
    );
    pushToast('All requirements & questions confirmed!', 'success');
  };

  const handleContinue = () => {
    if (hasCriticalBlockers) {
      setGateModalOpen(true);
      return;
    }
    updateProject(project.id, {
      status:
        project.status === 'Client Approved' ||
        project.status === 'Ready for Development' ||
        project.status === 'Demo Ready'
          ? project.status
          : 'Requirements Confirmed',
      stage: project.stage === 'approved' ? 'approved' : 'features',
    });
    navigate(`/projects/${project.id}/features`);
  };

  const filteredQuestions = (analysis?.clarificationQuestions || []).filter((q) =>
    questionFilter === 'All' ? true : q.status === questionFilter
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <ProgressStepper projectId={project.id} activeStep={1} project={project} />

      {/* Header bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {project.name}
            </h1>
            <StatusBadge status={project.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {project.category} · Client Ref: {project.clientReference}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => runAnalysis(project)}
            disabled={analyzing}
            className="btn-secondary text-xs"
          >
            <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
            Re-run Analysis
          </button>
          <button onClick={handleContinue} className="btn-primary text-xs sm:text-sm">
            Continue to Feature Recommendations
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Original Client Message Card (Separate Input Block) */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <MessageSquareText className="h-4 w-4 text-[#2563EB]" />
            Original Client Message
          </div>
          {project.uploadedFile && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <FileText className="h-3 w-3" /> {project.uploadedFile.name}
            </span>
          )}
        </div>
        <blockquote className="mt-3 rounded-lg border border-slate-100 bg-slate-50/80 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200">
          {project.originalMessage}
        </blockquote>
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
          Simulated local AI analysis · Ready for backend LLM integration
        </p>
      </div>

      {/* Simulated AI Loading State */}
      {analyzing ? (
        <div className="card overflow-hidden p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#0F172A] dark:text-white">
            Analyzing client requirements...
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Extracting confirmed scope, gaps, and clarification questions
          </p>

          <div className="mx-auto mt-6 max-w-md space-y-2 text-left text-xs">
            {[
              { step: 1, label: 'Extracting explicit & confirmed requirements' },
              { step: 2, label: 'Identifying missing scope, ambiguities & conflicts' },
              { step: 3, label: 'Generating prioritized clarification questions' },
            ].map((s) => (
              <div
                key={s.step}
                className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                  analysisStep >= s.step
                    ? 'border-blue-200 bg-blue-50/60 text-slate-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-slate-100'
                    : 'border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                {analysisStep > s.step ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <span className={`h-2 w-2 rounded-full ${analysisStep === s.step ? 'bg-[#2563EB]' : 'bg-slate-300'}`} />
                )}
                <span className="font-medium">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="ai-shimmer mx-auto mt-6 h-1.5 max-w-md rounded-full" />
        </div>
      ) : analysis ? (
        <>
          {/* AI Analysis Section Header + Confirmation Summary */}
          <div className="space-y-4">
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400">
                    <span className="text-sm font-bold">{analysis.clarityScore}%</span>
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      AI Requirements Analysis Summary
                    </h2>
                    <p className="mt-0.5 max-w-2xl text-xs text-slate-500 dark:text-slate-400">
                      {analysis.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {summaryStats.questionsConfirmed}/{summaryStats.questionsTotal} questions confirmed
                  </span>
                  {hasCriticalBlockers ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {summaryStats.criticalOpenQuestions.length + summaryStats.criticalOpenReqs.length} critical open
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Critical items cleared
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Expandable Requirement Categories (A, B, C, D) */}
            <div className="space-y-3">
              <RequirementCard
                type="confirmed"
                items={analysis.confirmed}
                defaultExpanded={true}
              />
              <RequirementCard
                type="missing"
                items={analysis.missing}
                onToggleConfirm={handleToggleReqConfirm}
                defaultExpanded={true}
              />
              <RequirementCard
                type="unclear"
                items={analysis.unclear}
                onToggleConfirm={handleToggleReqConfirm}
                defaultExpanded={true}
              />
              <RequirementCard
                type="conflicting"
                items={analysis.conflicting}
                onToggleConfirm={handleToggleReqConfirm}
                defaultExpanded={true}
              />

              {/* Expandable E. Assumptions Section */}
              <div className="card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setAssumptionsOpen((v) => !v)}
                  aria-expanded={assumptionsOpen}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2.5">
                    {assumptionsOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <Lightbulb className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span className="text-xs font-bold text-slate-400">E.</span>
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      Assumptions Requiring Verification
                    </h3>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {(analysis.assumptions || []).length}
                  </span>
                </button>

                {assumptionsOpen && (
                  <div className="border-t border-slate-100 p-5 dark:border-slate-800">
                    <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                      Click an assumption to toggle verification after confirming with your client externally.
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(analysis.assumptions || []).map((asmp) => (
                        <button
                          key={asmp.id}
                          onClick={() => handleToggleAssumption(asmp.id)}
                          className={`flex items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition-colors ${
                            asmp.verified
                              ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-200'
                              : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              asmp.verified ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                          <span>{asmp.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Separate Clarification Questions Section */}
          <div className="space-y-4 border-t border-slate-200/80 pt-6 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Clarification Questions
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Copy and send these questions externally, then record your client&apos;s replies below.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={handleCopyQuestions} className="btn-secondary text-xs">
                  {copiedQuestions ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedQuestions ? 'Copied' : 'Copy Questions'}
                </button>
                <button
                  onClick={handleConfirmAllQuestions}
                  className="btn-success text-xs"
                  title="Only use once you have verified every answer with the client"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark All Confirmed
                </button>
              </div>
            </div>

            {/* Filter pills */}
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Draft', 'Sent to Client', 'Answered', 'Confirmed', 'Unresolved'].map((status) => (
                <button
                  key={status}
                  onClick={() => setQuestionFilter(status)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    questionFilter === status
                      ? 'bg-[#0F172A] text-white dark:bg-[#2563EB]'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredQuestions.map((q) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  onUpdate={handleUpdateQuestion}
                />
              ))}
            </div>
          </div>

          {/* Bottom Continue Action Bar */}
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Next Step: Feature Recommendations
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {hasCriticalBlockers
                  ? `${summaryStats.criticalOpenQuestions.length} critical question(s) and ${summaryStats.criticalOpenReqs.length} critical requirement(s) remain unconfirmed.`
                  : 'All critical requirements have been addressed. Ready to proceed.'}
              </p>
            </div>
            <button onClick={handleContinue} className="btn-primary">
              Continue to Feature Recommendations
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      ) : null}

      {/* Critical Blocker Gate Modal */}
      <ConfirmModal
        open={gateModalOpen}
        variant="warning"
        title="Unresolved Critical Requirements"
        message={
          <div className="space-y-2.5">
            <p>
              DevBrief protects against building on assumptions. You still have{' '}
              <strong>{summaryStats.criticalOpenQuestions.length} critical question(s)</strong> and{' '}
              <strong>{summaryStats.criticalOpenReqs.length} critical flagged requirement(s)</strong> that are not confirmed yet:
            </p>
            <ul className="max-h-36 list-disc space-y-1 overflow-y-auto rounded-lg bg-amber-50 p-3 pl-7 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              {summaryStats.criticalOpenQuestions.map((q) => (
                <li key={q.id}>
                  Q{q.number}: {q.question}
                </li>
              ))}
              {summaryStats.criticalOpenReqs.map((r) => (
                <li key={r.id}>{r.text}</li>
              ))}
            </ul>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Best practice: record the client&apos;s answers and click &ldquo;Mark Confirmed&rdquo; first. These items will NOT be silently treated as confirmed if you jump ahead.
            </p>
          </div>
        }
        cancelLabel="Stay & Resolve"
        confirmLabel="Proceed as Draft (Keep Flagged)"
        onCancel={() => setGateModalOpen(false)}
        onConfirm={() => {
          setGateModalOpen(false);
          pushToast('Navigated to Screen 2 with critical items still flagged as unresolved.', 'warning');
          navigate(`/projects/${project.id}/features`);
        }}
      />
    </div>
  );
}
