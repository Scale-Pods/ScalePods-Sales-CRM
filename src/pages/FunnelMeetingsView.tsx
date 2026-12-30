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
  const scoped = leads.filter((l) => !isRep || l.assigned_to === currentUser.id);

  const funnelOnly = scoped.filter((l) => l.stage === 'funnel');
  const bookedMeetings = scoped.filter((l) => l.stage === 'meeting_booked');

  const renderCard = (lead: Lead, isMeeting: boolean) => {
    const rep = profiles.find((p) => p.id === lead.assigned_to);
    const leadNotes = activities.filter((a) => a.lead_id === lead.id);

    return (
      <div key={lead.id} className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-semibold text-slate-900 text-sm">{lead.full_name}</div>
            <div className="text-xs text-slate-500">
              {lead.company_name || '—'} • Rep: {rep?.full_name || 'Unassigned'}
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              isMeeting
                ? 'bg-orange-50 text-orange-700 border border-orange-200'
                : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            }`}
          >
            {isMeeting ? 'Meeting Booked' : 'In Funnel'}
          </span>
        </div>

        <div className="text-xs text-slate-600 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          {isMeeting ? 'Meeting Time:' : 'Next Follow-Up:'}{' '}
          <strong>
            {lead.next_followup_at ? new Date(lead.next_followup_at).toLocaleString() : 'Not set'}
          </strong>
        </div>

        {leadNotes.length > 0 && (
          <div className="bg-slate-50 rounded-xl p-2.5 text-xs text-slate-600 space-y-1">
            <div className="font-medium text-slate-700">
              Latest Note ({new Date(leadNotes[0].created_at).toLocaleDateString()}):
            </div>
            <div>{leadNotes[0].comment}</div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={() => onLogActivity(lead)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50"
          >
            Log Note / Follow-Up
          </button>
          <button
            onClick={() => onMoveToPipeline(lead)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
          >
            Move to Pipeline <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Funnel &amp; Booked Meetings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Left column: confirmed follow-ups in Funnel. Right column: actual booked Meetings. Promote to Pipeline with a mandatory comment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="bg-slate-100/70 border border-slate-200/70 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Funnel ({funnelOnly.length})
            </h2>
            <span className="text-[11px] text-slate-500">Confirmed follow-ups</span>
          </div>
          {funnelOnly.length === 0 ? (
            <div className="bg-white/70 border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400">
              No leads in Funnel.
            </div>
          ) : (
            funnelOnly.map((l) => renderCard(l, false))
          )}
        </div>

        <div className="bg-slate-100/70 border border-slate-200/70 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-orange-700">
              Meetings Booked ({bookedMeetings.length})
            </h2>
            <span className="text-[11px] text-slate-500">Scheduled calls</span>
          </div>
          {bookedMeetings.length === 0 ? (
            <div className="bg-white/70 border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400">
              No booked meetings yet.
            </div>
          ) : (
            bookedMeetings.map((l) => renderCard(l, true))
          )}
        </div>
      </div>
    </div>
  );
}
