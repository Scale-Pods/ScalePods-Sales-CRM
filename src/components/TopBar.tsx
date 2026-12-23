import { useState } from 'react';
import { Bell, ChevronDown, Lock, LogOut, Menu, Search } from 'lucide-react';
import { NavSection, Profile } from '../types/crm';

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  targetSection: NavSection;
}

interface TopBarProps {
  profiles: Profile[];
  currentUser: Profile;
  isDemoMode: boolean;
  onSwitchUser: (profile: Profile) => void;
  onSignOut: () => void;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
  notifications: AppNotification[];
  onNavigate: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  repCount: number;
}

const ROLE_BADGE: Record<Profile['role'], { label: string; dot: string; cls: string }> = {
  manager: { label: 'Manager View', dot: 'bg-blue-600', cls: 'bg-blue-50 text-blue-700 border-blue-200/70' },
  lead_gen_admin: { label: 'Lead Gen Admin', dot: 'bg-purple-600', cls: 'bg-purple-50 text-purple-700 border-purple-200/70' },
  sales_rep: { label: 'Sales Rep View', dot: 'bg-emerald-600', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/70' },
};

export function TopBar({
  profiles,
  currentUser,
  isDemoMode,
  onSwitchUser,
  onSignOut,
  onOpenMobileMenu,
  onOpenCommandPalette,
  notifications,
  onNavigate,
  searchQuery,
  onSearchChange,
  repCount,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);

  const initials = currentUser.full_name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const badge = ROLE_BADGE[currentUser.role];

  return (
    <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="text-xs hidden sm:block">
          <div className="font-semibold text-slate-900">ScalePods</div>
          <div className="text-slate-400">{repCount} Sales Reps</div>
        </div>

        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${badge.cls}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>

          {isDemoMode && (
            <div className="relative hidden md:block">
              <select
                value={currentUser.id}
                onChange={(e) => {
                  const found = profiles.find((p) => p.id === e.target.value);
                  if (found) onSwitchUser(found);
                }}
                className="appearance-none text-xs font-medium border border-slate-200 rounded-lg pl-2.5 pr-7 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                title="Switch Demo Role"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({ROLE_BADGE[p.role].label})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>

        {currentUser.is_assignment_locked && (
          <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
            <Lock className="w-3 h-3" /> Locked ({currentUser.enrichment_health}%)
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onOpenCommandPalette}
          className="inline-flex items-center gap-2.5 px-3.5 py-1.5 text-xs text-slate-500 bg-slate-100/80 hover:bg-slate-200/70 border border-slate-200/80 rounded-xl transition-colors"
          title="Open Command Palette (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline">Search or jump to...</span>
          <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-slate-200 rounded text-slate-500">
            Ctrl K
          </kbd>
        </button>

        <div className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white absolute top-1.5 right-1.5" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Alerts &amp; Nudges</span>
                <span className="text-[11px] font-semibold text-slate-400">{notifications.length}</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400 text-center">All caught up!</div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        onNavigate(n.targetSection);
                        setNotifOpen(false);
                      }}
                      className="w-full text-left p-3.5 hover:bg-slate-50 transition-colors space-y-0.5"
                    >
                      <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                      <div className="text-[11px] text-slate-500">{n.detail}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-xs font-semibold flex items-center justify-center">
            {initials}
          </div>
          <div className="text-xs leading-tight hidden md:block">
            <div className="font-semibold text-slate-900">{currentUser.full_name}</div>
            <div className="text-slate-400 capitalize">{currentUser.role.replace(/_/g, ' ')}</div>
          </div>
          <button
            onClick={onSignOut}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
