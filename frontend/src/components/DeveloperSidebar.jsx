import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Globe,
  Clock,
  History,
  FolderOpen,
  Plug,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import DevBriefLogo, { DevBriefBotAvatar } from './DevBriefLogo';

export const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'build', label: 'Build Website', icon: PlusCircle },
  { id: 'websites', label: 'My Websites', icon: Globe },
  { id: 'recent', label: 'Recent Projects', icon: Clock },
  { id: 'history', label: 'History', icon: History },
  { id: 'library', label: 'Library', icon: FolderOpen },
  { id: 'connectors', label: 'Tools & Connectors', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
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
  userName,
}) {
  const handlePick = (id) => {
    onSelect(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col border-r border-[#DFE6DD] bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-[#DFE6DD] px-4">
        <button type="button" onClick={() => handlePick('dashboard')} className="overflow-hidden text-left">
          {collapsed ? (
            <DevBriefBotAvatar size="sm" />
          ) : (
            <DevBriefLogo size="sm" />
          )}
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

      {/* Navigation items */}
      <nav aria-label="Developer navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePick(item.id)}
              title={collapsed ? item.label : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                isActive
                  ? 'bg-[#285943] text-white shadow-soft'
                  : 'text-[#26332C] hover:bg-[#EEF2EB] hover:text-[#285943]'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#EEF2EB]' : 'text-[#789B82]'}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="border-t border-[#DFE6DD] p-3">
        {!collapsed && userName && (
          <div className="mb-2 rounded-xl bg-[#EEF2EB] px-3 py-2">
            <p className="truncate text-xs font-bold text-[#26332C]">{userName}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#285943]">
              Developer Account
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-[#68766C] transition hover:bg-rose-50 hover:text-rose-700 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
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
          <div className="w-64 max-w-[82vw]">{navContent}</div>
          <div className="flex-1 bg-[#26332C]/40 backdrop-blur-[1px]" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
