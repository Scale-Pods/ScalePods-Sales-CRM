import { useState } from 'react';
import { ShieldCheck, Target, UserPlus } from 'lucide-react';
import { Profile } from '../types/crm';

export function TargetsKraView({
  currentUser,
  profiles,
  onUpdateTarget,
}: {
  currentUser: Profile;
  profiles: Profile[];
  onUpdateTarget: (repId: string, newTarget: number) => void;
}) {
  const isManager = currentUser.role === 'manager';
  const reps = profiles.filter((p) =>
    isManager ? p.role === 'sales_rep' : p.id === currentUser.id
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Targets & KRA</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Variable conversion target (default 30%). Reps below target are automatically blocked from new lead assignments.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {reps.map((rep) => {
          const pctOfGoal = Math.min(
            100,
            Math.round((rep.current_conversion_rate / Math.max(1, rep.conversion_target)) * 100)
          );
          return (
            <div key={rep.id} className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">{rep.full_name}</div>
                  <div className="text-xs text-slate-500">{rep.email}</div>
                </div>
                <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <Target className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Conversion</span>
                  <span className="font-bold text-slate-900">
                    {rep.current_conversion_rate}% / {rep.conversion_target}%
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${pctOfGoal}%` }}
                    className={`h-full rounded-full ${
                      rep.current_conversion_rate >= rep.conversion_target
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                  />
                </div>
              </div>

              {isManager && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <label className="text-slate-600 font-medium">Conversion Target (%)</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={rep.conversion_target}
                    onChange={(e) => onUpdateTarget(rep.id, Number(e.target.value) || 30)}
                    className="w-20 border border-slate-200 rounded-lg px-2.5 py-1 text-right font-semibold"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SettingsView({
  profiles,
  onAddRep,
}: {
  profiles: Profile[];
  onAddRep: (fullName: string, email: string) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const reps = profiles.filter((p) => p.role === 'sales_rep');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Workspace & Accountability Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Scale your sales team (3 → 5–10 reps) and review active accountability thresholds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
            <UserPlus className="w-4 h-4 text-blue-600" /> Add Sales Rep ({reps.length} / 10)
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || !email.trim()) return;
              onAddRep(name.trim(), email.trim());
              setName('');
              setEmail('');
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rep Full Name (e.g. Kabir)"
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kabir@scalepods.co"
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              Add Rep to Team
            </button>
          </form>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Active Accountability Rules (Postgres + n8n)
          </div>
          <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
            <li><strong>7-Day Inactivity:</strong> Enriched leads with zero activity for 7 days are flagged inactive.</li>
            <li><strong>30% Ratio Drop:</strong> If inactive enriched ratio exceeds 30%, rep Enrichment Health drops.</li>
            <li><strong>40% Auto-Lock:</strong> If Enrichment Health falls below 40%, enrichment &amp; assignment lock automatically.</li>
            <li><strong>Mandatory Gate:</strong> Every lead update requires both Next Follow-Up Date and Notes/Comment.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
