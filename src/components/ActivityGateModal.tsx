import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { ActivityType, Lead, LeadOutcome } from '../types/crm';

interface ActivityGateModalProps {
  lead: Lead;
  defaultOutcome?: LeadOutcome;
  onClose: () => void;
  onSubmit: (payload: {
    activity_type: ActivityType;
    outcome: LeadOutcome;
    comment: string;
    next_followup_at: string;
  }) => void;
}

const OUTCOMES: Array<{ value: LeadOutcome; label: string }> = [
  { value: 'follow_up_scheduled', label: 'Follow-Up Scheduled (Funnel)' },
  { value: 'meeting_booked', label: 'Meeting Booked' },
  { value: 'moved_to_funnel', label: 'Move to Funnel' },
  { value: 'moved_to_pipeline', label: 'Move to Pipeline' },
  { value: 'never_answered', label: 'Never Answered' },
  { value: 'not_done', label: 'Not Done' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'lost', label: 'Lost' },
];

export function ActivityGateModal({ lead, defaultOutcome, onClose, onSubmit }: ActivityGateModalProps) {
  const [activityType, setActivityType] = useState<ActivityType>('call');
  const [outcome, setOutcome] = useState<LeadOutcome>(defaultOutcome || 'follow_up_scheduled');
  const [nextFollowup, setNextFollowup] = useState(
    lead.next_followup_at ? lead.next_followup_at.slice(0, 16) : ''
  );
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextFollowup) {
      setError('Mandatory Gate: Next Follow-Up Date is required.');
      return;
    }
    if (!comment.trim()) {
      setError('Mandatory Gate: A note/comment is required before updating this lead.');
      return;
    }
    onSubmit({
      activity_type: activityType,
      outcome,
      comment: comment.trim(),
      next_followup_at: new Date(nextFollowup).toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Log Activity & Update Lead</h3>
            <p className="text-xs text-slate-500">
              {lead.full_name} • {lead.company_name || 'Unknown Company'}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              <strong>Mandatory Gate:</strong> Leads cannot be updated or moved without both a{' '}
              <strong>Next Follow-Up Date</strong> and a <strong>Comment</strong>.
            </span>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Channel / Type</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as ActivityType)}
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="linkedin">LinkedIn</option>
                <option value="stage_move">Stage Move</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Outcome / Stage</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as LeadOutcome)}
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
              >
                {OUTCOMES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Next Follow-Up Date & Time <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={nextFollowup}
              onChange={(e) => setNextFollowup(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notes / Comment <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Summarize the call, next steps, or reason for stage move..."
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 rounded-lg"
            >
              Save Activity & Update Lead
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
