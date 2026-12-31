import React, { useEffect, useRef, useState } from 'react';
import { Palette, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeSwitcher({ compact = false }) {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const current = themes.find((t) => t.id === theme) || themes[0];

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change theme"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFE6DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#26332C] transition hover:bg-[#EEF2EB]"
      >
        <span
          className="h-3 w-3 rounded-full border border-black/10"
          style={{ backgroundColor: current.swatches[0] }}
        />
        {!compact && <span className="hidden sm:inline">{current.label}</span>}
        <Palette className="h-3.5 w-3.5 text-[#789B82]" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Select theme"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[#DFE6DD] bg-white p-1.5 shadow-xl"
        >
          <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#68766C]">
            Color Theme
          </p>
          {themes.map((t) => {
            const active = t.id === theme;
            return (
              <button
                key={t.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setTheme(t.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                  active
                    ? 'bg-[#EEF2EB] text-[#285943]'
                    : 'text-[#26332C] hover:bg-[#F6F5EF]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-tight">{t.label}</p>
                  <p className="truncate text-[10px] text-[#68766C]">{t.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <div className="flex -space-x-1">
                    {t.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-3.5 w-3.5 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {active && <Check className="ml-0.5 h-3.5 w-3.5 text-[#285943]" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
