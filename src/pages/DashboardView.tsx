import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  Gauge,
  IndianRupee,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { Lead, LeadActivity, PipelineDeal, Profile } from '../types/crm';

interface DashboardViewProps {
  currentUser: Profile;
  profiles: Profile[];
  leads: Lead[];
  activities: LeadActivity[];
  deals: PipelineDeal[];
  onNavigateToTeam: () => void;
  onNavigateToPipeline?: () => void;
}

export function DashboardView({
  currentUser,
  profiles,
  leads,
  activities,
  deals,
  onNavigateToTeam,
  onNavigateToPipeline,
}: DashboardViewProps) {
  const [repFilter, setRepFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');

  const isRep = currentUser.role === 'sales_rep';
  const isLeadGen = currentUser.role === 'lead_gen_admin';
  const isManager = currentUser.role === 'manager';

  const reps = profiles.filter((p) => p.role === 'sales_rep');
  const countries = Array.from(new Set(leads.map((l) => l.country).filter(Boolean))) as string[];

  // Strictly scope leads/deals for sales_rep (RBAC)
  const scopedLeads = isRep ? leads.filter((l) => l.assigned_to === currentUser.id) : leads;
  const scopedDeals = isRep ? deals.filter((d) => d.owner_id === currentUser.id) : deals;
  const scopedActivities = isRep ? activities.filter((a) => a.user_id === currentUser.id) : activities;

  const filteredLeads = scopedLeads.filter((l) => {
    if (!isRep && repFilter !== 'all' && l.assigned_to !== repFilter) return false;
    if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
    if (countryFilter !== 'all' && l.country !== countryFilter) return false;
    return true;
  });

  const totalLeads = filteredLeads.length;
  const enrichedLeads = filteredLeads.filter((l) => l.is_enriched).length;
  const activeLeads = filteredLeads.filter((l) => !l.is_inactive).length;
  const inactiveEnriched = filteredLeads.filter((l) => l.is_enriched && l.is_inactive).length;
  const unassignedEnriched = filteredLeads.filter((l) => l.is_enriched && !l.assigned_to).length;
  const meetingsCount = filteredLeads.filter((l) =>
    ['meeting_booked', 'pipeline', 'closed_won'].includes(l.stage)
  ).length;
  const overdueFollowups = filteredLeads.filter(
    (l) => l.next_followup_at && new Date(l.next_followup_at).getTime() < Date.now() && l.stage !== 'closed_lost'
  ).length;

  const openPipelineVal = scopedDeals
    .filter((d) => !['closed', 'not_closed'].includes(d.pipeline_stage))
    .reduce((sum, d) => sum + d.expected_revenue, 0);
  const wonRevenueVal = scopedDeals
    .filter((d) => d.pipeline_stage === 'closed')
    .reduce((sum, d) => sum + d.expected_revenue, 0);

  const lockedReps = reps.filter((r) => r.is_enrichment_locked || r.is_assignment_locked);
  const eligibleReps = reps.filter((r) => !r.is_assignment_locked).length;
  const avgHealth =
    reps.length > 0
      ? Math.round(reps.reduce((s, r) => s + r.enrichment_health, 0) / reps.length)
      : 100;

  const missingProposalDeals = scopedDeals.filter((d) => !d.frontend_link || !d.proposal_link);

  const funnelStages = [
    { label: 'LEADS', count: totalLeads, color: 'from-blue-600 to-blue-500', pct: 100 },
    {
      label: 'ENRICHED',
      count: enrichedLeads,
      color: 'from-indigo-600 to-blue-500',
      pct: totalLeads ? Math.max(24, (enrichedLeads / totalLeads) * 100) : 24,
    },
    {
      label: 'FUNNEL',
      count: filteredLeads.filter((l) => l.stage === 'funnel').length,
      color: 'from-violet-600 to-indigo-500',
      pct: 58,
    },
    { label: 'MEETINGS', count: meetingsCount, color: 'from-amber-500 to-orange-500', pct: 42 },
    {
      label: 'PIPELINE',
      count: filteredLeads.filter((l) => l.stage === 'pipeline').length,
      color: 'from-emerald-600 to-teal-500',
      pct: 32,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-400 mb-1">
            ScalePods Command Center
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Good morning, {currentUser.full_name.split(' ')[0]}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {isRep && 'Your personal outreach quota, follow-ups, enrichment health, and pipeline.'}
            {isLeadGen && 'Lead supply across 4 channels, Prospeo/Lusha enrichment efficiency, and rep capacity.'}
            {isManager && 'Team-wide lead sources, accountability locks, proposal SLAs, and revenue velocity.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onNavigateToPipeline && !isLeadGen && (
            <button
              onClick={onNavigateToPipeline}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              View Pipeline ({scopedDeals.length})
            </button>
          )}
          {isManager && (
            <button
              onClick={onNavigateToTeam}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition-colors"
            >
              Manage Locks ({lockedReps.length})
            </button>
          )}
        </div>
      </div>

      {/* Revenue Loop & Accountability Loop Banners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-white to-blue-50/50 border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[11px] font-bold text-blue-700 uppercase tracking-wider mb-3">
            <TrendingUp className="w-4 h-4" /> Revenue Loop
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700">
            {['Lead', 'Activity', 'Meeting', 'Pipeline'].map((step) => (
              <span key={step} className="inline-flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">{step}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </span>
            ))}
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              Revenue
            </span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-white to-orange-50/40 border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[11px] font-bold text-orange-600 uppercase tracking-wider mb-3">
            <Zap className="w-4 h-4" /> Accountability Loop (7d / 30% / 40%)
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700">
            {['Enrich', 'Work (7d)', 'Accountability'].map((step) => (
              <span key={step} className="inline-flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">{step}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </span>
            ))}
            <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
              Access Locked
            </span>
          </div>
        </div>
      </div>

      {/* Role-Scoped KPI Cards */}
      {isManager && (
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
          <KpiCard label="Total Leads" value={String(totalLeads)} sub="4 channels" icon={Users} accent="blue" />
          <KpiCard
            label="Enriched"
            value={String(enrichedLeads)}
            sub={`${totalLeads ? Math.round((enrichedLeads / totalLeads) * 100) : 0}% of total`}
            icon={Zap}
            accent="indigo"
          />
          <KpiCard label="Active Leads" value={String(activeLeads)} sub="Within 7 days" icon={TrendingUp} accent="emerald" />
          <KpiCard label="Meetings" value={String(meetingsCount)} sub="Booked / Funnel+" icon={Calendar} accent="amber" />
          <KpiCard
            label="Open Pipeline"
            value={`₹${(openPipelineVal / 100000).toFixed(1)}L`}
            sub={`${scopedDeals.length} deals`}
            icon={TrendingUp}
            accent="blue"
          />
          <KpiCard
            label="Revenue"
            value={`₹${(wonRevenueVal / 100000).toFixed(1)}L`}
            sub="Closed won"
            icon={IndianRupee}
            accent="emerald"
          />
          <KpiCard
            label="Proposal SLA"
            value={String(missingProposalDeals.length)}
            sub="Missing assets"
            icon={Clock}
            accent={missingProposalDeals.length > 0 ? 'amber' : 'emerald'}
          />
          <KpiCard
            label="Enrich Health"
            value={`${avgHealth}%`}
            sub={`${lockedReps.length} rep locked`}
            icon={AlertTriangle}
            accent={lockedReps.length > 0 ? 'amber' : 'emerald'}
            highlight={lockedReps.length > 0}
          />
        </div>
      )}

      {isLeadGen && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <KpiCard label="Total Master Leads" value={String(totalLeads)} sub="All 4 channels" icon={Users} accent="blue" />
          <KpiCard
            label="Enriched Leads"
            value={String(enrichedLeads)}
            sub="Prospeo / Lusha"
            icon={Zap}
            accent="indigo"
          />
          <KpiCard
            label="Wasted Enriched"
            value={`${enrichedLeads ? Math.round((inactiveEnriched / enrichedLeads) * 100) : 0}%`}
            sub={`${inactiveEnriched} inactive >7d`}
            icon={AlertTriangle}
            accent={inactiveEnriched > 0 ? 'amber' : 'emerald'}
          />
          <KpiCard
            label="Unassigned Queue"
            value={String(unassignedEnriched)}
            sub="Ready to assign"
            icon={Clock}
            accent="blue"
          />
          <KpiCard
            label="Eligible Reps"
            value={`${eligibleReps}/${reps.length}`}
            sub="Unlocked capacity"
            icon={UserCheck}
            accent="emerald"
          />
          <KpiCard
            label="Apollo / AI Bot"
            value={`${leads.filter((l) => l.source === 'apollo_ampleleads').length} / ${leads.filter((l) => l.source === 'ai_bot').length}`}
            sub="Top channels"
            icon={TrendingUp}
            accent="slate"
          />
        </div>
      )}

      {isRep && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <KpiCard label="My Assigned" value={String(totalLeads)} sub="Active queue" icon={Users} accent="blue" />
          <KpiCard
            label="Touches Logged"
            value={String(scopedActivities.length)}
            sub="Calls / WA / Email"
            icon={PhoneCall}
            accent="indigo"
          />
          <KpiCard
            label="Overdue Follow-Ups"
            value={String(overdueFollowups)}
            sub="Needs action"
            icon={Clock}
            accent={overdueFollowups > 0 ? 'amber' : 'emerald'}
            highlight={overdueFollowups > 0}
          />
          <KpiCard
            label="My Conversion"
            value={`${currentUser.current_conversion_rate}%`}
            sub={`Target: ${currentUser.conversion_target}%`}
            icon={Gauge}
            accent={currentUser.current_conversion_rate >= currentUser.conversion_target ? 'emerald' : 'amber'}
          />
          <KpiCard
            label="My Health"
            value={`${currentUser.enrichment_health}%`}
            sub={currentUser.is_assignment_locked ? 'LOCKED' : 'Healthy (<40% locks)'}
            icon={AlertTriangle}
            accent={currentUser.enrichment_health < 40 ? 'amber' : 'emerald'}
            highlight={currentUser.enrichment_health < 40}
          />
          <KpiCard
            label="My Pipeline"
            value={`₹${(openPipelineVal / 100000).toFixed(1)}L`}
            sub={`${scopedDeals.length} active deal(s)`}
            icon={IndianRupee}
            accent="emerald"
          />
        </div>
      )}

      {/* AI Sales Manager + Sales Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 text-sm">AI Sales Manager</h2>
              <p className="text-xs text-slate-500">
                {isRep ? 'Personal lock risk & follow-up alerts' : 'Live accountability & proposal nudge insights'}
              </p>
            </div>
          </div>

          {!isRep &&
            lockedReps.map((rep) => (
              <div key={rep.id} className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-amber-950 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  {rep.full_name} is auto-locked (Health: {rep.enrichment_health}%, Conv: {rep.current_conversion_rate}%)
                </div>
                <p className="text-amber-800 leading-relaxed">
                  Inactive enriched leads exceeded 30% or conversion fell below {rep.conversion_target}%.
                </p>
                {isManager && (
                  <button
                    onClick={onNavigateToTeam}
                    className="text-blue-700 font-semibold hover:underline pt-0.5 inline-flex items-center gap-1"
                  >
                    Review & Override Lock <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}

          {isRep && inactiveEnriched > 0 && (
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3.5 text-xs space-y-1">
              <div className="font-semibold text-amber-950">
                {inactiveEnriched} enriched lead(s) flagged inactive (&gt;7 days)
              </div>
              <p className="text-amber-800">Log a call or follow-up immediately to protect your enrichment health.</p>
            </div>
          )}

          {!isLeadGen && missingProposalDeals.length > 0 && (
            <div className="bg-blue-50/80 border border-blue-200/80 rounded-xl p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-blue-950">
                Proposal Nudge Bot: {missingProposalDeals.length} Pipeline deal(s) missing assets
              </div>
              <p className="text-blue-800 leading-relaxed">
                Every Pipeline client requires both a <strong>Frontend Link</strong> and a{' '}
                <strong>Proposal Link</strong> finalized by Adnan.
              </p>
              {onNavigateToPipeline && (
                <button
                  onClick={onNavigateToPipeline}
                  className="text-blue-700 font-semibold hover:underline pt-0.5 inline-flex items-center gap-1"
                >
                  Open Pipeline Deals <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {isLeadGen && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-xs space-y-1">
              <div className="font-semibold text-slate-900">
                {unassignedEnriched} enriched lead(s) ready for assignment
              </div>
              <p className="text-slate-600">
                {eligibleReps} of {reps.length} sales reps are unlocked and eligible to receive leads.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-semibold text-slate-900 text-sm">
                {isRep ? 'My Sales Funnel' : 'Sales Funnel'}
              </h2>
              <p className="text-xs text-slate-500">Lead → Enriched → Funnel → Meetings → Pipeline</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {!isRep && (
                <select
                  value={repFilter}
                  onChange={(e) => setRepFilter(e.target.value)}
                  className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 hover:bg-white transition-colors"
                >
                  <option value="all">All Reps</option>
                  {reps.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.full_name}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 hover:bg-white transition-colors"
              >
                <option value="all">All Sources</option>
                <option value="apollo_ampleleads">Apollo / AmpleLeads</option>
                <option value="ai_bot">AI Bot</option>
                <option value="meta_ads">Meta Ads</option>
                <option value="website">Website SEO</option>
              </select>
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 hover:bg-white transition-colors"
              >
                <option value="all">All Countries</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3.5">
            {funnelStages.map((row, idx) => {
              const prevCount = idx > 0 ? funnelStages[idx - 1].count : row.count;
              const convPct = prevCount > 0 ? Math.round((row.count / prevCount) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{row.label}</span>
                    <span className="flex items-center gap-2">
                      {idx > 0 && (
                        <span className="text-[10px] font-semibold text-slate-400">
                          {convPct}% conv.
                        </span>
                      )}
                      <span className="font-bold text-slate-900">{row.count}</span>
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${row.pct}%` }}
                      className={`h-full bg-gradient-to-r ${row.color} rounded-full transition-all duration-300`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7-Day Outreach Trend */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-slate-900 text-sm">7-Day Outreach &amp; Follow-Up Volume</h2>
            <p className="text-xs text-slate-500">Daily calls, WhatsApp, Email, and LinkedIn touches</p>
          </div>
          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
            {scopedActivities.length} total logged
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-28 pt-2">
          {[
            { day: 'Mon', val: 42 },
            { day: 'Tue', val: 68 },
            { day: 'Wed', val: 55 },
            { day: 'Thu', val: 84 },
            { day: 'Fri', val: 72 },
            { day: 'Sat', val: 35 },
            { day: 'Sun', val: Math.max(20, Math.min(100, scopedActivities.length * 18)) },
          ].map((b) => (
            <div key={b.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
              <div
                style={{ height: `${b.val}%` }}
                className="w-full max-w-[36px] bg-gradient-to-t from-blue-600 to-indigo-400 rounded-t-lg transition-all"
                title={`${b.day}: ${b.val}%`}
              />
              <span className="text-[11px] font-medium text-slate-500">{b.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const ACCENT_MAP = {
  blue: 'bg-blue-50 text-blue-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  slate: 'bg-slate-100 text-slate-600',
};

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
  highlight = false,
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof Users;
  accent: keyof typeof ACCENT_MAP;
  highlight?: boolean;
}) {
  return (
    <div
      className={`bg-white rounded-2xl border p-3.5 shadow-xs hover:shadow-sm transition-all ${
        highlight ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200/80'
      }`}
    >
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
        <span className={`p-1.5 rounded-lg ${ACCENT_MAP[accent]}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="text-xl font-bold tracking-tight text-slate-900">{value}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{sub}</div>
    </div>
  );
}
