import {
  Activity,
  BarChart3,
  Calendar,
  IndianRupee,
  Kanban,
  LayoutDashboard,
  Plug,
  Settings,
  Sparkles,
  Target,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { NavSection, UserRole } from '../types/crm';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  role: UserRole;
  isDemoMode: boolean;
  pipelineCount?: number;
  lockedCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    roles: UserRole[];
  }>;
}> = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['manager', 'lead_gen_admin', 'sales_rep'] },
      { id: 'leads', label: 'Leads', icon: Users, roles: ['manager', 'lead_gen_admin', 'sales_rep'] },
      { id: 'enriched_leads', label: 'Enriched Leads', icon: Zap, roles: ['manager', 'lead_gen_admin'] },
    ],
  },
  {
    title: 'Sales Execution',
    items: [
      { id: 'activities', label: 'Activities', icon: Activity, roles: ['manager', 'sales_rep'] },
      { id: 'meetings', label: 'Funnel & Meetings', icon: Calendar, roles: ['manager', 'sales_rep'] },
      { id: 'pipeline', label: 'Pipeline', icon: Kanban, roles: ['manager', 'sales_rep'] },
      { id: 'revenue', label: 'Revenue', icon: IndianRupee, roles: ['manager'] },
    ],
  },
  {
    title: 'Governance',
    items: [
      { id: 'targets_kra', label: 'Targets & KRA', icon: Target, roles: ['manager', 'sales_rep'] },
      { id: 'team', label: 'Team & Locks', icon: UserCheck, roles: ['manager', 'lead_gen_admin'] },
      { id: 'reports', label: 'Reports', icon: BarChart3, roles: ['manager'] },
      { id: 'integrations', label: 'Integrations', icon: Plug, roles: ['manager', 'lead_gen_admin'] },
      { id: 'settings', label: 'Settings', icon: Settings, roles: ['manager'] },
    ],
  },
];

export function Sidebar({
  activeSection,
  onSelect,
  role,
  isDemoMode,
  pipelineCount = 0,
  lockedCount = 0,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <aside className="w-64 shrink-0 bg-[#0B1120] text-slate-300 border-r border-slate-800/80 flex flex-col justify-between h-full">
      <div className="overflow-y-auto">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white tracking-tight leading-tight">ScalePods</div>
              <div className="text-[11px] font-medium text-slate-400">Enterprise Sales OS</div>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visible = group.items.filter((i) => i.roles.includes(role));
            if (visible.length === 0) return null;
            return (
              <div key={group.title}>
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.title}
                </div>
                <nav className="space-y-0.5">
                  {visible.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const badge =
                      item.id === 'pipeline' && pipelineCount > 0
                        ? pipelineCount
                        : item.id === 'team' && lockedCount > 0
                        ? lockedCount
                        : null;

                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onSelect(item.id);
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                          active
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                            : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                          <span>{item.label}</span>
                        </span>
                        {badge !== null && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                              item.id === 'team'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : active
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-800/80 bg-slate-900/60">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-400">v1.0 • {isDemoMode ? 'Demo Mode' : 'Live Supabase'}</span>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              isDemoMode
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isDemoMode ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            {isDemoMode ? 'Demo' : 'Live'}
          </span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block sticky top-0 h-screen">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40 backdrop-blur-[1px]">
          <div className="h-full">{content}</div>
          <div className="flex-1" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
