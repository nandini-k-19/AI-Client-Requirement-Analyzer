import React from 'react';

export default function Logo({ compact = false, lightText = false, size = 'md' }) {
  const iconBox =
    size === 'lg'
      ? 'h-10 w-10 rounded-xl'
      : size === 'sm'
      ? 'h-7 w-7 rounded-lg'
      : 'h-8 w-8 rounded-lg';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`flex shrink-0 items-center justify-center bg-[#2563EB] text-white shadow-xs ${iconBox}`}
      >
        <svg
          viewBox="0 0 24 24"
          className={size === 'lg' ? 'h-5 w-5' : 'h-4.5 w-4.5'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 8h8" />
          <path d="M8 12h6" />
          <path d="M8 16h4" />
          <rect x="3" y="3" width="18" height="18" rx="4" />
        </svg>
      </div>
      {!compact && (
        <span
          className={`font-bold tracking-tight ${size === 'lg' ? 'text-xl' : 'text-[17px]'} ${
            lightText ? 'text-white' : 'text-[#0F172A] dark:text-white'
          }`}
        >
          Dev<span className="text-[#2563EB] dark:text-blue-400">Brief</span>
        </span>
      )}
    </div>
  );
}
