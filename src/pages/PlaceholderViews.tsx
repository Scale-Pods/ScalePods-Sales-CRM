import { LeadActivity, NavSection } from '../types/crm';

export function ActivitiesView({ activities }: { activities: LeadActivity[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Activity Timeline</h1>
        <p className="text-xs text-slate-500">
          Every logged call, email, WhatsApp, LinkedIn outreach, and stage move with mandatory notes.
        </p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {activities.map((a) => (
          <div key={a.id} className="p-4 text-xs flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="font-semibold text-slate-900 capitalize">
                {a.activity_type.replace('_', ' ')} • {a.outcome.replace(/_/g, ' ')}
              </div>
              <div className="text-slate-600">{a.comment}</div>
              <div className="text-slate-400">
                By {a.user_name || a.user_id} • Next follow-up:{' '}
                {new Date(a.next_followup_at).toLocaleString()}
              </div>
            </div>
            <div className="text-slate-400 shrink-0">{new Date(a.created_at).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IntegrationsView({
  onTestAiBot,
  onTestWebsite,
  onSyncSheets,
}: {
  webhookBaseUrl?: string;
  onTestAiBot?: () => void;
  onTestWebsite?: () => void;
  onSyncSheets?: () => void;
}) {
  const integrations = [
    { name: 'Google Master Sheet Sync', status: 'Ready', desc: 'Imports leads from Palki Master Sheet into Supabase' },
    { name: 'Apollo → AmpleLeads (n8n)', status: 'Ready', desc: '24–48h lead scraping into master base (Trigger from Leads → Submit Apollo Link)' },
    { name: 'Prospeo + Lusha Enrichment', status: 'Ready', desc: 'Primary Prospeo with Lusha fallback (Trigger from Leads → Select → Enrich)' },
    { name: 'AI Bot (Voice / Email / WhatsApp)', status: 'Ready', desc: 'Webhook ingestion to ai_bot leads' },
    { name: 'Meta Lead Ads (Graph API)', status: 'Ready', desc: 'Real-time leadgen webhook ingestion' },
    { name: 'Website SEO Forms', status: 'Ready', desc: 'Direct form webhook ingestion' },
    { name: 'Proposal Nudge Bot (n8n)', status: 'Ready', desc: 'Daily check for missing Frontend / Proposal links' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Integrations &amp; Automations</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Connected lead-source pipelines, Google Master Sheet sync, enrichment providers, and scheduled bots.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onSyncSheets && (
            <button
              onClick={onSyncSheets}
              className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-xs"
            >
              Sync Google Master Sheet
            </button>
          )}
          {onTestAiBot && (
            <button
              onClick={onTestAiBot}
              className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 shadow-xs"
            >
              Send Test AI Bot Lead
            </button>
          )}
          {onTestWebsite && (
            <button
              onClick={onTestWebsite}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-xs"
            >
              Send Test Website Lead
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((item) => (
          <div key={item.name} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between">
            <div>
              <div className="font-semibold text-sm text-slate-900">{item.name}</div>
              <div className="text-xs text-slate-500 mt-1">{item.desc}</div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SimpleSectionView({ section }: { section: NavSection }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
      <h1 className="text-lg font-bold text-slate-900 capitalize">{section.replace('_', ' ')}</h1>
      <p className="text-xs text-slate-500">
        Connected to Supabase schema (`profiles`, `leads`, `lead_activities`, `pipeline_deals`).
      </p>
    </div>
  );
}
