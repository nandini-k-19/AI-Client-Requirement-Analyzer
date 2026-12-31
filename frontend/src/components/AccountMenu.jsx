import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Palette,
  User,
  Settings,
  HelpCircle,
  LogOut,
  ChevronRight,
  LifeBuoy,
  Flag,
  Keyboard,
} from 'lucide-react';

export function getInitials(name) {
  const clean = String(name || '').trim();
  if (!clean) return 'U';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AccountMenu({
  user,
  collapsed = false,
  onLogout,
  onNavigate,
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const displayName = user?.name?.trim() || 'User';
  const planName = user?.plan || 'Free';
  const initials = getInitials(displayName);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setHelpOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        setHelpOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const items = Array.from(
        containerRef.current?.querySelectorAll('[role="menuitem"]') || []
      );
      if (items.length === 0) return;
      e.preventDefault();
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'Home') {
        items[0].focus();
      } else if (e.key === 'End') {
        items[items.length - 1].focus();
      } else if (e.key === 'ArrowDown') {
        items[(idx + 1) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        items[(idx - 1 + items.length) % items.length].focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const go = (path) => {
    setOpen(false);
    setHelpOpen(false);
    if (onNavigate) onNavigate();
    navigate(path);
  };

  const handleLogout = () => {
    setOpen(false);
    setHelpOpen(false);
    if (onNavigate) onNavigate();
    if (onLogout) onLogout();
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Popup menu (opens above the user card, constrained to viewport on mobile) */}
      {open && (
        <div
          role="menu"
          aria-label="User account menu"
          className={`absolute bottom-full z-50 mb-2 w-64 max-w-[calc(100vw-2rem)] rounded-[16px] border border-[#DFE6DD] bg-white p-1.5 shadow-[0_14px_40px_-8px_rgba(0,0,0,0.18)] ${
            collapsed ? 'left-0' : 'left-0 right-0 w-auto min-w-[232px]'
          }`}
        >
          {/* 1. Header */}
          <button
            type="button"
            role="menuitem"
            onClick={() => go('/profile')}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-[#F6F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: '#E06D53' }}
              aria-hidden="true"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#26332C]">{displayName}</p>
              <p className="truncate text-[11px] text-[#68766C]">{planName}</p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#68766C]" strokeWidth={1.75} />
          </button>

          {/* 2. Divider */}
          <div className="my-1.5 border-t border-[#DFE6DD]" role="separator" />

          {/* 3. Upgrade plan */}
          <button
            type="button"
            role="menuitem"
            onClick={() => go('/upgrade')}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#26332C] transition hover:bg-[#F6F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-[#68766C]" strokeWidth={1.75} />
            <span>Upgrade plan</span>
          </button>

          {/* 4. Personalization */}
          <button
            type="button"
            role="menuitem"
            onClick={() => go('/personalization')}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#26332C] transition hover:bg-[#F6F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            <Palette className="h-4 w-4 shrink-0 text-[#68766C]" strokeWidth={1.75} />
            <span>Personalization</span>
          </button>

          {/* 5. Profile */}
          <button
            type="button"
            role="menuitem"
            onClick={() => go('/profile')}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#26332C] transition hover:bg-[#F6F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            <User className="h-4 w-4 shrink-0 text-[#68766C]" strokeWidth={1.75} />
            <span>Profile</span>
          </button>

          {/* 6. Settings */}
          <button
            type="button"
            role="menuitem"
            onClick={() => go('/settings')}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#26332C] transition hover:bg-[#F6F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            <Settings className="h-4 w-4 shrink-0 text-[#68766C]" strokeWidth={1.75} />
            <span>Settings</span>
          </button>

          {/* 7. Divider */}
          <div className="my-1.5 border-t border-[#DFE6DD]" role="separator" />

          {/* 8. Help (expandable submenu for reliable desktop & mobile reach) */}
          <div>
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[#26332C] transition hover:bg-[#F6F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
            >
              <span className="flex items-center gap-2.5">
                <HelpCircle className="h-4 w-4 shrink-0 text-[#68766C]" strokeWidth={1.75} />
                <span>Help</span>
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 shrink-0 text-[#68766C] transition-transform ${
                  helpOpen ? 'rotate-90' : ''
                }`}
                strokeWidth={1.75}
              />
            </button>

            {helpOpen && (
              <div
                role="menu"
                aria-label="Help submenu"
                className="mt-1 space-y-0.5 rounded-xl border border-[#DFE6DD] bg-[#F6F5EF]/80 p-1 pl-2"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => go('/help')}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#26332C] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
                >
                  <LifeBuoy className="h-3.5 w-3.5 shrink-0 text-[#68766C]" strokeWidth={1.75} />
                  <span>Help center</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => go('/help/report')}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#26332C] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0 text-[#68766C]" strokeWidth={1.75} />
                  <span>Report a problem</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => go('/help/shortcuts')}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#26332C] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
                >
                  <Keyboard className="h-3.5 w-3.5 shrink-0 text-[#68766C]" strokeWidth={1.75} />
                  <span>Keyboard shortcuts</span>
                </button>
              </div>
            )}
          </div>

          {/* 9. Log out */}
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Log out</span>
          </button>
        </div>
      )}

      {/* Fixed bottom user card */}
      {collapsed ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Open account menu for ${displayName}`}
          title={`${displayName} · ${planName}`}
          className="mx-auto flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          style={{ backgroundColor: '#E06D53' }}
        >
          {initials}
        </button>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl border border-[#DFE6DD] bg-[#F6F5EF]/75 p-2">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Open account menu for ${displayName}`}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 text-left transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: '#E06D53' }}
              aria-hidden="true"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#26332C]">{displayName}</p>
              <p className="truncate text-[11px] text-[#68766C]">{planName}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => go('/upgrade')}
            className="shrink-0 rounded-full border border-[#DFE6DD] bg-white px-3 py-1 text-[11px] font-semibold text-[#26332C] shadow-xs transition hover:bg-[#EEF2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82]"
          >
            Upgrade
          </button>
        </div>
      )}
    </div>
  );
}
