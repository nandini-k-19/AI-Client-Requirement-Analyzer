import React from 'react';

/**
 * Original lightweight semi-green AI chatbot ambient background.
 * Uses delicate orbital rings, floating speech bubbles, subtle sparkles,
 * and an understated geometric AI bot silhouette on hero/auth views.
 */
export default function AmbientBackground({ variant = 'subtle' }) {
  const isHero = variant === 'hero';

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Warm ivory base dot grid */}
      <div className="db-dot-grid absolute inset-0 opacity-45" />

      {/* Soft sage ambient radial lighting */}
      <div
        className={`absolute -right-28 -top-28 rounded-full blur-3xl ${
          isHero ? 'h-[34rem] w-[34rem] opacity-55' : 'h-[24rem] w-[24rem] opacity-30'
        }`}
        style={{ background: 'radial-gradient(circle, #A8BFA8 0%, rgba(168,191,168,0) 70%)' }}
      />
      <div
        className={`absolute -left-36 top-1/3 rounded-full blur-3xl ${
          isHero ? 'h-[30rem] w-[30rem] opacity-45' : 'h-[20rem] w-[20rem] opacity-25'
        }`}
        style={{ background: 'radial-gradient(circle, #DCE6D9 0%, rgba(220,230,217,0) 72%)' }}
      />
      <div
        className="absolute bottom-[-8rem] right-1/4 h-[24rem] w-[24rem] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #789B82 0%, rgba(120,155,130,0) 72%)' }}
      />

      {/* Orbital rings & delicate AI chatbot watermark (Hero / Login / Register) */}
      {isHero ? (
        <>
          <svg
            className="absolute -right-12 top-10 hidden h-[480px] w-[480px] opacity-[0.22] md:block"
            viewBox="0 0 480 480"
            fill="none"
          >
            {/* Surrounding concentric circles */}
            <circle cx="260" cy="230" r="190" stroke="#789B82" strokeWidth="1" strokeDasharray="6 9" />
            <circle cx="260" cy="230" r="145" stroke="#A8BFA8" strokeWidth="1.2" />
            <circle cx="260" cy="230" r="102" fill="#EEF2EB" fillOpacity="0.6" stroke="#789B82" strokeWidth="1.1" />
            {/* Minimal friendly AI robot silhouette */}
            <path d="M260 154V176" stroke="#285943" strokeWidth="4" strokeLinecap="round" />
            <circle cx="260" cy="148" r="7" fill="#789B82" />
            <rect x="206" y="180" width="108" height="76" rx="30" fill="#285943" fillOpacity="0.14" stroke="#285943" strokeWidth="2.4" />
            <rect x="224" y="198" width="72" height="40" rx="16" fill="#285943" fillOpacity="0.22" />
            <rect x="240" y="210" width="11" height="14" rx="5.5" fill="#285943" fillOpacity="0.6" />
            <rect x="269" y="210" width="11" height="14" rx="5.5" fill="#285943" fillOpacity="0.6" />
            <path d="M248 229C253 233 267 233 272 229" stroke="#285943" strokeWidth="2.4" strokeLinecap="round" />
            {/* Speech bubble ring accents */}
            <rect x="96" y="128" width="64" height="36" rx="16" fill="#EEF2EB" stroke="#A8BFA8" strokeWidth="1.3" />
            <path d="M132 164L124 176L144 164" fill="#EEF2EB" stroke="#A8BFA8" strokeWidth="1.3" strokeLinejoin="round" />
            <line x1="112" y1="142" x2="144" y2="142" stroke="#789B82" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="112" y1="152" x2="132" y2="152" stroke="#A8BFA8" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="336" y="302" width="58" height="32" rx="14" fill="#EEF2EB" stroke="#A8BFA8" strokeWidth="1.3" />
            <circle cx="353" cy="318" r="3" fill="#789B82" />
            <circle cx="365" cy="318" r="3" fill="#285943" fillOpacity="0.55" />
            <circle cx="377" cy="318" r="3" fill="#A8BFA8" />
            {/* Subtle AI sparkles */}
            <path d="M148 294L152 305L163 309L152 313L148 324L144 313L133 309L144 305L148 294Z" fill="#789B82" fillOpacity="0.55" />
            <path d="M364 114L367 123L376 126L367 129L364 138L361 129L352 126L361 123L364 114Z" fill="#285943" fillOpacity="0.45" />
          </svg>

          {/* Left floating subtle chat bubbles & sparkles */}
          <svg
            className="db-float-slow absolute bottom-12 left-8 hidden h-56 w-56 opacity-[0.26] lg:block"
            viewBox="0 0 220 220"
            fill="none"
          >
            <circle cx="105" cy="115" r="78" stroke="#A8BFA8" strokeWidth="1.1" strokeDasharray="4 8" />
            <rect x="44" y="82" width="90" height="48" rx="20" fill="#EEF2EB" stroke="#789B82" strokeWidth="1.2" />
            <path d="M74 130L64 146L90 130" fill="#EEF2EB" stroke="#789B82" strokeWidth="1.2" strokeLinejoin="round" />
            <line x1="66" y1="100" x2="112" y2="100" stroke="#789B82" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="66" y1="112" x2="96" y2="112" stroke="#A8BFA8" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M160 54L163 63L172 66L163 69L160 78L157 69L148 66L157 63L160 54Z" fill="#285943" fillOpacity="0.5" />
          </svg>
        </>
      ) : (
        /* Clean, low-contrast subtle accents for dashboard & workspace */
        <svg
          className="absolute right-0 top-0 h-[420px] w-[420px] opacity-[0.11]"
          viewBox="0 0 420 420"
          fill="none"
        >
          <circle cx="340" cy="80" r="160" stroke="#789B82" strokeWidth="1" />
          <circle cx="340" cy="80" r="220" stroke="#A8BFA8" strokeWidth="0.9" strokeDasharray="5 8" />
          <path d="M210 56L213 65L222 68L213 71L210 80L207 71L198 68L207 65L210 56Z" fill="#285943" />
        </svg>
      )}
    </div>
  );
}
