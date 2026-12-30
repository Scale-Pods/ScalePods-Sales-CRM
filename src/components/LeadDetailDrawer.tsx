import { Calendar, ExternalLink, Mail, MessageSquare, PhoneCall, PhoneForwarded, Send, Sparkles, X } from 'lucide-react';
import { Lead, LeadActivity, Profile } from '../types/crm';

interface LeadDetailDrawerProps {
  lead: Lead;
  rep?: Profile;
  activities: LeadActivity[];
  onClose: () => void;
  onLogActivity: (lead: Lead) => void;
  onSendWhatsApp?: (lead: Lead) => void;
  onTriggerDialnexa?: (lead: Lead) => void;
}

export function LeadDetailDrawer({
  lead,
  rep,
  activities,
  onClose,
  onLogActivity,
  onSendWhatsApp,
  onTriggerDialnexa,
}: LeadDetailDrawerProps) {
  const leadActivities = activities.filter((a) => a.lead_id === lead.id);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="w-full sm:max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">{lead.full_name}</h2>
              {lead.is_inactive && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  Inactive &gt;7d
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {lead.job_title ? `${lead.job_title} • ` : ''}
              {lead.company_name || 'Unknown Company'} ({lead.country || '—'})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Quick Outreach */}
          <div className="flex flex-wrap gap-2">
            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Mail className="w-3.5 h-3.5 text-slate-500" /> {lead.email}
              </a>
            )}
            {lead.phone && (
              <>
                <a
                  href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> WhatsApp ({lead.phone})
                </a>
                {onSendWhatsApp && (
                  <button
                    onClick={() => onSendWhatsApp(lead)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Send className="w-3.5 h-3.5" /> Send WA Template (n8n)
                  </button>
                )}
                {onTriggerDialnexa && (
                  <button
                    onClick={() => onTriggerDialnexa(lead)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-300 bg-violet-600 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    <PhoneForwarded className="w-3.5 h-3.5" /> Dialnexa AI Call
                  </button>
                )}
              </>
            )}
            {lead.linkedin_url && (
              <a
                href={lead.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/50 text-xs font-medium text-blue-700 hover:bg-blue-50"
              >
                <ExternalLink className="w-3.5 h-3.5" /> LinkedIn
              </a>
            )}
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200/70 rounded-2xl p-4 text-xs">
            <div>
              <div className="text-slate-400">Source</div>
              <div className="font-semibold text-slate-800 capitalize mt-0.5">
                {lead.source.replace(/_/g, ' ')}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Enrichment</div>
              <div className="font-semibold text-slate-800 capitalize mt-0.5 flex items-center gap-1">
                {lead.is_enriched ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> {lead.enrichment_provider || 'Enriched'}
                  </>
                ) : (
                  'Raw'
                )}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Assigned Rep</div>
              <div className="font-semibold text-slate-800 mt-0.5">{rep?.full_name || 'Unassigned'}</div>
            </div>
            <div>
              <div className="text-slate-400">Stage / Calls</div>
              <div className="font-semibold text-slate-800 capitalize mt-0.5">
                {lead.stage.replace(/_/g, ' ')} ({lead.call_count} calls)
              </div>
            </div>
            <div className="col-span-2 pt-1 border-t border-slate-200/70 flex items-center gap-1.5 text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Next Follow-Up:{' '}
              <strong>
                {lead.next_followup_at ? new Date(lead.next_followup_at).toLocaleString() : 'Not scheduled'}
              </strong>
            </div>
          </div>

          {/* Dated Notes Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Notes & Activity Timeline ({leadActivities.length})
            </h3>
            {leadActivities.length === 0 ? (
              <div className="text-xs text-slate-400 bg-slate-50 rounded-xl p-4 text-center border border-dashed border-slate-200">
                No activities logged yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {leadActivities.map((act) => (
                  <div key={act.id} className="bg-white border border-slate-200/80 rounded-xl p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 capitalize">
                        {act.activity_type.replace(/_/g, ' ')} • {act.outcome.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(act.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{act.comment}</p>
                    <div className="text-[11px] text-slate-400">
                      By {act.user_name || act.user_id} • Follow-up:{' '}
                      {new Date(act.next_followup_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/70 rounded-xl"
          >
            Close
          </button>
          <button
            onClick={() => onLogActivity(lead)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-xl shadow-xs"
          >
            <PhoneCall className="w-3.5 h-3.5" /> Log Activity & Update
          </button>
        </div>
      </div>
    </div>
  );
}
