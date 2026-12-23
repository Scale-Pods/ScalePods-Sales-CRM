import { useState } from 'react';
import { AlertCircle, ArrowLeft, ExternalLink, Kanban, LayoutList, Pencil } from 'lucide-react';
import { Lead, PipelineDeal, PipelineStage, Profile } from '../types/crm';

interface PipelineViewProps {
  currentUser: Profile;
  profiles: Profile[];
  leads: Lead[];
  deals: PipelineDeal[];
  onEditDeal: (deal: PipelineDeal) => void;
  onMoveDealStage: (dealId: string, newStage: PipelineStage) => void;
  onMoveBackToFunnel: (lead: Lead) => void;
}

const KANBAN_COLUMNS: Array<{ stage: PipelineStage; label: string; dot: string }> = [
  { stage: 'intro_meeting_done', label: 'Intro Meeting Done', dot: 'bg-blue-500' },
  { stage: 'proposal_call_booked', label: 'Proposal Call Booked', dot: 'bg-indigo-500' },
  { stage: 'proposal_call_done', label: 'Proposal Call Done', dot: 'bg-violet-500' },
  { stage: 'proposal_sent', label: 'Proposal Sent', dot: 'bg-amber-500' },
  { stage: 'closed', label: 'Closed Won', dot: 'bg-emerald-500' },
];

export function PipelineView({
  currentUser,
  profiles,
  leads,
  deals,
  onEditDeal,
  onMoveDealStage,
  onMoveBackToFunnel,
}: PipelineViewProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const isRep = currentUser.role === 'sales_rep';
  const visibleDeals = deals.filter((d) => !isRep || d.owner_id === currentUser.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Revenue Pipeline</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Every Pipeline client requires a Frontend Link and a Proposal finalized by Adnan. Missing items trigger the Proposal Nudge Bot.
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
          <button
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'kanban' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" /> Board
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" /> Table
          </button>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <div className="flex xl:grid xl:grid-cols-5 gap-4 overflow-x-auto pb-2">
          {KANBAN_COLUMNS.map((col) => {
            const colDeals = visibleDeals.filter((d) => d.pipeline_stage === col.stage);
            const colTotal = colDeals.reduce((s, d) => s + d.expected_revenue, 0);
            return (
              <div
                key={col.stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedDealId) {
                    onMoveDealStage(draggedDealId, col.stage);
                    setDraggedDealId(null);
                  }
                }}
                className="min-w-[270px] xl:min-w-0 flex-1 bg-slate-100/70 border border-slate-200/70 rounded-2xl p-3 space-y-3 min-h-[340px]"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <span className="text-xs font-bold text-slate-800">{col.label}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    ₹{(colTotal / 100000).toFixed(1)}L
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colDeals.map((deal) => {
                    const lead = leads.find((l) => l.id === deal.lead_id);
                    const owner = profiles.find((p) => p.id === deal.owner_id);
                    return (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={() => setDraggedDealId(deal.id)}
                        className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-2xs space-y-2.5 hover:border-blue-300 transition-colors cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-xs text-slate-900">
                              {lead?.company_name || 'Client'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {lead?.full_name} • {owner?.full_name}
                            </div>
                          </div>
                          <button
                            onClick={() => onEditDeal(deal)}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            title="Edit Deal"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="text-sm font-bold text-slate-900">
                            ₹{deal.expected_revenue.toLocaleString('en-IN')}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              deal.frontend_link && deal.proposal_link
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                deal.frontend_link && deal.proposal_link ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            {deal.frontend_link && deal.proposal_link ? 'Healthy' : 'At Risk'}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                          {deal.frontend_link ? (
                            <a
                              href={deal.frontend_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 hover:underline"
                            >
                              Frontend <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                              <AlertCircle className="w-2.5 h-2.5" /> No Frontend
                            </span>
                          )}

                          {deal.proposal_link ? (
                            <a
                              href={deal.proposal_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 hover:underline"
                            >
                              Proposal <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                              <AlertCircle className="w-2.5 h-2.5" /> Nudge Active
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {colDeals.length === 0 && (
                    <div className="text-[11px] text-slate-400 text-center py-8 border border-dashed border-slate-200 rounded-xl">
                      No deals
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="p-3.5">Client / Lead</th>
                  <th className="p-3.5">Owner</th>
                  <th className="p-3.5">Pipeline Stage</th>
                  <th className="p-3.5">Expected Revenue</th>
                  <th className="p-3.5">Frontend Link</th>
                  <th className="p-3.5">Proposal</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visibleDeals.map((deal) => {
                  const lead = leads.find((l) => l.id === deal.lead_id);
                  const owner = profiles.find((p) => p.id === deal.owner_id);
                  return (
                    <tr key={deal.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-900">{lead?.company_name || 'Unknown'}</div>
                        <div className="text-slate-500">{lead?.full_name || '—'}</div>
                      </td>
                      <td className="p-3.5 text-slate-700">{owner?.full_name || '—'}</td>
                      <td className="p-3.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium capitalize">
                          {deal.pipeline_stage.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-900">
                        ₹{deal.expected_revenue.toLocaleString('en-IN')}
                      </td>
                      <td className="p-3.5">
                        {deal.frontend_link ? (
                          <a
                            href={deal.frontend_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                          >
                            View Frontend <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                            <AlertCircle className="w-3 h-3" /> Missing
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {deal.proposal_link ? (
                          <a
                            href={deal.proposal_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                          >
                            View Proposal <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                            <AlertCircle className="w-3 h-3" /> Nudge Pending
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onEditDeal(deal)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                          >
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                          {lead && (
                            <button
                              onClick={() => onMoveBackToFunnel(lead)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                            >
                              <ArrowLeft className="w-3 h-3" /> Funnel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
