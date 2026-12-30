import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';

export default function Layout() {
  const location = useLocation();
  const isChatScreen =
    location.pathname.includes('/requirements') ||
    location.pathname.includes('/features');
  const isWideScreen =
    location.pathname.includes('/documentation') ||
    location.pathname.includes('/demo') ||
    location.pathname.includes('/website');

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <Navbar />

      <main
        className={`mx-auto w-full flex-1 px-4 sm:px-6 lg:px-8 ${
          isChatScreen
            ? 'max-w-5xl py-5'
            : isWideScreen
            ? 'max-w-[1440px] py-6'
            : 'max-w-6xl py-8'
        }`}
      >
        <Outlet />
      </main>

      {!isChatScreen && (
        <footer className="border-t border-slate-200/70 px-6 py-4 text-center text-xs text-slate-400 dark:border-slate-800/80 dark:text-slate-500">
          <span className="font-medium text-slate-600 dark:text-slate-400">DevBrief</span>{' '}
          · Clear Requirements. Better Development. · Developer-only workspace
        </footer>
      )}
    </div>
  );
}
