import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Sun,
  Moon,
  Settings,
  LogOut,
  ChevronDown,
  MessageSquareText,
  Sparkles,
  MonitorPlay,
} from 'lucide-react';
import Logo from './Logo';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { theme, toggleTheme, profile, logout, activeProject } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initials = (profile?.name || 'D')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const pid = activeProject?.id;

  const screens = [
    {
      id: 's1',
      label: 'Screen 1 · Requirements',
      short: 'Requirements',
      icon: MessageSquareText,
      to: pid ? `/projects/${pid}/requirements` : '/requirements',
      active:
        location.pathname === '/requirements' ||
        location.pathname.includes('/requirements'),
    },
    {
      id: 's2',
      label: 'Screen 2 · Recommendations & Docs',
      short: 'Docs & Features',
      icon: Sparkles,
      to: pid ? `/projects/${pid}/features` : '/features',
      active:
        location.pathname === '/features' ||
        location.pathname.includes('/features'),
    },
    {
      id: 's3',
      label: 'Screen 3 · Demo & Website',
      short: 'Demo & Site',
      icon: MonitorPlay,
      to: pid ? `/projects/${pid}/documentation` : '/documentation',
      active:
        location.pathname === '/documentation' ||
        location.pathname.includes('/documentation') ||
        location.pathname.includes('/demo') ||
        location.pathname.includes('/website'),
    },
  ];

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: DevBrief Logo */}
        <Link to="/dashboard" className="shrink-0 focus:outline-none">
          <Logo />
        </Link>

        {/* Center: Always-Visible Three Main Screens */}
        <nav
          aria-label="Primary three-screen navigation"
          className="hidden items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-50/90 p-1 dark:border-slate-800 dark:bg-slate-800/60 md:flex"
        >
          {screens.map((screen) => {
            const Icon = screen.icon;
            return (
              <Link
                key={screen.id}
                to={screen.to}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  screen.active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{screen.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: My Projects, Theme Toggle, Developer Profile */}
        <div className="flex shrink-0 items-center gap-2">
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `hidden rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:inline-block ${
                isActive
                  ? 'bg-slate-100 text-[#0F172A] dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`
            }
          >
            My Projects
          </NavLink>

          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Developer Profile */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1 pl-1 pr-2 text-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
              aria-label="Developer profile menu"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0F172A] text-[10px] font-bold text-white dark:bg-[#2563EB]">
                {initials}
              </span>
              <span className="hidden max-w-[96px] truncate text-xs font-semibold text-slate-800 dark:text-slate-100 xl:inline">
                {profile?.name?.split(' ')[0] || 'Dev'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <div className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5 shadow-lg animate-fade-in">
                <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                  <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                    {profile?.name || 'Developer'}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {profile?.email || 'developer@devbrief.io'}
                  </div>
                </div>
                <Link
                  to="/projects"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 sm:hidden"
                >
                  My Projects
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Settings
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Secondary Bar so all 3 main screens are always visible */}
      <nav
        aria-label="Mobile screen navigation"
        className="flex gap-1 border-t border-slate-100 px-3 py-1.5 dark:border-slate-800 md:hidden"
      >
        {screens.map((screen) => (
          <Link
            key={screen.id}
            to={screen.to}
            className={`flex-1 truncate rounded-md px-2 py-1.5 text-center text-[11px] font-semibold transition-colors ${
              screen.active
                ? 'bg-[#2563EB] text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {screen.short}
          </Link>
        ))}
      </nav>
    </header>
  );
}
