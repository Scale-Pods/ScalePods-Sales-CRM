import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Lead, PipelineDeal, PipelineStage } from '../types/crm';

interface PipelineDealModalProps {
  deal: PipelineDeal;
  lead?: Lead;
  onClose: () => void;
  onSave: (updated: PipelineDeal) => void;
}

const STAGES: Array<{ value: PipelineStage; label: string }> = [
  { value: 'intro_meeting_done', label: 'Intro Meeting Done' },
  { value: 'proposal_call_booked', label: 'Proposal Call Booked' },
  { value: 'proposal_call_done', label: 'Proposal Call Done' },
  { value: 'proposal_sent', label: 'Proposal Sent' },
  { value: 'closed', label: 'Closed (Won)' },
  { value: 'not_closed', label: 'Not Closed' },
];

export function PipelineDealModal({ deal, lead, onClose, onSave }: PipelineDealModalProps) {
  const [stage, setStage] = useState<PipelineStage>(deal.pipeline_stage);
  const [expectedRevenue, setExpectedRevenue] = useState(String(deal.expected_revenue));
  const [finalPricing, setFinalPricing] = useState(deal.final_pricing ? String(deal.final_pricing) : '');
  const [frontendLink, setFrontendLink] = useState(deal.frontend_link || '');
  const [proposalLink, setProposalLink] = useState(deal.proposal_link || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pricingNum = finalPricing.trim() ? Number(finalPricing) : null;
    if (
      stage === 'proposal_call_booked' &&
      (!frontendLink.trim() || !proposalLink.trim() || !pricingNum || pricingNum <= 0)
    ) {
      setError(
        'Cannot move to Proposal Call Booked until Frontend Link, Proposal Link, and Final Pricing are all recorded.'
      );
      return;
    }

    onSave({
      ...deal,
      pipeline_stage: stage,
      expected_revenue: Number(expectedRevenue) || 0,
      final_pricing: pricingNum,
      frontend_link: frontendLink.trim() || null,
      proposal_link: proposalLink.trim() || null,
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Edit Pipeline Deal</h3>
            <p className="text-xs text-slate-500">
              {lead?.company_name || 'Client'} • {lead?.full_name || ''}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-2.5 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Pipeline Stage</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as PipelineStage)}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
              >
                {STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expected Rev (₹)</label>
              <input
                type="number"
                value={expectedRevenue}
                onChange={(e) => setExpectedRevenue(e.target.value)}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Final Pricing (₹)</label>
              <input
                type="number"
                value={finalPricing}
                onChange={(e) => setFinalPricing(e.target.value)}
                placeholder="Set by Adnan"
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Frontend Demo Link (required to stop Proposal Nudge Bot)
            </label>
            <input
              type="url"
              value={frontendLink}
              onChange={(e) => setFrontendLink(e.target.value)}
              placeholder="https://client-demo.scalepods.ai"
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Proposal Link (finalized by Adnan)
            </label>
            <input
              type="url"
              value={proposalLink}
              onChange={(e) => setProposalLink(e.target.value)}
              placeholder="https://docs.google.com/..."
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-xl"
            >
              Save Deal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
