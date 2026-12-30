import { useState } from 'react';
import { ShieldCheck, Target, UserPlus } from 'lucide-react';
import { CrmSettings, Profile } from '../types/crm';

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
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Targets &amp; KRA</h1>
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
  settings,
  onSaveSettings,
  onAddRep,
}: {
  profiles: Profile[];
  settings: CrmSettings;
  onSaveSettings: (updated: CrmSettings) => void;
  onAddRep: (fullName: string, email: string) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [form, setForm] = useState<CrmSettings>(settings);
  const reps = profiles.filter((p) => p.role === 'sales_rep');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Workspace &amp; Accountability Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Scale your sales team (3 → 5–10 reps) and adjust accountability thresholds without code changes.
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveSettings(form);
          }}
          className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Accountability &amp; Reminder Thresholds
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Inactivity Window (Days)</label>
              <input
                type="number"
                min={1}
                value={form.inactivity_days}
                onChange={(e) => setForm({ ...form, inactivity_days: Number(e.target.value) || 7 })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Inactive Ratio Drop (%)</label>
              <input
                type="number"
                min={5}
                max={100}
                value={form.inactive_ratio_threshold}
                onChange={(e) =>
                  setForm({ ...form, inactive_ratio_threshold: Number(e.target.value) || 30 })
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Health Auto-Lock (%)</label>
              <input
                type="number"
                min={5}
                max={100}
                value={form.health_lock_threshold}
                onChange={(e) =>
                  setForm({ ...form, health_lock_threshold: Number(e.target.value) || 40 })
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Proposal Nudge (Hours)</label>
              <input
                type="number"
                min={1}
                value={form.proposal_nudge_hours}
                onChange={(e) =>
                  setForm({ ...form, proposal_nudge_hours: Number(e.target.value) || 24 })
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Save Accountability Settings
          </button>
        </form>
      </div>
    </div>
  );
}
