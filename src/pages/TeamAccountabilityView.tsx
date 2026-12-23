import { Lock, Unlock } from 'lucide-react';
import { Profile } from '../types/crm';

interface TeamAccountabilityViewProps {
  currentUser: Profile;
  profiles: Profile[];
  onOverrideLock: (repId: string) => void;
}

export function TeamAccountabilityView({
  currentUser,
  profiles,
  onOverrideLock,
}: TeamAccountabilityViewProps) {
  const reps = profiles.filter((p) => p.role === 'sales_rep');
  const isManager = currentUser.role === 'manager';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Team & Accountability Locks</h1>
        <p className="text-xs text-slate-500">
          Rule: Enriched leads inactive &gt;7 days (&gt;30% ratio) drop Enrichment Health. Below 40% health or below conversion target auto-locks access.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reps.map((rep) => (
          <div
            key={rep.id}
            className={`bg-white rounded-xl border p-5 space-y-3 ${
              rep.is_assignment_locked ? 'border-red-200 bg-red-50/20' : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold text-slate-900">{rep.full_name}</div>
                <div className="text-xs text-slate-500">{rep.email}</div>
              </div>
              {rep.is_assignment_locked ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">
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

            {isManager && rep.is_assignment_locked && (
              <button
                onClick={() => onOverrideLock(rep.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
              >
                <Unlock className="w-3.5 h-3.5" /> Manager Manual Override
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
