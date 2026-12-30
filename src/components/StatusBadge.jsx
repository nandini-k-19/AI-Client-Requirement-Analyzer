import React from 'react';
import { STATUS_STYLES, STATUS_DOT_COLORS, PRIORITY_STYLES } from '../utils/constants';

export default function StatusBadge({ status, size = 'sm', showDot = true, className = '' }) {
  const colorClasses =
    STATUS_STYLES[status] ||
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700';
  const dotColor = STATUS_DOT_COLORS[status] || 'bg-slate-400';

  const sizeClasses =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px]'
      : size === 'md'
      ? 'px-3 py-1 text-xs'
      : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset ${colorClasses} ${sizeClasses} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, className = '' }) {
  const style =
    PRIORITY_STYLES[priority] ||
    'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {priority}
    </span>
  );
}
