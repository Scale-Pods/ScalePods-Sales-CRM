import { Lock, Unlock } from 'lucide-react';
import { Lead, LeadSource, PipelineDeal, Profile } from '../types/crm';

const SOURCES: Array<{ id: LeadSource; label: string }> = [
  { id: 'apollo_ampleleads', label: 'Apollo / AmpleLeads' },
  { id: 'ai_bot', label: 'AI Bot (Voice / Email / WA)' },
  { id: 'meta_ads', label: 'Meta Lead Ads' },
  { id: 'website', label: 'Website SEO Forms' },
];

export function RevenueView({ leads, deals }: { leads: Lead[]; deals: PipelineDeal[] }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Source-to-Revenue Attribution</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manager-only breakdown of which lead channels convert into meetings, open pipeline, and closed revenue.
        </p>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
              <th className="p-3.5">Lead Channel</th>
              <th className="p-3.5">Total Leads</th>
              <th className="p-3.5">Enriched</th>
              <th className="p-3.5">Meetings / Pipeline</th>
              <th className="p-3.5">Open Pipeline (₹)</th>
              <th className="p-3.5">Closed Won (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {SOURCES.map((src) => {
              const srcLeads = leads.filter((l) => l.source === src.id);
              const srcLeadIds = new Set(srcLeads.map((l) => l.id));
              const srcDeals = deals.filter((d) => srcLeadIds.has(d.lead_id));
              const openVal = srcDeals
                .filter((d) => !['closed', 'not_closed'].includes(d.pipeline_stage))
                .reduce((s, d) => s + d.expected_revenue, 0);
              const wonVal = srcDeals
                .filter((d) => d.pipeline_stage === 'closed')
                .reduce((s, d) => s + d.expected_revenue, 0);
              const meetings = srcLeads.filter((l) =>
                ['meeting_booked', 'pipeline', 'closed_won'].includes(l.stage)
              ).length;

              return (
                <tr key={src.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-semibold text-slate-900">{src.label}</td>
                  <td className="p-3.5">{srcLeads.length}</td>
                  <td className="p-3.5">{srcLeads.filter((l) => l.is_enriched).length}</td>
                  <td className="p-3.5 font-medium text-blue-700">{meetings}</td>
                  <td className="p-3.5 font-semibold text-slate-900">₹{openVal.toLocaleString('en-IN')}</td>
                  <td className="p-3.5 font-semibold text-emerald-700">₹{wonVal.toLocaleString('en-IN')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReportsView({
  profiles,
  leads,
  deals,
}: {
  profiles: Profile[];
  leads: Lead[];
  deals: PipelineDeal[];
}) {
  const reps = profiles.filter((p) => p.role === 'sales_rep');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Rep Leaderboard & SLA Reports</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Accountability comparison across sales reps: outreach volume, conversion vs. 30% target, and health locks.
        </p>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
              <th className="p-3.5">Sales Rep</th>
              <th className="p-3.5">Assigned Leads</th>
              <th className="p-3.5">Calls Logged</th>
              <th className="p-3.5">Inactive Enriched</th>
              <th className="p-3.5">Conv. / Target</th>
              <th className="p-3.5">Health</th>
              <th className="p-3.5">Pipeline (₹)</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {reps.map((rep) => {
              const repLeads = leads.filter((l) => l.assigned_to === rep.id);
              const calls = repLeads.reduce((s, l) => s + l.call_count, 0);
              const inactive = repLeads.filter((l) => l.is_enriched && l.is_inactive).length;
              const pipeVal = deals
                .filter((d) => d.owner_id === rep.id)
                .reduce((s, d) => s + d.expected_revenue, 0);

              return (
                <tr key={rep.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-semibold text-slate-900">{rep.full_name}</td>
                  <td className="p-3.5">{repLeads.length}</td>
                  <td className="p-3.5">{calls}</td>
                  <td className="p-3.5 text-amber-700 font-medium">{inactive}</td>
                  <td className="p-3.5 font-semibold">
                    {rep.current_conversion_rate}% / {rep.conversion_target}%
                  </td>
                  <td className="p-3.5 font-semibold">{rep.enrichment_health}%</td>
                  <td className="p-3.5 font-semibold text-slate-900">₹{pipeVal.toLocaleString('en-IN')}</td>
                  <td className="p-3.5">
                    {rep.is_assignment_locked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                        <Unlock className="w-3 h-3" /> Active
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
