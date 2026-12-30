import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Send,
  Mic,
  MicOff,
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  Pencil,
  Check,
  ArrowRight,
  Sparkles,
  User,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  SkipForward,
  Ban,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  createChatMessage,
  buildInitialRequirementWelcome,
  formatAnalysisAsChatMessage,
  generateRequirementChatReply,
  partitionClarificationQuestions,
} from '../utils/chatSimulator';
import {
  QUESTION_STATUS_STYLES,
  normalizeQuestionStatus,
} from '../utils/constants';
import ChatMessageContent from '../components/ChatMessageContent';
import ConfirmModal from '../components/ConfirmModal';

const TEXT_EXTENSIONS = ['txt', 'md', 'csv', 'json'];

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingText, setEditingText] = useState('');

  // Optional Clarification Questions Drawer + Non-blocking Continue Dialog
  const [questionsOpen, setQuestionsOpen] = useState(false);
  const [answeringQId, setAnsweringQId] = useState(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const [continuePromptOpen, setContinuePromptOpen] = useState(false);
  const [newAnswerNotice, setNewAnswerNotice] = useState(false);

  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
    }
  }, [project?.id, setActiveProjectId]);

  // Seed initial conversational chat for existing/new projects once
  useEffect(() => {
    if (!project) return;
    const existingChat = project.requirementChat || [];
    if (existingChat.length > 0) return;

    const initialMessages = [buildInitialRequirementWelcome(project)];

    if (project.originalMessage && project.originalMessage.trim().length > 0) {
      initialMessages.push(createChatMessage('user', project.originalMessage));
      if (project.analysis) {
        initialMessages.push(
          createChatMessage(
            'assistant',
            formatAnalysisAsChatMessage(project.analysis, project.name)
          )
        );
      }
    }

    updateProject(project.id, { requirementChat: initialMessages });
    // If redirected from NewProject with autoAnalyze and no analysis yet, trigger analysis message
    if (location.state?.autoAnalyze && project.originalMessage && !project.analysis) {
      navigate(location.pathname, { replace: true, state: {} });
      setTyping(true);
      generateRequirementChatReply(
        project,
        project.originalMessage,
        [],
        initialMessages
      ).then(({ message, updatedAnalysis, historyEntry }) => {
        updateProject(
          project.id,
          (curr) => ({
            requirementChat: [...(curr.requirementChat || initialMessages), message],
            analysis: updatedAnalysis || curr.analysis,
            status:
              curr.status === 'Under Analysis'
                ? 'Awaiting Client Clarification'
                : curr.status,
          }),
          historyEntry
        );
        setTyping(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  const messages = project?.requirementChat || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typing]);

  // Cleanup Web Speech API on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isText = TEXT_EXTENSIONS.includes(ext) || file.type.startsWith('text/');
      const isImage = file.type.startsWith('image/');

      if (isText) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const extracted = String(ev.target?.result || '').trim();
          setAttachments((prev) => [
            ...prev,
            {
              id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              size: formatBytes(file.size),
              type: file.type || ext.toUpperCase(),
              isImage: false,
              extractedText: extracted.slice(0, 6000),
              extractionStatus: 'extracted',
            },
          ]);
        };
        reader.onerror = () => {
          pushToast(`Could not read text contents of ${file.name}.`, 'warning');
        };
        reader.readAsText(file);
      } else {
        setAttachments((prev) => [
          ...prev,
          {
            id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            size: formatBytes(file.size),
            type: file.type || ext.toUpperCase() || 'Document',
            isImage,
            extractedText: '',
            extractionStatus: 'metadata-only',
          },
        ]);
        pushToast(
          `Attached ${file.name} (metadata only — paste key text if it's a PDF, DOCX, or image).`,
          'info'
        );
      }
    });

    e.target.value = '';
  };

  const removeAttachment = (attId) => {
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceNote(
        'Voice recognition is not supported in this browser. Please type or paste your message.'
      );
      pushToast('Web Speech API is not supported in this browser.', 'warning');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;

      const baseInput = input ? `${input.trim()} ` : '';
      setVoiceNote('Listening… speak clearly into your microphone.');

      recognition.onstart = () => setListening(true);

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(`${baseInput}${transcript}`.trimStart());
      };

      recognition.onerror = (event) => {
        setListening(false);
        const msg =
          event.error === 'not-allowed'
            ? 'Microphone permission was denied. Allow mic access or continue typing.'
            : 'Voice recognition could not capture audio clearly. Please try again or type manually.';
        setVoiceNote(msg);
        pushToast(msg, 'warning');
      };

      recognition.onend = () => {
        setListening(false);
        setVoiceNote((curr) =>
          curr.startsWith('Listening')
            ? 'Review or edit the recognized text before sending.'
            : curr
        );
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNote('Unable to start microphone input. Please use text input.');
    }
  };

  const sendMessage = useCallback(
    async (textToSend, attsToSend = [], baseChatOverride = null) => {
      if (!project) return;
      const trimmed = (textToSend || '').trim();
      if (!trimmed && attsToSend.length === 0) return;

      const userMsg = createChatMessage(
        'user',
        trimmed || `Attached ${attsToSend.length} file(s) for reference.`,
        {
          attachments: attsToSend.map(({ extractedText, ...meta }) => ({
            ...meta,
            hasExtractedText: Boolean(extractedText),
          })),
        }
      );

      const nextChat = [...(baseChatOverride || project.requirementChat || []), userMsg];

      updateProject(project.id, {
        requirementChat: nextChat,
      });

      setInput('');
      setAttachments([]);
      setVoiceNote('');
      setTyping(true);

      try {
        const result = await generateRequirementChatReply(
          project,
          trimmed,
          attsToSend,
          nextChat
        );
        updateProject(
          project.id,
          (curr) => {
            const nextSync = result.syncPatch
              ? {
                  ...(curr.syncState || {}),
                  ...result.syncPatch,
                  affectedFeatures: result.syncPatch.affectedFeatures?.length
                    ? result.syncPatch.affectedFeatures
                    : curr.syncState?.affectedFeatures || [],
                  affectedDocSections: Array.from(
                    new Set([
                      ...(curr.syncState?.affectedDocSections || []),
                      ...(result.syncPatch.affectedDocSections || []),
                    ])
                  ),
                }
              : curr.syncState;
            const invalidateApproval = Boolean(result.syncPatch?.demoOutdated);

            return {
              requirementChat: [...(curr.requirementChat || nextChat), result.message],
              analysis: result.updatedAnalysis || curr.analysis,
              updatedRequirements: result.updatedRequirements || curr.updatedRequirements || [],
              originalMessage: result.updatedOriginalMessage || curr.originalMessage,
              syncState: nextSync,
              demoReviewStatus:
                invalidateApproval && curr.demoReviewStatus === 'Demo Approved'
                  ? 'Pending Review'
                  : curr.demoReviewStatus,
              demoApprovedAt:
                invalidateApproval && curr.demoReviewStatus === 'Demo Approved'
                  ? null
                  : curr.demoApprovedAt,
              status:
                result.updatedAnalysis &&
                (curr.status === 'New Project' || curr.status === 'Under Analysis')
                  ? 'Awaiting Client Clarification'
                  : curr.status,
            };
          },
          result.historyEntry
        );
      } finally {
        setTyping(false);
      }
    },
    [project, updateProject]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!typing) sendMessage(input, attachments);
    }
  };

  const startEditMessage = (msg) => {
    setEditingMsgId(msg.id);
    setEditingText(msg.content);
  };

  const saveAndResendEdit = async (msgId) => {
    if (!editingText.trim() || !project) return;
    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const truncated = messages.slice(0, idx);
    setEditingMsgId(null);
    await sendMessage(editingText, [], truncated);
  };

  // --- Optional Clarification Question Status Management ---
  const qStats = partitionClarificationQuestions(project);
  const unansweredCount = qStats.unanswered.length;
  const awaitingCount = qStats.awaitingClient.length;
  const pendingCount = qStats.pendingTotal;

  const updateQuestionStatus = (qId, patch, toastMsg = null) => {
    if (!project?.analysis?.clarificationQuestions) return;
    const target = project.analysis.clarificationQuestions.find((q) => q.id === qId);
    if (!target) return;

    const wasPending =
      normalizeQuestionStatus(target.status) !== 'Answered' &&
      patch.status === 'Answered';
    const hasVisitedScreen2 =
      (project.featureChat && project.featureChat.length > 0) ||
      Boolean(project.documentation);

    const nextQuestions = project.analysis.clarificationQuestions.map((q) =>
      q.id === qId ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q
    );

    updateProject(
      project.id,
      {
        analysis: { ...project.analysis, clarificationQuestions: nextQuestions },
        pendingFeatureReview:
          wasPending && hasVisitedScreen2 ? true : project.pendingFeatureReview,
      },
      {
        type: 'analysis',
        action: `Clarification Q${target.number}: ${patch.status}${patch.unknown ? ' (Unknown)' : ''}`,
        detail: patch.clientResponse
          ? patch.clientResponse.slice(0, 120)
          : target.question.slice(0, 120),
      }
    );

    if (wasPending && hasVisitedScreen2) {
      setNewAnswerNotice(true);
      pushToast('Answer saved! Consider reviewing affected features in Screen 2.', 'info');
    } else if (toastMsg) {
      pushToast(toastMsg, 'info');
    }
  };

  const handleSaveQuestionAnswer = (qId) => {
    const trimmed = answerDraft.trim();
    if (!trimmed) return;
    updateQuestionStatus(
      qId,
      { status: 'Answered', unknown: false, clientResponse: trimmed },
      'Answer saved.'
    );
    setAnsweringQId(null);
    setAnswerDraft('');
  };

  const handleContinueToScreen2 = () => {
    // Save current state before leaving — never delete unanswered questions
    if (pendingCount > 0) {
      setContinuePromptOpen(true);
      return;
    }
    navigate(`/projects/${project.id}/features`);
  };

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
          No project selected
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Create a project first to start the AI Requirement Chat.
        </p>
        <Link to="/projects/new" className="btn-primary mt-4 text-xs">
          New Project
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-7.5rem)] min-h-[560px] flex-col">
      {/* Clean Minimal Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-xl">
            Requirement Analysis Assistant
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Discuss the client&apos;s requirements with AI and identify what needs clarification before development. · <span className="font-medium text-slate-700 dark:text-slate-300">{project.name}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {qStats.all.length > 0 && (
            <button
              type="button"
              onClick={() => setQuestionsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                pendingCount > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {pendingCount > 0
                ? `${pendingCount} unanswered`
                : 'All questions resolved'}
              {questionsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Inline Notice When New Answers May Affect Screen 2 Features */}
      {newAnswerNotice && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2 text-xs text-slate-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-200">
          <span>
            New clarification answer recorded. Some recommendations on <strong>Screen 2</strong> may now change.
          </span>
          <div className="flex items-center gap-2">
            <Link
              to={`/projects/${project.id}/features`}
              className="font-semibold text-[#2563EB] hover:underline dark:text-blue-400"
            >
              Review Features →
            </Link>
            <button onClick={() => setNewAnswerNotice(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Pure AI Chat Surface */}
      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Scrollable Conversation History */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isEditing = editingMsgId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}

                <div className={`group max-w-[85%] sm:max-w-[78%] ${isUser ? 'items-end' : 'items-start'}`}>
                  {isEditing ? (
                    <div className="w-full min-w-[260px] rounded-xl border border-blue-300 bg-white p-3 shadow-sm dark:border-blue-800 dark:bg-slate-800 sm:min-w-[380px]">
                      <textarea
                        rows={3}
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="input-field text-sm"
                      />
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          onClick={() => setEditingMsgId(null)}
                          className="btn-secondary px-2.5 py-1 text-xs"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => saveAndResendEdit(msg.id)}
                          className="btn-primary px-2.5 py-1 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" /> Save &amp; Resend
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-[#0F172A] text-white dark:bg-[#2563EB]'
                          : 'border border-slate-200/90 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100'
                      }`}
                    >
                      <ChatMessageContent content={msg.content} isUser={isUser} />

                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.attachments.map((att) => (
                            <span
                              key={att.id}
                              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                isUser
                                  ? 'bg-white/15 text-white'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {att.isImage ? (
                                <ImageIcon className="h-3 w-3" />
                              ) : (
                                <FileText className="h-3 w-3" />
                              )}
                              {att.name}
                              <span className="opacity-70">({att.size})</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`mt-1 flex items-center gap-2 text-[10px] text-slate-400 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isUser && !isEditing && (
                      <button
                        onClick={() => startEditMessage(msg)}
                        className="inline-flex items-center gap-1 opacity-0 transition-opacity hover:text-[#2563EB] group-hover:opacity-100"
                        title="Edit and resend message"
                      >
                        <Pencil className="h-2.5 w-2.5" /> Edit
                      </button>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {typing && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                <Sparkles className="h-4 w-4" />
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

        {/* Input Composer */}
        <div className="border-t border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:p-4">
          {/* Attachment Chips */}
          {attachments.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {att.isImage ? (
                    <ImageIcon className="h-3.5 w-3.5 text-[#2563EB]" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
                  )}
                  <span className="max-w-[180px] truncate font-medium">{att.name}</span>
                  <span className="text-[10px] text-slate-400">
                    {att.extractionStatus === 'extracted' ? 'text read' : 'metadata only'}
                  </span>
                  <button
                    onClick={() => removeAttachment(att.id)}
                    className="ml-0.5 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-red-600 dark:hover:bg-slate-700"
                    aria-label={`Remove ${att.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {voiceNote && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-1.5 text-[11px] font-medium text-[#2563EB] dark:bg-blue-950/40 dark:text-blue-300">
              <span>{voiceNote}</span>
              <button onClick={() => setVoiceNote('')} className="ml-2 hover:opacity-70">
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2 focus-within:border-[#2563EB] focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800/60 dark:focus-within:border-blue-500 dark:focus-within:bg-slate-800">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.doc,.txt,.md,.csv,.json,image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach requirement document or image"
              aria-label="Attach file"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <Paperclip className="h-4.5 w-4.5" />
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste the client's message or ask a follow-up question..."
              className="max-h-36 min-h-[36px] flex-1 resize-y bg-transparent py-1.5 text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none dark:text-slate-100"
            />

            <button
              type="button"
              onClick={toggleVoiceInput}
              title={listening ? 'Stop voice recognition' : 'Speak using microphone'}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                listening
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'text-slate-500 hover:bg-slate-200/70 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <button
              type="button"
              disabled={typing || (!input.trim() && attachments.length === 0)}
              onClick={() => sendMessage(input, attachments)}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span>Enter to send · Shift+Enter for new line · Voice uses browser Web Speech API</span>
            <span>Simulated local AI assistant</span>
          </div>

          {/* Collapsible Optional Clarification Questions Drawer */}
          {questionsOpen && qStats.all.length > 0 && (
            <div className="mt-3 max-h-60 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  Clarification Questions ({qStats.answered.length} answered · {unansweredCount} unanswered · {awaitingCount} awaiting client)
                </span>
                <span className="text-[11px] text-slate-400">
                  Optional — skip anything unknown and revisit later
                </span>
              </div>

              {qStats.all.map((q) => {
                const status = q.normalizedStatus;
                const badgeClass =
                  QUESTION_STATUS_STYLES[status] || QUESTION_STATUS_STYLES.Unanswered;
                const isAnswering = answeringQId === q.id;

                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-slate-200/90 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="min-w-0 flex-1 font-medium text-[#0F172A] dark:text-slate-100">
                        <span className="mr-1.5 font-mono text-[11px] font-bold text-slate-400">
                          Q{q.number}.
                        </span>
                        {q.question}
                      </p>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${badgeClass}`}
                      >
                        {status}
                        {q.unknown && status === 'Unanswered' ? ' · Unknown' : ''}
                      </span>
                    </div>

                    {q.clientResponse && !isAnswering && (
                      <div className="mt-1.5 rounded bg-emerald-50/70 px-2.5 py-1 text-[11px] text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        Answer: {q.clientResponse}
                      </div>
                    )}

                    {isAnswering ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <input
                          type="text"
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          placeholder="Enter known answer or client response..."
                          className="input-field flex-1 py-1 text-xs"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveQuestionAnswer(q.id);
                          }}
                        />
                        <button
                          onClick={() => handleSaveQuestionAnswer(q.id)}
                          className="btn-success px-2.5 py-1 text-[11px]"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setAnsweringQId(null)}
                          className="btn-secondary px-2 py-1 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => {
                            setAnsweringQId(q.id);
                            setAnswerDraft(q.clientResponse || '');
                          }}
                          className="rounded-md border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:text-slate-300"
                        >
                          {q.clientResponse ? 'Edit Answer' : 'Answer'}
                        </button>
                        <button
                          onClick={() =>
                            updateQuestionStatus(
                              q.id,
                              { status: 'Unanswered', unknown: false },
                              `Q${q.number} skipped for now.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400"
                        >
                          <SkipForward className="h-2.5 w-2.5" /> Skip
                        </button>
                        <button
                          onClick={() =>
                            updateQuestionStatus(
                              q.id,
                              { status: 'Unanswered', unknown: true },
                              `Q${q.number} marked Unknown (remains unanswered).`
                            )
                          }
                          className="rounded-md border border-amber-200 bg-amber-50/70 px-2 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
                        >
                          Unknown
                        </button>
                        <button
                          onClick={() =>
                            updateQuestionStatus(
                              q.id,
                              { status: 'Awaiting Client Response', unknown: false },
                              `Q${q.number} marked Awaiting Client Response.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50/70 px-2 py-0.5 text-[10px] font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300"
                        >
                          <Clock className="h-2.5 w-2.5" /> Awaiting Client
                        </button>
                        <button
                          onClick={() =>
                            updateQuestionStatus(
                              q.id,
                              { status: 'Not Applicable', unknown: false },
                              `Q${q.number} marked Not Applicable.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400"
                        >
                          <Ban className="h-2.5 w-2.5" /> N/A
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Continue Action Strip (Never Blocking) */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {qStats.all.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setQuestionsOpen((v) => !v)}
                    className="font-semibold text-slate-700 underline-offset-2 hover:underline dark:text-slate-300"
                  >
                    {questionsOpen ? 'Hide questions' : 'Review questions'}
                  </button>
                  <span>
                    · {qStats.answered.length} answered, {unansweredCount} unanswered
                    {awaitingCount > 0 ? `, ${awaitingCount} awaiting client` : ''}
                  </span>
                </>
              ) : (
                <span>You can continue anytime — unanswered questions are never lost.</span>
              )}
            </div>

            <button
              type="button"
              onClick={handleContinueToScreen2}
              className="btn-primary px-4 py-2 text-xs sm:text-sm"
            >
              Continue to Feature Recommendations
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Non-Blocking Unanswered Questions Dialog */}
      <ConfirmModal
        open={continuePromptOpen}
        variant="warning"
        title="Continue with Unanswered Questions?"
        message={`${pendingCount} clarification question${pendingCount === 1 ? ' is' : 's are'} still unanswered${awaitingCount > 0 ? ` (${awaitingCount} awaiting client response)` : ''}. You can continue and revisit them later.`}
        cancelLabel="Review Questions"
        confirmLabel="Continue Anyway"
        onCancel={() => {
          setContinuePromptOpen(false);
          setQuestionsOpen(true);
        }}
        onConfirm={() => {
          setContinuePromptOpen(false);
          navigate(`/projects/${project.id}/features`);
        }}
      />
    </div>
  );
}
