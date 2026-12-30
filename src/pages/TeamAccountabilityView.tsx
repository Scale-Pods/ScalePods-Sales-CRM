import { useState } from 'react';
import { History, Lock, Unlock, X } from 'lucide-react';
import { LockOverride, Profile } from '../types/crm';

interface TeamAccountabilityViewProps {
  currentUser: Profile;
  profiles: Profile[];
  overrides: LockOverride[];
  onOverrideLock: (repId: string, reason: string) => void;
}

export function TeamAccountabilityView({
  currentUser,
  profiles,
  overrides,
  onOverrideLock,
}: TeamAccountabilityViewProps) {
  const [overrideTarget, setOverrideTarget] = useState<Profile | null>(null);
  const [reason, setReason] = useState('');

  const reps = profiles.filter((p) => p.role === 'sales_rep');
  const isManager = currentUser.role === 'manager';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Team &amp; Accountability Locks</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Rule: Enriched leads inactive &gt;7 days (&gt;30% ratio) drop Enrichment Health. Below 40% health or below conversion target auto-locks access.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reps.map((rep) => (
          <div
            key={rep.id}
            className={`bg-white rounded-2xl border p-5 space-y-3 shadow-xs ${
              rep.is_assignment_locked ? 'border-red-200 bg-red-50/20' : 'border-slate-200/80'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold text-slate-900">{rep.full_name}</div>
                <div className="text-xs text-slate-500">{rep.email}</div>
              </div>
              {rep.is_assignment_locked ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">
                  Active
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Enrichment Health</span>
                <span className="font-semibold text-slate-900">{rep.enrichment_health}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${rep.enrichment_health}%` }}
                  className={`h-full ${
                    rep.enrichment_health < 40 ? 'bg-red-500' : 'bg-emerald-500'
                  }`}
                />
              </div>

              <div className="flex justify-between pt-1">
                <span className="text-slate-500">Conversion Rate / Target</span>
                <span className="font-semibold text-slate-900">
                  {rep.current_conversion_rate}% / {rep.conversion_target}%
                </span>
              </div>
            </div>

            {isManager && (rep.is_assignment_locked || rep.is_enrichment_locked) && (
              <button
                onClick={() => {
                  setOverrideTarget(rep);
                  setReason('');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                <Unlock className="w-3.5 h-3.5" /> Manager Manual Override
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Override Audit Log */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-800">
          <History className="w-4 h-4 text-slate-400" /> Manager Lock Override History
        </div>
        {overrides.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">No lock overrides recorded yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {overrides.map((ov) => {
              const rep = profiles.find((p) => p.id === ov.rep_id);
              const mgr = profiles.find((p) => p.id === ov.overridden_by);
              return (
                <div key={ov.id} className="p-3.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold text-slate-900">{rep?.full_name || ov.rep_id}</span>{' '}
                    unlocked by <span className="font-medium text-blue-700">{mgr?.full_name || 'Manager'}</span>
                    <div className="text-slate-500 mt-0.5">Reason: {ov.reason}</div>
                  </div>
                  <div className="text-slate-400 shrink-0">{new Date(ov.created_at).toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Override Reason Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-900">
                Override Lock for {overrideTarget.full_name}
              </h3>
              <button onClick={() => setOverrideTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!reason.trim()) return;
                onOverrideLock(overrideTarget.id, reason.trim());
                setOverrideTarget(null);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Override Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why this lock is being manually released..."
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOverrideTarget(null)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-xl"
                >
                  Confirm Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
