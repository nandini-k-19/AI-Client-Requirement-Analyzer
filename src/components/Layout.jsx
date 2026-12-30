import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Show compact workspace sidebar inside project workflow screens;
  // keep top-level hub pages (Dashboard, My Projects, New Project, Settings) ultra clean.
  const isWorkspaceRoute =
    location.pathname.includes('/requirements') ||
    location.pathname.includes('/features') ||
    location.pathname.includes('/documentation') ||
    location.pathname.includes('/demo');

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <Navbar
        showSidebarToggle={isWorkspaceRoute}
        onOpenMenu={() => setMobileOpen(true)}
      />

      <div className="flex flex-1">
        {isWorkspaceRoute && (
          <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main
            className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 lg:px-8 ${
              isWorkspaceRoute ? 'max-w-[1400px]' : 'max-w-6xl'
            }`}
          >
            <Outlet />
          </main>

          <footer className="border-t border-slate-200/70 px-6 py-4 text-center text-xs text-slate-400 dark:border-slate-800/80 dark:text-slate-500">
            <span className="font-medium text-slate-600 dark:text-slate-400">DevBrief</span>{' '}
            · Clear Requirements. Better Development. · Developer-only workspace
          </footer>
        </div>
      </div>
    </div>
  );
}
