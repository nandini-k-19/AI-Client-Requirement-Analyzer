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
  Mic,
  MicOff,
} from 'lucide-react';
import { api } from '../services/api';
import { DevBriefBotAvatar } from './DevBriefLogo';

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
  onClose,
  onApplyAction,
}) {
  const [messages, setMessages] = useState(() => loadMessages(projectId));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [applyingKey, setApplyingKey] = useState('');
  const [chatError, setChatError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen && listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
    }
  }, [isOpen, listening]);

  const toggleVoiceInput = () => {
    setChatError('');
    setVoiceNote('');
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;
    if (!SpeechRecognition) {
      setVoiceNote('Voice input requires a browser with Web Speech API support (e.g., Chrome or Edge).');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;
    const baseText = input.trim();

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      const combined = baseText ? `${baseText} ${transcript.trim()}` : transcript.trim();
      setInput(combined);
    };

    recognition.onerror = (event) => {
      setListening(false);
      setVoiceNote(
        event.error === 'not-allowed'
          ? 'Microphone access was blocked. Allow microphone permissions and try again.'
          : 'Could not transcribe audio. You can type your message directly.'
      );
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      setVoiceNote('Listening… Review or edit the transcribed text before sending.');
    } catch {
      setListening(false);
      setVoiceNote('Unable to start microphone recording.');
    }
  };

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
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-[#DFE6DD] bg-[#F6F5EF] shadow-2xl"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3.5 text-white"
        style={{ background: 'linear-gradient(135deg, #285943 0%, #3E725A 100%)' }}
      >
        <div className="flex items-center gap-2.5">
          <DevBriefBotAvatar size="sm" light />
          <div>
            <h2 className="text-sm font-bold leading-tight">DevBrief AI Assistant</h2>
            <p className="text-[11px] text-[#EEF2EB]/80">{SCREEN_LABELS[screen] || screen}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear chat history"
              className="rounded-lg p-1.5 text-[#EEF2EB]/80 transition hover:bg-white/15 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI chat"
            className="rounded-lg p-1.5 text-[#EEF2EB]/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Info strip */}
      <div className="border-b border-[#DFE6DD] bg-[#EEF2EB] px-4 py-2 text-[11px] text-[#285943]">
        AI proposals are never auto-applied. Click Apply to save a change, or Dismiss to keep existing decisions.
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#A8BFA8] bg-white/80 p-4 text-center">
            <div className="mx-auto flex justify-center">
              <DevBriefBotAvatar size="lg" />
            </div>
            <p className="mt-2.5 text-xs font-semibold text-[#26332C]">
              Manage requirements, features &amp; docs from any screen
            </p>
            <p className="mt-1 text-[11px] text-[#68766C]">
              Original project input stays immutable. Chat history is saved for this project.
            </p>
            <div className="mt-3 space-y-1.5 text-left">
              {(QUICK_PROMPTS[screen] || QUICK_PROMPTS.screen1).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="w-full rounded-xl border border-[#DFE6DD] bg-white px-3 py-2 text-[11px] text-[#26332C] transition hover:border-[#789B82] hover:bg-[#EEF2EB]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                  m.role === 'user'
                    ? 'bg-[#285943] text-white'
                    : 'border border-[#DFE6DD] bg-white text-[#26332C]'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.createdAt && (
                  <p className={`mt-1 text-[9px] ${m.role === 'user' ? 'text-[#EEF2EB]/75' : 'text-[#8A978D]'}`}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                )}
              </div>

              {m.role === 'assistant' &&
                Array.isArray(m.proposed_actions) &&
                m.proposed_actions.length > 0 && (
                  <div className="mt-2 w-full max-w-[95%] space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#68766C]">
                      Proposed Actions (Review Before Applying)
                    </p>
                    {m.proposed_actions.map((act) => {
                      const isApplying = applyingKey === `${m.id}_${act._id}`;
                      return (
                        <div
                          key={act._id}
                          className="rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] p-2.5 text-xs"
                        >
                          <span className="inline-block rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#285943] border border-[#DFE6DD]">
                            {act.action_type.replace(/_/g, ' ')}
                          </span>
                          <p className="mt-1.5 font-medium text-[#26332C]">{act.label}</p>

                          {act.status === 'applied' ? (
                            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#285943]">
                              <Check className="h-3 w-3" /> Applied
                            </p>
                          ) : act.status === 'dismissed' ? (
                            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#68766C]">
                              <Ban className="h-3 w-3" /> Dismissed
                            </p>
                          ) : (
                            <div className="mt-2 flex gap-2">
                              <button
                                type="button"
                                disabled={Boolean(applyingKey)}
                                onClick={() => handleApply(m.id, act)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#285943] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#1F4634] disabled:opacity-50"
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
                                className="inline-flex items-center gap-1 rounded-lg border border-[#A8BFA8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#26332C] transition hover:bg-[#F6F5EF]"
                              >
                                <Ban className="h-3 w-3" /> Dismiss
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
            </div>
          ))
        )}

        {sending && (
          <div className="inline-flex items-center gap-2 rounded-2xl border border-[#DFE6DD] bg-white px-3.5 py-2 text-xs text-[#68766C]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#285943]" />
            Thinking with project context…
          </div>
        )}
        <div ref={endRef} />
      </div>

      {chatError && (
        <div className="mx-4 mb-2 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{chatError}</span>
        </div>
      )}

      {/* Quick prompts bar */}
      {messages.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-[#DFE6DD] bg-[#EEF2EB]/60 px-4 py-2">
          {(QUICK_PROMPTS[screen] || []).slice(0, 2).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              disabled={sending}
              className="shrink-0 rounded-full border border-[#DFE6DD] bg-white px-2.5 py-1 text-[10px] font-medium text-[#285943] transition hover:border-[#789B82] hover:bg-[#EEF2EB] disabled:opacity-50"
            >
              {prompt.length > 40 ? `${prompt.slice(0, 40)}…` : prompt}
            </button>
          ))}
        </div>
      )}

      {/* Composer (Text & Voice) */}
      {(listening || voiceNote) && (
        <div
          className={`flex items-center gap-2 border-t px-4 py-1.5 text-[11px] ${
            listening
              ? 'border-[#A8BFA8] bg-[#EEF2EB] font-medium text-[#285943]'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {listening && <span className="h-2 w-2 animate-pulse rounded-full bg-rose-600" />}
          <span>{voiceNote}</span>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (listening) {
            try {
              recognitionRef.current?.stop();
            } catch {
              // ignore
            }
            setListening(false);
          }
          setVoiceNote('');
          sendMessage();
        }}
        className="flex items-center gap-2 border-t border-[#DFE6DD] bg-white px-3 py-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          placeholder="Type or speak to add/edit/review requirements…"
          className="db-input flex-1 px-3 py-2 text-xs"
        />
        <button
          type="button"
          onClick={toggleVoiceInput}
          disabled={sending}
          aria-label={listening ? 'Stop voice recording' : 'Record voice message'}
          title={listening ? 'Stop recording' : 'Record voice message'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition disabled:opacity-50 ${
            listening
              ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse'
              : 'border-[#DFE6DD] bg-[#F6F5EF] text-[#285943] hover:bg-[#EEF2EB]'
          }`}
        >
          {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        </button>
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#285943] text-white transition hover:bg-[#1F4634] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
}
