import React from 'react';

/**
 * Original DevBrief AI Chatbot icon (friendly minimal robot face, circular frame,
 * subtle antenna, chat bubble tail & requirement checkmark badge).
 */
export function DevBriefBotAvatar({ size = 'md', light = false, className = '' }) {
  const dims =
    size === 'xl'
      ? 'h-16 w-16'
      : size === 'lg'
      ? 'h-11 w-11'
      : size === 'sm'
      ? 'h-8 w-8'
      : 'h-9 w-9';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dims} shrink-0 drop-shadow-[0_3px_10px_rgba(40,89,67,0.18)] ${className}`}
      aria-hidden="true"
    >
      {/* Circular emblem */}
      <circle cx="32" cy="34" r="26" fill={light ? '#EEF2EB' : '#285943'} />
      {/* Minimal antenna */}
      <path
        d="M32 9V16"
        stroke={light ? '#789B82' : '#A8BFA8'}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="32" cy="7.5" r="3" fill={light ? '#285943' : '#A8BFA8'} />
      {/* Side ear nodes */}
      <rect x="12.5" y="27" width="3.5" height="8" rx="1.75" fill="#A8BFA8" />
      <rect x="48" y="27" width="3.5" height="8" rx="1.75" fill="#A8BFA8" />
      {/* Robot head */}
      <rect
        x="16"
        y="19"
        width="32"
        height="23"
        rx="10"
        fill={light ? '#FFFFFF' : '#F6F5EF'}
      />
      {/* Visor */}
      <rect x="20" y="23.2" width="24" height="14.5" rx="6" fill="#285943" />
      {/* Friendly calm eyes */}
      <rect x="25.2" y="27.2" width="4.4" height="5" rx="2.2" fill="#EEF2EB" />
      <rect x="34.4" y="27.2" width="4.4" height="5" rx="2.2" fill="#EEF2EB" />
      {/* Subtle smile */}
      <path
        d="M28.2 34.4C30 35.8 34 35.8 35.8 34.4"
        stroke="#A8BFA8"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Subtle speech bubble curve underneath */}
      <path
        d="M22.5 45.2L20 51.8L27.2 48.2C28.8 48.6 30.4 48.8 32 48.8C37.6 48.8 42.2 47 45 44.4"
        stroke={light ? '#789B82' : '#A8BFA8'}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Requirement checkmark badge */}
      <circle
        cx="49"
        cy="17"
        r="8.5"
        fill="#789B82"
        stroke={light ? '#FFFFFF' : '#285943'}
        strokeWidth="2"
      />
      <path
        d="M45.6 17.1L48 19.4L52.6 14.6"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Full DevBrief brand mark pairing the original AI chatbot icon with clean Manrope wordmark.
 */
export default function DevBriefLogo({ size = 'md', showTagline = false, light = false }) {
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <DevBriefBotAvatar size={size} light={light} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display ${textSize} font-bold tracking-tight ${
            light ? 'text-white' : 'text-[#26332C]'
          }`}
        >
          Dev<span className={light ? 'text-[#A8BFA8]' : 'text-[#285943]'}>Brief</span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 text-[10px] font-medium tracking-wide ${
              light ? 'text-[#EEF2EB]/80' : 'text-[#68766C]'
            }`}
          >
            AI Requirements Studio
          </span>
        )}
      </span>
    </span>
  );
}
