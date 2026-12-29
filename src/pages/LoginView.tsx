import { useState } from 'react';
import { Lock, LogIn, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Profile } from '../types/crm';

interface LoginViewProps {
  demoProfiles: Profile[];
  onLoginSuccess: (profile: Profile) => void;
}

export function LoginView({ demoProfiles, onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr || !data.user) {
          throw new Error(authErr?.message || 'Invalid email or password.');
        }

        const { data: profile, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profErr) {
          throw new Error(`Signed in, but profile query failed: ${profErr.message}`);
        }
        if (!profile) {
          throw new Error('Signed in, but no profile/role found in public.profiles.');
        }
        onLoginSuccess(profile as Profile);
      } else {
        const matched = demoProfiles.find(
          (p) => p.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (!matched) {
          throw new Error(
            'Demo Mode: Use one of the ScalePods emails below (e.g. adnan@scalepods.co, palki@scalepods.co, divit@scalepods.co).'
          );
        }
        onLoginSuccess(matched);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl shadow-sm p-7 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">ScalePods Sales OS</h1>
            <p className="text-xs text-slate-500">
              {isSupabaseConfigured ? 'Sign in with your ScalePods account' : 'Demo Mode • Role-Based Access'}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@scalepods.co"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required={isSupabaseConfigured}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSupabaseConfigured ? '••••••••' : 'Optional in Demo Mode'}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {!isSupabaseConfigured && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Quick Demo Sign-In (RBAC)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {demoProfiles.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onLoginSuccess(p)}
                  className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all"
                >
                  <div className="text-xs font-semibold text-slate-900">{p.full_name}</div>
                  <div className="text-[10px] text-slate-500 capitalize">
                    {p.role.replace(/_/g, ' ')}
                    {p.is_assignment_locked ? ' • Locked' : ''}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
