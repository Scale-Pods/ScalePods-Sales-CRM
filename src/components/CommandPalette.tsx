import { useEffect, useState } from 'react';
import { ArrowRight, Download, Search, User, X } from 'lucide-react';
import { Lead, NavSection, UserRole } from '../types/crm';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  leads: Lead[];
  allowedSections: NavSection[];
  role: UserRole;
  onNavigate: (section: NavSection) => void;
  onSelectLead: (lead: Lead) => void;
  onExportCsv: () => void;
}

export function CommandPalette({
  open,
  onClose,
  leads,
  allowedSections,
  onNavigate,
  onSelectLead,
  onExportCsv,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedLeads = leads
    .filter(
      (l) =>
        !q ||
        l.full_name.toLowerCase().includes(q) ||
        (l.company_name || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q)
    )
    .slice(0, 5);

  const matchedSections = allowedSections.filter((s) =>
    !q ? true : s.replace(/_/g, ' ').includes(q)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to lead, company, view, or action..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {matchedLeads.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Leads
              </div>
              {matchedLeads.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    onSelectLead(l);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-blue-50/70 transition-colors"
                >
                  <span className="flex items-center gap-2.5 text-xs">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold text-slate-900">{l.full_name}</span>
                    <span className="text-slate-400">• {l.company_name || '—'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
                </button>
              ))}
            </div>
          )}

          {matchedSections.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Navigation
              </div>
              <div className="grid grid-cols-2 gap-1">
                {matchedSections.map((sec) => (
                  <button
                    key={sec}
                    onClick={() => {
                      onNavigate(sec);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 capitalize text-left"
                  >
                    <span>{sec.replace(/_/g, ' ')}</span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-1 border-t border-slate-100">
            <button
              onClick={() => {
                onExportCsv();
                onClose();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              Export Visible Leads to CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
