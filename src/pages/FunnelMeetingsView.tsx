import { ArrowRight, Calendar } from 'lucide-react';
import { Lead, LeadActivity, Profile } from '../types/crm';

interface FunnelMeetingsViewProps {
  currentUser: Profile;
  profiles: Profile[];
  leads: Lead[];
  activities: LeadActivity[];
  onMoveToPipeline: (lead: Lead) => void;
  onLogActivity: (lead: Lead) => void;
}

export function FunnelMeetingsView({
  currentUser,
  profiles,
  leads,
  activities,
  onMoveToPipeline,
  onLogActivity,
}: FunnelMeetingsViewProps) {
  const isRep = currentUser.role === 'sales_rep';
  const funnelLeads = leads.filter(
    (l) =>
      (l.stage === 'funnel' || l.stage === 'meeting_booked') &&
      (!isRep || l.assigned_to === currentUser.id)
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Funnel & Booked Meetings</h1>
        <p className="text-xs text-slate-500">
          Prospects with a confirmed follow-up or booked meeting. Promote qualified deals to Pipeline (comment required).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {funnelLeads.map((lead) => {
          const rep = profiles.find((p) => p.id === lead.assigned_to);
          const leadNotes = activities.filter((a) => a.lead_id === lead.id);
          return (
            <div key={lead.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">{lead.full_name}</div>
                  <div className="text-xs text-slate-500">
                    {lead.company_name} • Rep: {rep?.full_name || 'Unassigned'}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    lead.stage === 'meeting_booked'
                      ? 'bg-orange-50 text-orange-700 border border-orange-200'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  }`}
                >
                  {lead.stage === 'meeting_booked' ? 'Meeting Booked' : 'In Funnel'}
                </span>
              </div>

              <div className="text-xs text-slate-600 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Next Follow-Up:{' '}
                <strong>
                  {lead.next_followup_at ? new Date(lead.next_followup_at).toLocaleString() : 'Not set'}
                </strong>
              </div>

              {leadNotes.length > 0 && (
                <div className="bg-slate-50 rounded-lg p-2.5 text-xs text-slate-600 space-y-1">
                  <div className="font-medium text-slate-700">Latest Note ({new Date(leadNotes[0].created_at).toLocaleDateString()}):</div>
                  <div>{leadNotes[0].comment}</div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  onClick={() => onLogActivity(lead)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Log Note / Follow-Up
                </button>
                <button
                  onClick={() => onMoveToPipeline(lead)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                >
                  Move to Pipeline <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {funnelLeads.length === 0 && (
          <div className="col-span-2 bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-400">
            No leads currently in Funnel or Meetings.
          </div>
        )}
      </div>
    </div>
  );
}
