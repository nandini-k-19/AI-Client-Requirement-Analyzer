import React, { useState } from 'react';
import {
  Check,
  X,
  HelpCircle,
  Pencil,
  Save,
  Sparkles,
  UserPlus,
  Trash2,
  Tag,
} from 'lucide-react';
import { PriorityBadge } from './StatusBadge';
import { FEATURE_CATEGORIES } from '../utils/constants';
import { inferFeatureCategory } from '../utils/analysisSimulator';

const STATUS_BADGES = {
  accepted: {
    label: 'Accepted',
    className: 'bg-green-50 text-green-700 ring-green-200 dark:bg-green-950/60 dark:text-green-300 dark:ring-green-800',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-800',
  },
  clarify: {
    label: 'Needs Clarification',
    className: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
  },
  pending: {
    label: 'Pending Review',
    className: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
  },
};

export default function FeatureCard({ feature, onStatusChange, onEdit, onDelete }) {
  const resolvedCategory = feature.category || inferFeatureCategory(feature.key, feature.name);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(feature.name);
  const [draftDesc, setDraftDesc] = useState(feature.description);
  const [draftCategory, setDraftCategory] = useState(resolvedCategory);

  const badge = STATUS_BADGES[feature.status] || STATUS_BADGES.pending;

  const openEditor = () => {
    setDraftName(feature.name);
    setDraftDesc(feature.description);
    setDraftCategory(resolvedCategory);
    setEditing(true);
  };

  const saveEdit = () => {
    if (!draftName.trim() || !draftDesc.trim()) return;
    onEdit(feature.id, {
      name: draftName.trim(),
      description: draftDesc.trim(),
      category: draftCategory,
    });
    setEditing(false);
  };

  return (
    <div
      className={`card flex flex-col justify-between p-5 transition-all duration-150 ${
        feature.status === 'accepted'
          ? 'border-l-[3px] border-l-emerald-500 border-emerald-200/80 bg-white dark:border-emerald-800/70 dark:border-l-emerald-500'
          : feature.status === 'rejected'
          ? 'border-l-[3px] border-l-slate-300 bg-slate-50/90 opacity-75 dark:border-l-slate-700 dark:bg-slate-900/50'
          : feature.status === 'clarify'
          ? 'border-l-[3px] border-l-amber-500 border-amber-200/80 dark:border-amber-800/70 dark:border-l-amber-500'
          : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={feature.priority} />
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${badge.className}`}
            >
              {badge.label}
            </span>
            {feature.isCustom && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 ring-1 ring-inset ring-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:ring-purple-800">
                <UserPlus className="h-2.5 w-2.5" /> Custom
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              onClick={() => (editing ? setEditing(false) : openEditor())}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Edit feature name, description & category"
              aria-label={`Edit ${feature.name}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {onDelete && (
              <button
                onClick={() => onDelete(feature)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                title="Remove feature"
                aria-label={`Remove ${feature.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {editing ? (
          <div className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Feature Name
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="input-field py-1.5 text-xs font-semibold"
                placeholder="Feature name"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Category
              </label>
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                className="input-field py-1.5 text-xs"
              >
                {FEATURE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Description
              </label>
              <textarea
                rows={3}
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                className="input-field py-1.5 text-xs"
              />
            </div>
            <div className="flex justify-end gap-1.5 pt-1">
              <button onClick={() => setEditing(false)} className="btn-secondary px-2.5 py-1 text-xs">
                Cancel
              </button>
              <button
                onClick={saveEdit}
                disabled={!draftName.trim() || !draftDesc.trim()}
                className="btn-primary px-2.5 py-1 text-xs"
              >
                <Save className="h-3 w-3" /> Save
              </button>
            </div>
          </div>
        ) : (
          <>
            <h3
              className={`mt-3 text-[15px] font-semibold ${
                feature.status === 'rejected'
                  ? 'text-slate-500 line-through dark:text-slate-400'
                  : 'text-[#0F172A] dark:text-white'
              }`}
            >
              {feature.name}
            </h3>
            <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Tag className="h-2.5 w-2.5 text-[#2563EB] dark:text-cyan-400" />
              {resolvedCategory}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {feature.description}
            </p>
          </>
        )}

        <div className="mt-3 rounded-xl bg-blue-50/60 p-3 dark:bg-slate-800/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#2563EB] dark:text-cyan-400">
            <Sparkles className="h-3 w-3" />
            Why AI recommends it
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {feature.whyRecommended}
          </p>
        </div>
      </div>

      {/* YES / NO / Clarify Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <button
          onClick={() => onStatusChange(feature.id, 'accepted')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
            feature.status === 'accepted'
              ? 'bg-[#16A34A] text-white shadow-sm ring-2 ring-green-500/30'
              : 'border border-green-200 bg-green-50 text-green-700 hover:bg-[#16A34A] hover:text-white dark:border-green-900 dark:bg-green-950/40 dark:text-green-300 dark:hover:bg-[#16A34A] dark:hover:text-white'
          }`}
        >
          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          YES
        </button>

        <button
          onClick={() => onStatusChange(feature.id, 'rejected')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
            feature.status === 'rejected'
              ? 'bg-red-600 text-white shadow-sm ring-2 ring-red-500/30'
              : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-red-950/50 dark:hover:text-red-400'
          }`}
        >
          <X className="h-3.5 w-3.5 stroke-[2.5]" />
          NO
        </button>

        <button
          onClick={() => onStatusChange(feature.id, 'clarify')}
          title="Mark as requiring client clarification"
          className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all ${
            feature.status === 'clarify'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-500 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Clarify</span>
        </button>
      </div>
    </div>
  );
}
