import { useState } from 'react';
import { ChevronRight, ExternalLink, Mail, MessageSquare, PhoneCall, X } from 'lucide-react';
import { ActivityType, Lead, LeadOutcome } from '../types/crm';

interface CallQueueModalProps {
  leads: Lead[];
  onClose: () => void;
  onLogAndNext: (
    lead: Lead,
    payload: {
      activity_type: ActivityType;
      outcome: LeadOutcome;
      comment: string;
      next_followup_at: string;
    }
  ) => void;
}

const QUICK_OUTCOMES: Array<{ value: LeadOutcome; label: string }> = [
  { value: 'never_answered', label: 'Never Answered' },
  { value: 'follow_up_scheduled', label: 'Follow-Up' },
  { value: 'meeting_booked', label: 'Meeting Booked' },
  { value: 'not_interested', label: 'Not Interested' },
];

export function CallQueueModal({ leads, onClose, onLogAndNext }: CallQueueModalProps) {
  const [index, setIndex] = useState(0);
  const [outcome, setOutcome] = useState<LeadOutcome>('follow_up_scheduled');
  const [nextFollowup, setNextFollowup] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  if (leads.length === 0) return null;
  const current = leads[index] || leads[0];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextFollowup || !comment.trim()) {
      setError('Mandatory Gate: Next Follow-Up Date and Comment are required.');
      return;
    }
    onLogAndNext(current, {
      activity_type: 'call',
      outcome,
      comment: comment.trim(),
      next_followup_at: new Date(nextFollowup).toISOString(),
    });
    setError('');
    setComment('');
    setNextFollowup('');
    if (index + 1 < leads.length) {
      setIndex(index + 1);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-600 text-white">
              <PhoneCall className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Focus Call Queue ({index + 1} of {leads.length})
              </h3>
              <p className="text-xs text-slate-500">Zero-friction disposition with Mandatory Gate</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left: Lead Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
            <div>
              <div className="text-base font-bold text-slate-900">{current.full_name}</div>
              <div className="text-xs text-slate-500">
                {current.job_title || 'Contact'} • {current.company_name || '—'}
              </div>
            </div>
            <div className="text-xs space-y-1 text-slate-600">
              <div>Phone: <strong>{current.phone || '—'}</strong></div>
              <div>Email: <strong>{current.email || '—'}</strong></div>
              <div>Calls so far: <strong>{current.call_count}</strong></div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {current.email && (
                <a
                  href={`mailto:${current.email}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                >
                  <Mail className="w-3 h-3" /> Email
                </a>
              )}
              {current.phone && (
                <a
                  href={`https://wa.me/${current.phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700"
                >
                  <MessageSquare className="w-3 h-3" /> WhatsApp
                </a>
              )}
              {current.linkedin_url && (
                <a
                  href={current.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-700"
                >
                  <ExternalLink className="w-3 h-3" /> LinkedIn
                </a>
              )}
            </div>
          </div>

          {/* Right: Quick Disposition Form */}
          <form onSubmit={handleSave} className="space-y-3">
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-2.5">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Quick Outcome</label>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_OUTCOMES.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setOutcome(o.value)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border text-left transition-colors ${
                      outcome === o.value
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Next Follow-Up <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={nextFollowup}
                onChange={(e) => setNextFollowup(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Call Note <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Outcome & next steps..."
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  if (index + 1 < leads.length) setIndex(index + 1);
                  else onClose();
                }}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Skip Lead
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                Save &amp; Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
