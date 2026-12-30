import { useState } from 'react';
import { Clock, Download, ExternalLink, Layers, Link2, Mail, MessageSquare, PhoneCall, PhoneForwarded, Sparkles, UserPlus, Zap } from 'lucide-react';
import { ApolloBatch, Lead, LeadSource, Profile } from '../types/crm';

interface LeadsViewProps {
  currentUser: Profile;
  profiles: Profile[];
  leads: Lead[];
  apolloBatches?: ApolloBatch[];
  initialTab?: 'all' | 'enriched';
  searchQuery: string;
  onSelectLead?: (lead: Lead) => void;
  onLogActivity: (lead: Lead) => void;
  onTriggerDialnexa?: (lead: Lead) => void;
  onStartCallQueue?: (leads: Lead[]) => void;
  onExportCsv?: (leads: Lead[]) => void;
  onEnrichSelected: (leadIds: string[]) => void;
  onAssignSelected: (leadIds: string[], repId: string) => void;
  onSubmitApolloLink: (url: string, country: string, industry: string) => void;
}

type SourceTab = 'all' | 'apollo_ampleleads' | 'enriched' | 'ai_bot' | 'website' | 'meta_ads';
type SmartView = 'all' | 'overdue' | 'lock_risk' | 'unassigned';

const SOURCE_BADGE: Record<LeadSource, { label: string; cls: string }> = {
  apollo_ampleleads: { label: 'Apollo / AmpleLeads', cls: 'bg-blue-50 text-blue-700 border border-blue-200/60' },
  ai_bot: { label: 'AI Bot', cls: 'bg-purple-50 text-purple-700 border border-purple-200/60' },
  meta_ads: { label: 'Meta Ads', cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200/60' },
  website: { label: 'Website SEO', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' },
};

export function LeadsView({
  currentUser,
  profiles,
  leads,
  apolloBatches = [],
  initialTab = 'all',
  searchQuery,
  onSelectLead,
  onLogActivity,
  onTriggerDialnexa,
  onStartCallQueue,
  onExportCsv,
  onEnrichSelected,
  onAssignSelected,
  onSubmitApolloLink,
}: LeadsViewProps) {
  const [tab, setTab] = useState<SourceTab>(initialTab === 'enriched' ? 'enriched' : 'all');
  const [smartView, setSmartView] = useState<SmartView>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [assignRepId, setAssignRepId] = useState('');
  const [apolloOpen, setApolloOpen] = useState(false);
  const [batchesOpen, setBatchesOpen] = useState(false);
  const [apolloUrl, setApolloUrl] = useState('');
  const [apolloCountry, setApolloCountry] = useState('');
  const [apolloIndustry, setApolloIndustry] = useState('');

  const reps = profiles.filter((p) => p.role === 'sales_rep');
  const isRep = currentUser.role === 'sales_rep';
  const canManage = currentUser.role === 'lead_gen_admin' || currentUser.role === 'manager';

  const isLockRisk = (l: Lead) => {
    if (!l.is_enriched || !l.assigned_to) return false;
    if (l.is_inactive) return true;
    const refTime = new Date(l.last_activity_at || l.enriched_at || l.assigned_at || l.created_at).getTime();
    const days = (Date.now() - refTime) / (1000 * 60 * 60 * 24);
    return days >= 5;
  };

  const visibleLeads = leads.filter((l) => {
    if (isRep && l.assigned_to !== currentUser.id) return false;
    if (tab === 'enriched' && !l.is_enriched) return false;
    if (tab !== 'all' && tab !== 'enriched' && l.source !== tab) return false;
    if (smartView === 'overdue' && !(l.next_followup_at && new Date(l.next_followup_at).getTime() < Date.now())) {
      return false;
    }
    if (smartView === 'lock_risk' && !isLockRisk(l)) return false;
    if (smartView === 'unassigned' && !(!l.assigned_to && l.is_enriched)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        l.full_name.toLowerCase().includes(q) ||
        (l.company_name || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const tabCounts: Record<SourceTab, number> = {
    all: leads.length,
    apollo_ampleleads: leads.filter((l) => l.source === 'apollo_ampleleads').length,
    enriched: leads.filter((l) => l.is_enriched).length,
    ai_bot: leads.filter((l) => l.source === 'ai_bot').length,
    website: leads.filter((l) => l.source === 'website').length,
    meta_ads: leads.filter((l) => l.source === 'meta_ads').length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {isRep ? 'My Leads & Daily Outreach Tracker' : 'Master Lead Base'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isRep
              ? 'Log calls, Email, WhatsApp, or LinkedIn outreach. Next Follow-Up Date + Comment required.'
              : 'Bifurcated by source: Apollo/AmpleLeads, Enriched (Prospeo/Lusha), AI Bot, Website, Meta Ads.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onStartCallQueue && visibleLeads.length > 0 && (
            <button
              onClick={() => onStartCallQueue(visibleLeads)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-xs transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5" /> Start Call Queue ({visibleLeads.length})
            </button>
          )}
          {onExportCsv && (
            <button
              onClick={() => onExportCsv(visibleLeads)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
          {canManage && (
            <>
              <button
                onClick={() => setBatchesOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <Layers className="w-3.5 h-3.5" /> Batches ({apolloBatches.length})
              </button>
              <button
                onClick={() => setApolloOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-xs transition-colors"
              >
                <Link2 className="w-4 h-4" />
                Submit Apollo Link
              </button>
            </>
          )}
        </div>
      </div>

      {batchesOpen && canManage && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="text-xs font-bold text-slate-900">Submitted Apollo / AmpleLeads Batches (24–48h)</div>
          {apolloBatches.length === 0 ? (
            <div className="text-xs text-slate-400">No Apollo batches submitted yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {apolloBatches.map((b) => {
                const ageHrs = (Date.now() - new Date(b.created_at).getTime()) / (1000 * 60 * 60);
                const isDelayed = b.status === 'delayed' || (b.status === 'processing' && ageHrs > 48);
                return (
                  <div key={b.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="truncate max-w-md">
                      <span className="font-semibold text-slate-800">{b.country || 'Global'}</span> •{' '}
                      <span className="text-slate-500">{b.apollo_url}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{b.lead_count} leads</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          isDelayed
                            ? 'bg-rose-100 text-rose-700'
                            : b.status === 'delivered'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {isDelayed ? 'Delayed >48h' : b.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Saved Smart Views */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
          Smart Views:
        </span>
        {[
          { id: 'all', label: 'All' },
          { id: 'overdue', label: 'Overdue Follow-Ups' },
          { id: 'lock_risk', label: 'Lock Risk (5–7d)' },
          ...(canManage ? [{ id: 'unassigned', label: 'Unassigned Enriched' }] : []),
        ].map((sv) => (
          <button
            key={sv.id}
            onClick={() => setSmartView(sv.id as SmartView)}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              smartView === sv.id
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {sv.label}
          </button>
        ))}
      </div>

      {apolloOpen && canManage && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!apolloUrl.trim()) return;
            onSubmitApolloLink(apolloUrl.trim(), apolloCountry.trim(), apolloIndustry.trim());
            setApolloUrl('');
            setApolloCountry('');
            setApolloIndustry('');
            setApolloOpen(false);
          }}
          className="bg-white border border-blue-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end shadow-xs"
        >
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Apollo Search URL</label>
            <input
              type="url"
              required
              value={apolloUrl}
              onChange={(e) => setApolloUrl(e.target.value)}
              placeholder="https://app.apollo.io/#/people?..."
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Country / Industry</label>
            <input
              type="text"
              value={apolloCountry}
              onChange={(e) => setApolloCountry(e.target.value)}
              placeholder="e.g. USA • SaaS"
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700"
          >
            Trigger n8n AmpleLeads (24–48h)
          </button>
        </form>
      )}

      {/* Source Tabs */}
      {!isRep && (
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Leads' },
            { id: 'apollo_ampleleads', label: 'Apollo Leads' },
            { id: 'enriched', label: 'Enriched Leads' },
            { id: 'ai_bot', label: 'AI Bot Leads' },
            { id: 'website', label: 'Website Leads' },
            { id: 'meta_ads', label: 'Meta Leads' },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as SourceTab)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tabCounts[t.id as SourceTab]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bulk Actions for Palki / Manager */}
      {canManage && selectedIds.length > 0 && (
        <div className="bg-blue-50/90 border border-blue-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-blue-900">
            {selectedIds.length} lead(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                onEnrichSelected(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-300 text-blue-700 text-xs font-semibold hover:bg-blue-100"
            >
              <Zap className="w-3.5 h-3.5" /> Enrich (Prospeo / Lusha)
            </button>
            <select
              value={assignRepId}
              onChange={(e) => setAssignRepId(e.target.value)}
              className="text-xs border border-blue-200 rounded-xl px-2.5 py-1.5 bg-white"
            >
              <option value="">Select Sales Rep...</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id} disabled={r.is_assignment_locked}>
                  {r.full_name} {r.is_assignment_locked ? '(LOCKED)' : `(${r.enrichment_health}% health)`}
                </option>
              ))}
            </select>
            <button
              disabled={!assignRepId}
              onClick={() => {
                if (!assignRepId) return;
                onAssignSelected(selectedIds, assignRepId);
                setSelectedIds([]);
                setAssignRepId('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-50"
            >
              <UserPlus className="w-3.5 h-3.5" /> Assign
            </button>
          </div>
        </div>
      )}

      {/* Leads Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {canManage && <th className="p-3.5 w-8" />}
                <th className="p-3.5">Lead / Company</th>
                <th className="p-3.5">Source</th>
                <th className="p-3.5">Enrichment</th>
                <th className="p-3.5">Assigned Rep</th>
                <th className="p-3.5">Calls / Last Outcome</th>
                <th className="p-3.5">Next Follow-Up</th>
                <th className="p-3.5 text-right">Outreach & Log</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {visibleLeads.map((lead) => {
                const badge = SOURCE_BADGE[lead.source];
                const rep = profiles.find((p) => p.id === lead.assigned_to);
                const initials = lead.full_name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <tr
                    key={lead.id}
                    onClick={() => onSelectLead?.(lead)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    {canManage && (
                      <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="rounded border-slate-300"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                        />
                      </td>
                    )}
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px] flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                            {lead.full_name}
                            {lead.is_inactive ? (
                              <span className="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold">
                                Inactive &gt;7d
                              </span>
                            ) : isLockRisk(lead) ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                                <Clock className="w-2.5 h-2.5" /> Locks Soon
                              </span>
                            ) : null}
                          </div>
                          <div className="text-slate-500">
                            {lead.job_title ? `${lead.job_title} • ` : ''}
                            {lead.company_name || '—'} ({lead.country || '—'})
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {lead.is_enriched ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold capitalize">
                          <Sparkles className="w-3.5 h-3.5" /> {lead.enrichment_provider || 'Enriched'}
                        </span>
                      ) : (
                        <span className="text-slate-400">Raw</span>
                      )}
                    </td>
                    <td className="p-3.5 font-medium text-slate-700">
                      {rep ? rep.full_name : <span className="text-slate-400 font-normal">Unassigned</span>}
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-800">{lead.call_count} calls</div>
                      <div className="text-slate-500 capitalize">
                        {(lead.last_outcome || lead.stage).replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {lead.next_followup_at ? new Date(lead.next_followup_at).toLocaleString() : '—'}
                    </td>
                    <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {lead.email && (
                          <a
                            href={`mailto:${lead.email}`}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                            title={`Email ${lead.email}`}
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {lead.phone && (
                          <a
                            href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-slate-200 text-emerald-600 hover:bg-emerald-50 transition-colors"
                            title={`WhatsApp ${lead.phone}`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {lead.linkedin_url && (
                          <a
                            href={lead.linkedin_url}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Open LinkedIn"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {lead.phone && onTriggerDialnexa && (
                          <button
                            onClick={() => onTriggerDialnexa(lead)}
                            className="p-1.5 rounded-lg border border-violet-200 text-violet-600 hover:bg-violet-50 transition-colors"
                            title="Trigger Dialnexa AI Call"
                          >
                            <PhoneForwarded className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => onLogActivity(lead)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors shadow-2xs"
                        >
                          <PhoneCall className="w-3 h-3" /> Log
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {visibleLeads.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-slate-400">
                    No leads match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
