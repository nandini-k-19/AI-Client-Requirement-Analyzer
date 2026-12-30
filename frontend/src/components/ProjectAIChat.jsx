import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  X,
  Check,
  Ban,
  Loader2,
  Trash2,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';

const QUICK_PROMPTS = {
  screen1: [
    'Client now wants online payments and order tracking — add those requirements.',
    'Reanalyze our updated requirements for missing items or conflicts.',
    'Which clarification questions are still unanswered?',
  ],
  screen2: [
    'Suggest additional high-value features we have not added yet.',
    'Discuss dependencies between our accepted features.',
    'Add a multi-language toggle feature with medium priority.',
  ],
  screen3: [
    'Is our current documentation or demo affected by recent changes?',
    'Update documentation & demo with our latest requirements and features.',
    'What should we review before re-approving the demo?',
  ],
};

const SCREEN_LABELS = {
  screen1: 'Screen 1 · Requirements',
  screen2: 'Screen 2 · Features',
  screen3: 'Screen 3 · Brief & Demo',
};

function storageKey(projectId) {
  return `devbrief_chat_${projectId}`;
}

function loadMessages(projectId) {
  try {
    const raw = localStorage.getItem(storageKey(projectId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProjectAIChat({
  projectId,
  screen,
  isOpen,
  isClient,
  onClose,
  onApplyAction,
}) {
  const [messages, setMessages] = useState(() => loadMessages(projectId));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [applyingKey, setApplyingKey] = useState('');
  const [chatError, setChatError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    setMessages(loadMessages(projectId));
    setChatError('');
  }, [projectId]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey(projectId), JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }, [projectId, messages]);

  useEffect(() => {
    if (isOpen && typeof endRef.current?.scrollIntoView === 'function') {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    setChatError('');
    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
      screen,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const historyPayload = nextHistory.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await api.projectChat(projectId, {
        message: text,
        screen,
        history: historyPayload.slice(0, -1),
      });

      const assistantMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        screen,
        proposed_actions: (res.proposed_actions || []).map((act, idx) => ({
          ...act,
          _id: `${Date.now()}_${idx}`,
          status: 'pending',
        })),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setChatError(err.message || 'Could not reach AI assistant.');
    } finally {
      setSending(false);
    }
  };

  const updateActionStatus = (msgId, actionId, status) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id !== msgId
          ? m
          : {
              ...m,
              proposed_actions: (m.proposed_actions || []).map((a) =>
                a._id === actionId ? { ...a, status } : a
              ),
            }
      )
    );
  };

  const handleApply = async (msgId, action) => {
    const key = `${msgId}_${action._id}`;
    setApplyingKey(key);
    setChatError('');
    try {
      await onApplyAction(action);
      updateActionStatus(msgId, action._id, 'applied');
    } catch (err) {
      setChatError(err.message || `Failed to apply "${action.label}".`);
    } finally {
      setApplyingKey('');
    }
  };

  const handleClear = () => {
    if (!window.confirm('Clear saved chat history for this project?')) return;
    setMessages([]);
    setChatError('');
    try {
      localStorage.removeItem(storageKey(projectId));
    } catch {
      // ignore
    }
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Project AI Assistant"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <div>
            <h2 className="text-sm font-bold leading-tight">DevBrief AI Assistant</h2>
            <p className="text-[11px] text-blue-100">{SCREEN_LABELS[screen] || screen}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear chat history"
              className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI chat"
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Info strip */}
      <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-600">
        {isClient
          ? 'AI proposals are never auto-applied. Click Apply to save a change, or Dismiss to keep existing decisions.'
          : 'Developer read-only mode: AI mutations are restricted to the project owner.'}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
            <MessageSquare className="mx-auto h-6 w-6 text-blue-500" />
            <p className="mt-2 text-xs font-semibold text-slate-800">
              Manage requirements, features &amp; docs from any screen
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Original client message stays immutable. Chat history is saved for this project.
            </p>
            {isClient && (
              <div className="mt-3 space-y-1.5 text-left">
                {(QUICK_PROMPTS[screen] || QUICK_PROMPTS.screen1).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-700 transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>

              {m.role === 'assistant' &&
                Array.isArray(m.proposed_actions) &&
                m.proposed_actions.length > 0 && (
                  <div className="mt-2 w-full max-w-[95%] space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Proposed Actions (Review Before Applying)
                    </p>
                    {m.proposed_actions.map((act) => {
                      const isApplying = applyingKey === `${m.id}_${act._id}`;
                      return (
                        <div
                          key={act._id}
                          className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="inline-block rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                                {act.action_type.replace(/_/g, ' ')}
                              </span>
                              <p className="mt-1 font-medium text-slate-800">{act.label}</p>
                            </div>
                          </div>

                          {act.status === 'applied' ? (
                            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <Check className="h-3 w-3" /> Applied
                            </p>
                          ) : act.status === 'dismissed' ? (
                            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                              <Ban className="h-3 w-3" /> Dismissed
                            </p>
                          ) : isClient ? (
                            <div className="mt-2 flex gap-2">
                              <button
                                type="button"
                                disabled={Boolean(applyingKey)}
                                onClick={() => handleApply(m.id, act)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {isApplying ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                                Apply
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(applyingKey)}
                                onClick={() => updateActionStatus(m.id, act._id, 'dismissed')}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                              >
                                <Ban className="h-3 w-3" /> Dismiss
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
            </div>
          ))
        )}

        {sending && (
          <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
            Thinking with project context…
          </div>
        )}
        <div ref={endRef} />
      </div>

      {chatError && (
        <div className="mx-4 mb-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{chatError}</span>
        </div>
      )}

      {/* Quick prompts bar when chat already has messages */}
      {isClient && messages.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2">
          {(QUICK_PROMPTS[screen] || []).slice(0, 2).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              disabled={sending}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
            >
              {prompt.length > 40 ? `${prompt.slice(0, 40)}…` : prompt}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!isClient || sending}
          placeholder={
            isClient
              ? 'Ask AI to add/edit/review anything…'
              : 'Read-only for developer role'
          }
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={!isClient || sending || !input.trim()}
          aria-label="Send message"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
}
