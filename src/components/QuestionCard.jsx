import React, { useState } from 'react';
import {
  Pencil,
  Send,
  MessageSquarePlus,
  CheckCircle2,
  AlertOctagon,
  Save,
  X,
} from 'lucide-react';
import { PriorityBadge } from './StatusBadge';

const Q_STATUS_STYLES = {
  Draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  'Sent to Client': 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800',
  Answered: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:ring-cyan-800',
  Confirmed: 'bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-950/60 dark:text-green-300 dark:ring-green-800',
  Unresolved: 'bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-800',
};

export default function QuestionCard({ question, onUpdate }) {
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState(question.question);
  const [draftReason, setDraftReason] = useState(question.reason);

  const [recordingAnswer, setRecordingAnswer] = useState(false);
  const [draftAnswer, setDraftAnswer] = useState(question.clientResponse || '');

  const saveQuestionEdit = () => {
    if (!draftQuestion.trim()) return;
    onUpdate(question.id, {
      question: draftQuestion.trim(),
      reason: draftReason.trim(),
    });
    setEditingQuestion(false);
  };

  const saveClientResponse = () => {
    onUpdate(question.id, {
      clientResponse: draftAnswer.trim(),
      status: draftAnswer.trim() ? 'Answered' : question.status,
    });
    setRecordingAnswer(false);
  };

  return (
    <div
      className={`card p-4 transition-all ${
        question.status === 'Confirmed'
          ? 'border-green-200/90 dark:border-green-900/60'
          : question.status === 'Unresolved'
          ? 'border-red-200/90 dark:border-red-900/60'
          : ''
      }`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-6 items-center justify-center rounded-md bg-slate-900 px-2 font-mono text-xs font-bold text-white dark:bg-cyan-500/20 dark:text-cyan-300">
            Q{question.number}
          </span>
          <PriorityBadge priority={question.priority} />
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              Q_STATUS_STYLES[question.status] || Q_STATUS_STYLES.Draft
            }`}
          >
            {question.status}
          </span>
        </div>
        <button
          onClick={() => {
            setDraftQuestion(question.question);
            setDraftReason(question.reason);
            setEditingQuestion((v) => !v);
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
      </div>

      {/* Question text or edit form */}
      {editingQuestion ? (
        <div className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <div>
            <label className="label-text">Question Text</label>
            <textarea
              rows={2}
              value={draftQuestion}
              onChange={(e) => setDraftQuestion(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Reason for Asking</label>
            <input
              type="text"
              value={draftReason}
              onChange={(e) => setDraftReason(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setEditingQuestion(false)} className="btn-secondary px-3 py-1.5 text-xs">
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
            <button onClick={saveQuestionEdit} className="btn-primary px-3 py-1.5 text-xs">
              <Save className="h-3.5 w-3.5" /> Save Question
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-white">
            {question.question}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            <strong className="font-semibold text-slate-600 dark:text-slate-300">Why ask:</strong>{' '}
            {question.reason}
          </p>
        </div>
      )}

      {/* Recorded Client Response */}
      {question.clientResponse && !recordingAnswer && (
        <div className="mt-3 rounded-xl border border-cyan-200/70 bg-cyan-50/50 p-3 dark:border-cyan-900/50 dark:bg-cyan-950/20">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-400">
            Recorded Client Response (External Communication)
          </div>
          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
            {question.clientResponse}
          </p>
        </div>
      )}

      {/* Inline Record Client Response Editor */}
      {recordingAnswer && (
        <div className="mt-3 space-y-2 rounded-xl border border-blue-200 bg-blue-50/40 p-3 dark:border-blue-900/60 dark:bg-blue-950/20">
          <label className="label-text">Paste or type the client&apos;s answer received outside DevBrief</label>
          <textarea
            rows={2}
            value={draftAnswer}
            onChange={(e) => setDraftAnswer(e.target.value)}
            placeholder="e.g., Client confirmed via WhatsApp: Start with pickup & UPI payments in Phase 1..."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setRecordingAnswer(false)} className="btn-secondary px-3 py-1.5 text-xs">
              Cancel
            </button>
            <button onClick={saveClientResponse} className="btn-primary px-3 py-1.5 text-xs">
              <Save className="h-3.5 w-3.5" /> Save Response
            </button>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          onClick={() => onUpdate(question.id, { status: 'Sent to Client' })}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            question.status === 'Sent to Client'
              ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          Mark Sent
        </button>

        <button
          onClick={() => {
            setDraftAnswer(question.clientResponse || '');
            setRecordingAnswer(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50/70 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 transition-colors hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          {question.clientResponse ? 'Update Response' : 'Record Response'}
        </button>

        <button
          onClick={() => onUpdate(question.id, { status: 'Confirmed' })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            question.status === 'Confirmed'
              ? 'bg-[#16A34A] text-white'
              : 'border border-green-200 bg-green-50/70 text-green-700 hover:bg-green-100 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Mark Confirmed
        </button>

        <button
          onClick={() => onUpdate(question.id, { status: 'Unresolved' })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            question.status === 'Unresolved'
              ? 'bg-red-600 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <AlertOctagon className="h-3.5 w-3.5" />
          Unresolved
        </button>
      </div>
    </div>
  );
}
