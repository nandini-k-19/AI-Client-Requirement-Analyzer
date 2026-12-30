import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  SearchCheck,
  Sparkles,
  FileText,
  MonitorPlay,
  Settings,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Sidebar({ mobileOpen, onClose }) {
  const { activeProject } = useApp();
  const projectId = activeProject?.id;

  const navGroups = [
    {
      label: 'Workflow',
      items: [
        {
          to: projectId ? `/projects/${projectId}` : '/projects',
          icon: LayoutDashboard,
          label: 'Overview',
          end: true,
        },
        {
          to: projectId ? `/projects/${projectId}/requirements` : '/requirements',
          icon: SearchCheck,
          label: 'Requirements',
          step: '1',
        },
        {
          to: projectId ? `/projects/${projectId}/features` : '/features',
          icon: Sparkles,
          label: 'Features',
          step: '2',
        },
        {
          to: projectId ? `/projects/${projectId}/documentation` : '/documentation',
          icon: FileText,
          label: 'Docs & Demo',
          step: '3',
        },
        {
          to: projectId ? `/projects/${projectId}/demo` : '/demo-preview',
          icon: MonitorPlay,
          label: 'Demo Studio',
        },
      ],
    },
    {
      label: 'Workspace',
      items: [
        { to: '/projects', icon: FolderKanban, label: 'My Projects' },
        { to: '/settings', icon: Settings, label: 'Settings' },
      ],
    },
  ];

  const content = (
    <div className="flex h-full flex-col border-r border-slate-200/90 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800 lg:hidden">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Project Menu
        </span>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Back link + active project context */}
      <div className="p-3.5">
        <Link
          to="/dashboard"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>

        {activeProject && (
          <div className="mt-3 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
              {activeProject.name}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {activeProject.category}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-400'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive
                                ? 'text-[#2563EB] dark:text-blue-400'
                                : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.step && (
                          <span
                            className={`ml-2 flex h-4.5 w-4.5 items-center justify-center rounded text-[10px] font-semibold ${
                              isActive
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {item.step}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[228px] shrink-0 lg:block">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{content}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={onClose}
          />
          <aside className="relative z-10 h-full w-[256px] max-w-[85vw] shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
