import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  XOctagon,
  Check,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { PriorityBadge } from './StatusBadge';

const CATEGORY_META = {
  confirmed: {
    label: 'Confirmed Requirements',
    code: 'A',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    countBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  missing: {
    label: 'Missing Requirements',
    code: 'B',
    icon: AlertTriangle,
    iconColor: 'text-amber-600 dark:text-amber-400',
    countBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  unclear: {
    label: 'Unclear Requirements',
    code: 'C',
    icon: HelpCircle,
    iconColor: 'text-[#2563EB] dark:text-blue-400',
    countBg: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300',
  },
  conflicting: {
    label: 'Conflicting Requirements',
    code: 'D',
    icon: XOctagon,
    iconColor: 'text-red-600 dark:text-red-400',
    countBg: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  },
};

export default function RequirementCard({
  type,
  items = [],
  onToggleConfirm,
  defaultExpanded = true,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const meta = CATEGORY_META[type] || CATEGORY_META.missing;
  const Icon = meta.icon;

  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
      >
        <div className="flex items-center gap-2.5">
          {expanded ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          )}
          <Icon className={`h-4 w-4 shrink-0 ${meta.iconColor}`} />
          <span className="text-xs font-bold text-slate-400">{meta.code}.</span>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            {meta.label}
          </h3>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.countBg}`}>
          {items.length}
        </span>
      </button>

      {expanded && (
        <div className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {items.length === 0 ? (
            <div className="px-5 py-5 text-center text-xs text-slate-400">
              No items flagged in this category.
            </div>
          ) : (
            items.map((item) => {
              const isConfirmed = item.status === 'confirmed';
              return (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-3 px-5 py-3.5 transition-colors ${
                    isConfirmed && type !== 'confirmed'
                      ? 'bg-slate-50/60 dark:bg-slate-800/25'
                      : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm leading-snug ${
                        isConfirmed && type !== 'confirmed'
                          ? 'text-slate-500 line-through decoration-emerald-500/60 dark:text-slate-400'
                          : 'font-medium text-[#0F172A] dark:text-slate-100'
                      }`}
                    >
                      {item.text}
                    </p>
                    {(item.reason || item.source) && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.reason || item.source}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {item.priority && <PriorityBadge priority={item.priority} />}
                      {isConfirmed && type !== 'confirmed' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <Check className="h-3 w-3" /> Resolved
                        </span>
                      )}
                    </div>
                  </div>
                  {onToggleConfirm && type !== 'confirmed' && (
                    <button
                      onClick={() => onToggleConfirm(type, item.id)}
                      title={isConfirmed ? 'Reopen item' : 'Mark resolved/confirmed'}
                      className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        isConfirmed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {isConfirmed ? 'Confirmed' : 'Resolve'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
