import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

const STYLES = {
  success: 'border-green-200 bg-white text-slate-800 dark:border-green-900/60 dark:bg-slate-900 dark:text-slate-100',
  warning: 'border-amber-200 bg-white text-slate-800 dark:border-amber-900/60 dark:bg-slate-900 dark:text-slate-100',
  error: 'border-red-200 bg-white text-slate-800 dark:border-red-900/60 dark:bg-slate-900 dark:text-slate-100',
  info: 'border-blue-200 bg-white text-slate-800 dark:border-blue-900/60 dark:bg-slate-900 dark:text-slate-100',
};

const ICONS = {
  success: <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#16A34A]" />,
  warning: <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-500" />,
  error: <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-500" />,
  info: <Info className="h-4.5 w-4.5 shrink-0 text-[#2563EB]" />,
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-card animate-slide-up ${STYLES[toast.type] || STYLES.info}`}
        >
          {ICONS[toast.type] || ICONS.info}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            onClick={() => dismissToast(toast.id)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
