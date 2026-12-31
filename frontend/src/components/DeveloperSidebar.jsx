import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Globe,
  Clock,
  History,
  FolderOpen,
  Plug,
  Info,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import DevBriefLogo, { DevBriefBotAvatar } from './DevBriefLogo';
import AccountMenu from './AccountMenu';

export const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'build', label: 'Build Website', icon: PlusCircle },
  { id: 'websites', label: 'My Websites', icon: Globe },
  { id: 'recent', label: 'Recent Projects', icon: Clock },
  { id: 'history', label: 'History', icon: History },
  { id: 'library', label: 'Library', icon: FolderOpen },
  { id: 'connectors', label: 'Tools & Connectors', icon: Plug },
  { id: 'about', label: 'About the Tool', icon: Info },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

export default function DeveloperSidebar({
  active,
  onSelect,
  onLogout,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  user,
  userName,
  projects = [],
  activeProjectId = null,
}) {
  const effectiveUser = user || (userName ? { name: userName, plan: 'Free' } : null);

  const handlePick = (id) => {
    onSelect(id);
    if (onCloseMobile) onCloseMobile();
  };

  const recentItems = [...(projects || [])]
    .sort((a, b) => {
      const ta = new Date(a.updated_at || a.created_at || 0).getTime();
      const tb = new Date(b.updated_at || b.created_at || 0).getTime();
      return tb - ta;
    })
    .slice(0, 6);

  const navContent = (
    <div className="flex h-full flex-col border-r border-[#DFE6DD] bg-white">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#DFE6DD] px-4">
        <button
          type="button"
          onClick={() => handlePick('dashboard')}
          className="overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82] rounded-lg"
        >
          {collapsed ? <DevBriefBotAvatar size="sm" /> : <DevBriefLogo size="sm" />}
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-lg p-1.5 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943] lg:inline-flex"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-[#68766C] hover:bg-[#EEF2EB] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable workspace navigation + Projects + Recents */}
      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82] ${
                  isActive
                    ? 'bg-[#285943] text-white shadow-soft'
                    : 'text-[#26332C] hover:bg-[#EEF2EB] hover:text-[#285943]'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#EEF2EB]' : 'text-[#789B82]'}`} strokeWidth={1.75} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Projects section */}
        {!collapsed && (
          <div className="mt-6 border-t border-[#DFE6DD] pt-4">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#68766C]">
              Projects
            </p>
            {projects.length === 0 ? (
              <p className="mt-2 px-3 text-xs text-[#68766C]/80">No projects</p>
            ) : (
              <ul className="mt-1.5 space-y-0.5">
                {projects.slice(0, 6).map((p) => {
                  const isProjActive = String(activeProjectId) === String(p.id);
                  return (
                    <li key={`proj-${p.id}`}>
                      <Link
                        to={`/projects/${p.id}`}
                        onClick={() => onCloseMobile && onCloseMobile()}
                        className={`block truncate rounded-lg px-3 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82] ${
                          isProjActive
                            ? 'bg-[#EEF2EB] font-semibold text-[#285943]'
                            : 'text-[#26332C] hover:bg-[#F6F5EF]'
                        }`}
                        title={p.title}
                      >
                        {p.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Recents section (newest first, truncated, active highlighted) */}
        {!collapsed && (
          <div className="mt-5 border-t border-[#DFE6DD] pt-4">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#68766C]">
              Recents
            </p>
            {recentItems.length === 0 ? (
              <p className="mt-2 px-3 text-xs text-[#68766C]/80">No recent items</p>
            ) : (
              <ul className="mt-1.5 space-y-0.5">
                {recentItems.map((r, idx) => {
                  const isCurrent =
                    activeProjectId != null
                      ? String(activeProjectId) === String(r.id)
                      : active === 'dashboard' && idx === 0;
                  return (
                    <li key={`rec-${r.id}`}>
                      <Link
                        to={`/projects/${r.id}`}
                        onClick={() => onCloseMobile && onCloseMobile()}
                        className={`block truncate rounded-lg px-3 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#789B82] ${
                          isCurrent
                            ? 'bg-[#EEF2EB] font-semibold text-[#285943]'
                            : 'text-[#68766C] hover:bg-[#F6F5EF] hover:text-[#26332C]'
                        }`}
                        title={r.title}
                      >
                        {r.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </nav>

      {/* Fixed bottom user card + popup menu */}
      <div className="shrink-0 border-t border-[#DFE6DD] p-3">
        <AccountMenu
          user={effectiveUser}
          collapsed={collapsed}
          onLogout={onLogout}
          onNavigate={onCloseMobile}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[85vw]">{navContent}</div>
          <div className="flex-1 bg-[#26332C]/40 backdrop-blur-[1px]" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
