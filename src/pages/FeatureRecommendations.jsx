import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Send,
  Sparkles,
  User,
  FileText,
  ArrowRight,
  Columns2,
  MessageSquare,
  CheckCircle2,
  Mic,
  MicOff,
  HelpCircle,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  createChatMessage,
  buildInitialFeatureWelcome,
  generateFeatureChatReply,
  partitionClarificationQuestions,
  findPendingDependencyNote,
} from '../utils/chatSimulator';
import { generateFeatureRecommendations } from '../utils/analysisSimulator';
import {
  generateDocumentation,
  refreshDocumentationWithFeatures,
} from '../utils/documentationGenerator';
import ChatMessageContent from '../components/ChatMessageContent';
import DocumentationEditor from '../components/DocumentationEditor';

const QUICK_PROMPTS = [
  'What depends on unanswered questions?',
  'Suggest additional security features',
  'Show current features',
];

export default function FeatureRecommendations() {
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

  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [viewMode, setViewMode] = useState(
    project?.documentation ? 'split' : 'chat'
  ); // chat | split | docs
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!project?.id) return;
    setActiveProjectId(project.id);
    setViewMode(project.documentation ? 'split' : 'chat');

    const patch = {};
    if (!project.features || project.features.length === 0) {
      patch.features = generateFeatureRecommendations(project.category);
    }
    if (!project.featureChat || project.featureChat.length === 0) {
      const seededProject = {
        ...project,
        features: patch.features || project.features,
      };
      patch.featureChat = [buildInitialFeatureWelcome(seededProject)];
    }
    if (Object.keys(patch).length > 0) {
      updateProject(project.id, patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  // If navigated from Screen 3 "Changes required → Edit Features", show feedback context inside chat
  useEffect(() => {
    const note = location.state?.feedbackNote;
    if (project?.id && location.state?.fromDemoReview) {
      navigate(location.pathname, { replace: true, state: {} });
      if (note) {
        const msg = createChatMessage(
          'assistant',
          `You returned from **Screen 3** with the following demo feedback:\n\n> ${note}\n\nTell me which features to add, remove, or modify. When done, click **Generate Project Documentation** (or **Update & Preview Demo**) to refresh the document and demo.`
        );
        updateProject(project.id, (curr) => ({
          featureChat: [...(curr.featureChat || []), msg],
        }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.fromDemoReview, project?.id]);

  const messages = project?.featureChat || [];
  const acceptedFeatures = useMemo(
    () => (project?.features || []).filter((f) => f.status === 'accepted'),
    [project?.features]
  );

  const qStats = useMemo(() => partitionClarificationQuestions(project), [project]);
  const pendingQuestions = useMemo(
    () => [...qStats.unanswered, ...qStats.awaitingClient],
    [qStats.unanswered, qStats.awaitingClient]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typing]);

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

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend || '').trim();
    if (!trimmed || typing) return;

    const userMsg = createChatMessage('user', trimmed);
    updateProject(project.id, (curr) => ({
      featureChat: [...(curr.featureChat || []), userMsg],
    }));

    setInput('');
    setTyping(true);

    try {
      const result = await generateFeatureChatReply(project, trimmed);
      updateProject(
        project.id,
        (curr) => {
          const nextFeatures = result.updatedFeatures || curr.features;
          const changed = Boolean(result.updatedFeatures);
          const hasDocsOrDemo = Boolean(curr.documentation || curr.demoConfig?.revision > 1);
          const prevSync = curr.syncState || {};
          const nextConflicts = result.conflicts?.length
            ? Array.from(new Set([...(prevSync.reqConflicts || []), ...result.conflicts]))
            : prevSync.reqConflicts || [];

          return {
            featureChat: [...(curr.featureChat || []), result.message],
            features: nextFeatures,
            pendingDemoRefresh: changed ? hasDocsOrDemo : curr.pendingDemoRefresh,
            syncState: changed
              ? {
                  ...prevSync,
                  demoOutdated: hasDocsOrDemo,
                  outdatedReason: `Feature modified on Screen 2: ${result.historyEntry?.action || 'Scope updated'}`,
                  affectedDocSections: Array.from(
                    new Set([
                      ...(prevSync.affectedDocSections || []),
                      'scopeOfProject',
                      'functionalRequirements',
                      'recommendedFeatures',
                    ])
                  ),
                  reqConflicts: nextConflicts,
                }
              : prevSync,
            // Reset demo approval whenever relevant feature changes occur
            demoReviewStatus:
              changed && curr.demoReviewStatus === 'Demo Approved'
                ? 'Pending Review'
                : curr.demoReviewStatus,
            demoApprovedAt:
              changed && curr.demoReviewStatus === 'Demo Approved'
                ? null
                : curr.demoApprovedAt,
          };
        },
        result.historyEntry
      );
    } finally {
      setTyping(false);
    }
  };

  const toggleVoice = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      pushToast('Voice input is not supported in this browser.', 'warning');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    try {
      const rec = new SpeechRecognition();
      rec.lang = 'en-IN';
      rec.interimResults = true;
      const base = input ? `${input.trim()} ` : '';
      rec.onstart = () => setListening(true);
      rec.onresult = (e) => {
        let t = '';
        for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
        setInput(`${base}${t}`.trimStart());
      };
      rec.onerror = () => {
        setListening(false);
        pushToast('Voice recognition failed. Please type manually.', 'warning');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleGenerateDocs = () => {
    const hasDocs = Boolean(project.documentation);
    const updatedDoc = hasDocs
      ? refreshDocumentationWithFeatures(project, project.documentation)
      : generateDocumentation(project);

    const shouldBump = Boolean(project.pendingDemoRefresh || hasDocs);
    const nextRev = shouldBump
      ? (project.demoConfig?.revision || 1) + 1
      : project.demoConfig?.revision || 1;

    updateProject(
      project.id,
      {
        documentation: updatedDoc,
        pendingDemoRefresh: false,
        stage: project.stage === 'approved' ? 'approved' : 'documentation',
        status:
          project.status === 'Client Approved' || project.status === 'Ready for Development'
            ? project.status
            : 'Documentation Ready',
        demoConfig: { ...(project.demoConfig || {}), revision: nextRev },
        demoReviewStatus: shouldBump ? 'Pending Review' : project.demoReviewStatus || 'Pending Review',
        demoApprovedAt: shouldBump ? null : project.demoApprovedAt || null,
      },
      {
        type: 'docs_updated',
        action: hasDocs ? 'Documentation Updated' : 'Documentation Generated',
        detail: `Generated 11-section documentation from ${acceptedFeatures.length} accepted feature(s).`,
      }
    );

    if (viewMode === 'chat') setViewMode('split');
    pushToast(
      hasDocs
        ? 'Documentation refreshed with latest features!'
        : 'Project documentation generated!',
      'success'
    );
  };

  const handleSaveDocs = (nextDoc) => {
    updateProject(
      project.id,
      { documentation: nextDoc },
      {
        type: 'docs_updated',
        action: 'Documentation Edited',
        detail: 'Developer edited and saved project documentation on Screen 2.',
      }
    );
  };

  // Non-blocking Screen 2 -> Screen 3 navigation.
  // Saves conversation, features, unanswered Screen 1 questions, and auto-drafts documentation if missing.
  const handleContinueToDemoPreview = () => {
    const hasDocs = Boolean(project.documentation);
    const nextDoc = hasDocs
      ? project.documentation
      : generateDocumentation(project, { isAutoDraft: true });

    const ensuredFeatures =
      project.features && project.features.length > 0
        ? project.features
        : generateFeatureRecommendations(project.category);

    updateProject(
      project.id,
      (curr) => ({
        features: ensuredFeatures,
        featureChat: curr.featureChat || messages,
        documentation: nextDoc,
        pendingDemoRefresh: false,
        stage: curr.stage === 'approved' ? 'approved' : 'documentation',
        status:
          curr.status === 'Client Approved' || curr.status === 'Ready for Development'
            ? curr.status
            : 'Demo Ready',
      }),
      !hasDocs
        ? {
            type: 'docs_updated',
            action: 'Initial Draft Documentation Created',
            detail:
              pendingQuestions.length > 0
                ? `Auto-generated preliminary draft before Screen 3 (${pendingQuestions.length} unanswered question(s) flagged).`
                : 'Auto-generated initial documentation draft before opening Screen 3 demo preview.',
          }
        : null
    );

    if (!hasDocs) {
      pushToast(
        pendingQuestions.length > 0
          ? `Draft brief created (${pendingQuestions.length} unresolved question(s) labeled). Opening Demo Preview.`
          : 'Initial documentation draft created. Opening Demo Preview.',
        'info'
      );
    }

    navigate(`/projects/${project.id}/documentation`);
  };

  return (
    <div className="flex h-[calc(100vh-7.5rem)] min-h-[580px] flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-xl">
            AI Feature Recommendations &amp; Documentation
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Discuss recommended features with AI and prepare the complete project documentation. · <span className="font-medium text-slate-700 dark:text-slate-300">{project.name}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {project.documentation && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {[
                { id: 'chat', icon: MessageSquare, label: 'Chat' },
                { id: 'split', icon: Columns2, label: 'Split' },
                { id: 'docs', icon: FileText, label: 'Docs' },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.id}
                    onClick={() => setViewMode(btn.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      viewMode === btn.id
                        ? 'bg-[#0F172A] text-white dark:bg-[#2563EB]'
                        : 'text-slate-500 hover:text-[#0F172A] dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{btn.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button onClick={handleGenerateDocs} className="btn-secondary px-3 py-2 text-xs">
            <FileText className="h-3.5 w-3.5" />
            {project.documentation ? 'Update Documentation' : 'Generate Documentation'}
          </button>

          <button
            type="button"
            onClick={handleContinueToDemoPreview}
            className="btn-primary px-3.5 py-2 text-xs"
          >
            Continue to Demo Preview
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Screen 1 Requirement Change Sync Notice */}
      {(project.syncState?.affectedFeatures || []).length > 0 && (
        <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
          <div className="space-y-0.5">
            <div className="font-semibold">
              Screen 1 Requirements Changed — Features May Be Affected
            </div>
            <p className="text-[11px] opacity-90">
              {project.syncState.affectedFeatures
                .slice(0, 3)
                .map((a) => `${a.featureName} (${a.suggestion})`)
                .join(' · ')}
            </p>
          </div>
          <button
            onClick={() =>
              updateProject(project.id, (curr) => ({
                syncState: { ...(curr.syncState || {}), affectedFeatures: [] },
              }))
            }
            aria-label="Dismiss affected features notice"
            className="rounded p-0.5 text-amber-700 hover:bg-amber-100 dark:text-amber-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Notice when new answers were added on Screen 1 */}
      {project.pendingFeatureReview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2 text-xs text-slate-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-200">
          <span>
            New clarification answers were added on <strong>Screen 1</strong>. Review whether any accepted features or documentation need updates.
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => sendMessage('Show current features')}
              className="font-semibold text-[#2563EB] hover:underline dark:text-blue-400"
            >
              Review with AI
            </button>
            <button
              onClick={() => updateProject(project.id, { pendingFeatureReview: false })}
              aria-label="Dismiss review notice"
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact Accepted Features Summary Strip (No YES/NO/SKIP buttons) */}
      <div className="card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-white">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Accepted Features ({acceptedFeatures.length}):
          </span>
          {acceptedFeatures.length === 0 ? (
            <span className="text-xs text-slate-400">
              Ask AI below to add features (e.g., &ldquo;Add online ordering&rdquo;).
            </span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {acceptedFeatures.map((f) => {
                const depNote = findPendingDependencyNote(f, pendingQuestions);
                return (
                  <span
                    key={f.id}
                    title={depNote || f.description}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                      depNote
                        ? 'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {depNote && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                    {f.name}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {pendingQuestions.length > 0 && (
          <Link
            to={`/projects/${project.id}/requirements`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
            title="Return to Screen 1 to answer pending clarification questions"
          >
            <HelpCircle className="h-3 w-3" />
            {pendingQuestions.length} unanswered · Revisit Screen 1
          </Link>
        )}
      </div>

      {/* Main Workspace: Chat / Split / Documentation */}
      <div
        className={`grid min-h-0 flex-1 gap-4 ${
          viewMode === 'split' && project.documentation
            ? 'grid-cols-1 lg:grid-cols-2'
            : 'grid-cols-1'
        }`}
      >
        {(viewMode === 'chat' || viewMode === 'split' || !project.documentation) && (
          <div className="card flex min-h-0 flex-col overflow-hidden">
            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-[#0F172A] text-white dark:bg-[#2563EB]'
                          : 'border border-slate-200/90 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100'
                      }`}
                    >
                      <ChatMessageContent content={msg.content} isUser={isUser} />
                    </div>
                    {isUser && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                        <User className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}

              {typing && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Suggestions + Input */}
            <div className="border-t border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    disabled={typing}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2 focus-within:border-[#2563EB] focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800/60">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(input);
                    }
                  }}
                  placeholder='e.g. "Add online ordering", "Remove customer login", "Modify table booking..."'
                  className="max-h-28 min-h-[34px] flex-1 resize-y bg-transparent py-1 text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={toggleVoice}
                  aria-label="Toggle voice input"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    listening
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-700'
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage(input)}
                  disabled={typing || !input.trim()}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {(viewMode === 'docs' || viewMode === 'split') && project.documentation && (
          <div className="min-h-0">
            <DocumentationEditor
              project={project}
              onSave={handleSaveDocs}
              onRegenerate={handleGenerateDocs}
            />
          </div>
        )}
      </div>

      {/* Bottom Non-Blocking Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900">
        <Link
          to={`/projects/${project.id}/requirements`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2563EB] dark:text-slate-300 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Screen 1 (Requirements)
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          {pendingQuestions.length > 0 && (
            <span className="hidden text-[11px] text-amber-700 dark:text-amber-300 sm:inline">
              {pendingQuestions.length} clarification question{pendingQuestions.length === 1 ? '' : 's'} still pending — you can still preview the demo.
            </span>
          )}
          <button
            type="button"
            onClick={handleContinueToDemoPreview}
            className="btn-primary px-4 py-2 text-xs sm:text-sm"
          >
            Continue to Demo Preview
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
