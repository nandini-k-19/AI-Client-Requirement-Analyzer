import React from 'react';

export default function DashboardCard({ title, value, subtitle, icon: Icon, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`card p-4 ${onClick ? 'card-hover cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {title}
        </p>
        {Icon && <Icon className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          {value}
        </p>
        {subtitle && (
          <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
