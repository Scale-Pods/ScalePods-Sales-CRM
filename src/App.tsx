import { useEffect, useState } from 'react';
import { ActivityGateModal } from './components/ActivityGateModal';
import { CallQueueModal } from './components/CallQueueModal';
import { CommandPalette } from './components/CommandPalette';
import { LeadDetailDrawer } from './components/LeadDetailDrawer';
import { PipelineDealModal } from './components/PipelineDealModal';
import { Sidebar } from './components/Sidebar';
import { AppNotification, TopBar } from './components/TopBar';
import { INITIAL_ACTIVITIES, INITIAL_LEADS, INITIAL_PIPELINE_DEALS, INITIAL_PROFILES } from './data/mockData';
import { n8nApi, n8nBaseUrl } from './lib/n8n';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { DashboardView } from './pages/DashboardView';
import { FunnelMeetingsView } from './pages/FunnelMeetingsView';
import { LeadsView } from './pages/LeadsView';
import { LoginView } from './pages/LoginView';
import { PipelineView } from './pages/PipelineView';
import { ActivitiesView, IntegrationsView } from './pages/PlaceholderViews';
import { ReportsView, RevenueView } from './pages/RevenueReportsView';
import { SettingsView, TargetsKraView } from './pages/TargetsSettingsView';
import { TeamAccountabilityView } from './pages/TeamAccountabilityView';
import { ActivityType, ApolloBatch, CrmSettings, Lead, LeadActivity, LeadOutcome, LockOverride, NavSection, PipelineDeal, PipelineStage, Profile, UserRole } from './types/crm';

const ROLE_ALLOWED_SECTIONS: Record<UserRole, NavSection[]> = {
  manager: [
    'dashboard', 'leads', 'enriched_leads', 'activities', 'meetings',
    'pipeline', 'revenue', 'targets_kra', 'team', 'reports', 'integrations', 'settings',
  ],
  lead_gen_admin: ['dashboard', 'leads', 'enriched_leads', 'team', 'integrations'],
  sales_rep: ['dashboard', 'leads', 'activities', 'meetings', 'pipeline', 'targets_kra'],
};

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>(isSupabaseConfigured ? [] : INITIAL_PROFILES);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [leads, setLeads] = useState<Lead[]>(isSupabaseConfigured ? [] : INITIAL_LEADS);
  const [activities, setActivities] = useState<LeadActivity[]>(isSupabaseConfigured ? [] : INITIAL_ACTIVITIES);
  const [deals, setDeals] = useState<PipelineDeal[]>(isSupabaseConfigured ? [] : INITIAL_PIPELINE_DEALS);
  const [apolloBatches, setApolloBatches] = useState<ApolloBatch[]>([]);
  const [overrides, setOverrides] = useState<LockOverride[]>([]);
  const [crmSettings, setCrmSettings] = useState<CrmSettings>({
    id: 1,
    inactivity_days: 7,
    inactive_ratio_threshold: 30,
    health_lock_threshold: 40,
    default_conversion_target: 30,
    proposal_nudge_hours: 24,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [activityModal, setActivityModal] = useState<{ lead: Lead; defaultOutcome?: LeadOutcome } | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [callQueueLeads, setCallQueueLeads] = useState<Lead[] | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<PipelineDeal | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }
    const client = supabase;

    client.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) {
        const { data: profile } = await client
          .from('profiles')
          .select('*')
          .eq('id', data.session.user.id)
          .single();
        if (profile) setCurrentUser(profile as Profile);
      }
      setAuthChecking(false);
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUser) return;
    const client = supabase;

    const loadLiveData = async () => {
      const [profRes, leadsRes, actRes, dealsRes, ovRes, setRes, batchRes] = await Promise.all([
        client.from('profiles').select('*').order('full_name'),
        client.from('leads').select('*').order('created_at', { ascending: false }),
        client.from('lead_activities').select('*').order('created_at', { ascending: false }).limit(200),
        client.from('pipeline_deals').select('*').order('created_at', { ascending: false }),
        client.from('lock_overrides').select('*').order('created_at', { ascending: false }).limit(50),
        client.from('crm_settings').select('*').eq('id', 1).maybeSingle(),
        client.from('apollo_batches').select('*').order('created_at', { ascending: false }).limit(25),
      ]);

      if (profRes.data) setProfiles(profRes.data as Profile[]);
      if (leadsRes.data) setLeads(leadsRes.data as Lead[]);
      if (actRes.data) setActivities(actRes.data as LeadActivity[]);
      if (dealsRes.data) setDeals(dealsRes.data as PipelineDeal[]);
      if (ovRes.data) setOverrides(ovRes.data as LockOverride[]);
      if (setRes.data) setCrmSettings(setRes.data as CrmSettings);
      if (batchRes.data) setApolloBatches(batchRes.data as ApolloBatch[]);
    };

    loadLiveData();
  }, [currentUser?.id]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const exportLeadsCsv = (rows: Lead[]) => {
    const headers = ['Name', 'Company', 'Email', 'Phone', 'Source', 'Enriched', 'Stage', 'Calls', 'Next Follow-Up'];
    const csvRows = [
      headers.join(','),
      ...rows.map((l) =>
        [
          l.full_name,
          l.company_name || '',
          l.email || '',
          l.phone || '',
          l.source,
          l.is_enriched ? 'Yes' : 'No',
          l.stage,
          l.call_count,
          l.next_followup_at || '',
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scalepods-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} lead(s) to CSV.`);
  };

  const applyActivityUpdate = async (
    targetLead: Lead,
    payload: {
      activity_type: ActivityType;
      outcome: LeadOutcome;
      comment: string;
      next_followup_at: string;
    }
  ) => {
    if (!currentUser) return;

    if (isSupabaseConfigured && supabase) {
      const { data: insertedAct, error: actErr } = await supabase
        .from('lead_activities')
        .insert({
          lead_id: targetLead.id,
          user_id: currentUser.id,
          activity_type: payload.activity_type,
          outcome: payload.outcome,
          comment: payload.comment,
          next_followup_at: payload.next_followup_at,
        })
        .select('*')
        .single();

      if (actErr) {
        notify(`Error saving activity: ${actErr.message}`);
        return;
      }
      if (insertedAct) setActivities((prev) => [insertedAct as LeadActivity, ...prev]);
    } else {
      const newActivity: LeadActivity = {
        id: `act-${Date.now()}`,
        lead_id: targetLead.id,
        user_id: currentUser.id,
        user_name: currentUser.full_name,
        ...payload,
        created_at: new Date().toISOString(),
      };
      setActivities((prev) => [newActivity, ...prev]);
    }

    let nextStage = targetLead.stage;
    if (payload.outcome === 'meeting_booked') nextStage = 'meeting_booked';
    else if (payload.outcome === 'moved_to_funnel' || payload.outcome === 'follow_up_scheduled') nextStage = 'funnel';
    else if (payload.outcome === 'moved_to_pipeline') nextStage = 'pipeline';
    else if (payload.outcome === 'not_interested' || payload.outcome === 'lost') nextStage = 'closed_lost';

    setLeads((prev) =>
      prev.map((l) =>
        l.id === targetLead.id
          ? {
              ...l,
              call_count: payload.activity_type === 'call' ? l.call_count + 1 : l.call_count,
              last_call_at: payload.activity_type === 'call' ? new Date().toISOString() : l.last_call_at,
              last_activity_at: new Date().toISOString(),
              last_outcome: payload.outcome,
              next_followup_at: payload.next_followup_at,
              is_inactive: false,
              stage: nextStage,
            }
          : l
      )
    );

    if (nextStage === 'pipeline' && !deals.some((d) => d.lead_id === targetLead.id)) {
      if (isSupabaseConfigured && supabase) {
        const { data: newDeal } = await supabase
          .from('pipeline_deals')
          .insert({
            lead_id: targetLead.id,
            owner_id: targetLead.assigned_to || currentUser.id,
            pipeline_stage: 'intro_meeting_done',
            expected_revenue: 0,
          })
          .select('*')
          .single();
        if (newDeal) setDeals((prev) => [newDeal as PipelineDeal, ...prev]);
      } else {
        setDeals((prev) => [
          {
            id: `deal-${Date.now()}`,
            lead_id: targetLead.id,
            owner_id: targetLead.assigned_to || currentUser.id,
            pipeline_stage: 'intro_meeting_done',
            expected_revenue: 0,
            frontend_link: null,
            proposal_link: null,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    }
    notify(`Updated ${targetLead.full_name} and logged activity.`);
  };

  const handleActivitySubmit = (payload: {
    activity_type: ActivityType;
    outcome: LeadOutcome;
    comment: string;
    next_followup_at: string;
  }) => {
    if (!activityModal) return;
    applyActivityUpdate(activityModal.lead, payload);
    setActivityModal(null);
  };

  const handleEnrichSelected = async (leadIds: string[]) => {
    if (!currentUser) return;
    const selected = leads.filter((l) => leadIds.includes(l.id));
    try {
      await n8nApi.enrichLeads(selected, currentUser.id);
      setLeads((prev) =>
        prev.map((l) =>
          leadIds.includes(l.id)
            ? { ...l, is_enriched: true, enrichment_provider: 'prospeo', enriched_at: new Date().toISOString() }
            : l
        )
      );
      notify(`Triggered Prospeo/Lusha enrichment for ${leadIds.length} lead(s).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Enrichment webhook failed.');
    }
  };

  const handleAssignSelected = async (leadIds: string[], repId: string) => {
    const rep = profiles.find((p) => p.id === repId);
    if (rep?.is_assignment_locked) {
      notify(`Blocked: ${rep.full_name} is locked due to accountability/conversion threshold.`);
      return;
    }
    const assignedAt = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('leads')
        .update({ assigned_to: repId, assigned_at: assignedAt })
        .in('id', leadIds);
      if (error) {
        notify(`Assignment blocked: ${error.message}`);
        return;
      }
    }
    setLeads((prev) =>
      prev.map((l) =>
        leadIds.includes(l.id) ? { ...l, assigned_to: repId, assigned_at: assignedAt } : l
      )
    );
    notify(`Assigned ${leadIds.length} lead(s) to ${rep?.full_name}.`);
  };

  const handleOverrideLock = async (repId: string, reason: string) => {
    if (!currentUser) return;
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('override_rep_lock', {
        p_rep_id: repId,
        p_reason: reason,
      });
      if (error) {
        notify(`Override failed: ${error.message}`);
        return;
      }
    }
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === repId ? { ...p, is_enrichment_locked: false, is_assignment_locked: false } : p
      )
    );
    setOverrides((prev) => [
      {
        id: `ov-${Date.now()}`,
        rep_id: repId,
        overridden_by: currentUser.id,
        reason,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
    notify('Manager manual override applied. Rep unlocked.');
  };

  const handleTriggerDialnexa = async (lead: Lead) => {
    if (!lead.phone) {
      notify('Lead has no phone number for Dialnexa call.');
      return;
    }
    try {
      await n8nApi.triggerDialnexaCall(lead.phone, lead.full_name, lead.id);
      notify(`Dialnexa AI call triggered for ${lead.full_name}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Dialnexa call failed.');
    }
  };

  const handleSendWhatsApp = async (lead: Lead) => {
    if (!lead.phone) {
      notify('Lead has no phone number for WhatsApp.');
      return;
    }
    try {
      await n8nApi.sendWhatsAppFollowUp(
        lead.phone,
        lead.full_name,
        `Hi ${lead.first_name || lead.full_name}, following up from ScalePods.`,
        'https://scalepods.co'
      );
      notify(`WhatsApp template sent to ${lead.full_name}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'WhatsApp send failed.');
    }
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setActiveSection('dashboard');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
        Checking session...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginView
        demoProfiles={profiles}
        onLoginSuccess={(profile) => {
          setCurrentUser(profile);
          setActiveSection('dashboard');
        }}
      />
    );
  }

  const allowedSections = ROLE_ALLOWED_SECTIONS[currentUser.role];
  const safeSection: NavSection = allowedSections.includes(activeSection) ? activeSection : 'dashboard';

  const repCount = profiles.filter((p) => p.role === 'sales_rep').length;
  const lockedCount = profiles.filter((p) => p.role === 'sales_rep' && p.is_assignment_locked).length;

  const notifications: AppNotification[] = [];
  if (currentUser.role !== 'lead_gen_admin') {
    const missingDeals = deals.filter(
      (d) =>
        (!d.frontend_link || !d.proposal_link) &&
        (currentUser.role === 'manager' || d.owner_id === currentUser.id)
    );
    if (missingDeals.length > 0) {
      notifications.push({
        id: 'notif-proposal',
        title: `Proposal Nudge: ${missingDeals.length} deal(s) missing assets`,
        detail: 'Attach Frontend Link & Proposal Link in Pipeline.',
        targetSection: 'pipeline',
      });
    }
  }
  if (lockedCount > 0 && currentUser.role === 'manager') {
    notifications.push({
      id: 'notif-locked',
      title: `${lockedCount} sales rep(s) auto-locked`,
      detail: 'Enrichment health < 40% or conversion below target.',
      targetSection: 'team',
    });
  }
  const overdueCount = leads.filter(
    (l) =>
      l.next_followup_at &&
      new Date(l.next_followup_at).getTime() < Date.now() &&
      (currentUser.role !== 'sales_rep' || l.assigned_to === currentUser.id)
  ).length;
  if (overdueCount > 0) {
    notifications.push({
      id: 'notif-overdue',
      title: `${overdueCount} overdue follow-up(s)`,
      detail: 'Review leads with past-due next follow-up dates.',
      targetSection: 'leads',
    });
  }

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      <Sidebar
        activeSection={safeSection}
        onSelect={(sec) => {
          if (allowedSections.includes(sec)) setActiveSection(sec);
        }}
        role={currentUser.role}
        isDemoMode={!isSupabaseConfigured}
        pipelineCount={deals.length}
        lockedCount={lockedCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          profiles={profiles}
          currentUser={currentUser}
          isDemoMode={!isSupabaseConfigured}
          onSwitchUser={(p) => {
            setCurrentUser(p);
            setActiveSection('dashboard');
          }}
          onSignOut={handleSignOut}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          notifications={notifications}
          onNavigate={(sec) => {
            if (allowedSections.includes(sec)) setActiveSection(sec);
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          repCount={repCount}
        />

        <main className="p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {safeSection === 'dashboard' && (
            <DashboardView
              currentUser={currentUser}
              profiles={profiles}
              leads={leads}
              activities={activities}
              deals={deals}
              onNavigateToTeam={() => setActiveSection('team')}
              onNavigateToPipeline={() => setActiveSection('pipeline')}
            />
          )}

          {(safeSection === 'leads' || safeSection === 'enriched_leads') && (
            <LeadsView
              currentUser={currentUser}
              profiles={profiles}
              leads={leads}
              apolloBatches={apolloBatches}
              initialTab={safeSection === 'enriched_leads' ? 'enriched' : 'all'}
              searchQuery={searchQuery}
              onSelectLead={(lead) => setSelectedLead(lead)}
              onLogActivity={(lead) => setActivityModal({ lead })}
              onTriggerDialnexa={handleTriggerDialnexa}
              onStartCallQueue={(queue) => setCallQueueLeads(queue)}
              onExportCsv={(rows) => exportLeadsCsv(rows)}
              onEnrichSelected={handleEnrichSelected}
              onAssignSelected={handleAssignSelected}
              onSubmitApolloLink={async (url, country, industry) => {
                try {
                  await n8nApi.submitApolloLink(url, country, industry);
                  if (isSupabaseConfigured && supabase) {
                    const { data: batch } = await supabase
                      .from('apollo_batches')
                      .insert({
                        apollo_url: url,
                        country: country || null,
                        industry: industry || null,
                        submitted_by: currentUser.id,
                      })
                      .select('*')
                      .single();
                    if (batch) setApolloBatches((prev) => [batch as ApolloBatch, ...prev]);
                  } else {
                    setApolloBatches((prev) => [
                      {
                        id: `batch-${Date.now()}`,
                        apollo_url: url,
                        country: country || null,
                        industry: industry || null,
                        lead_count: 0,
                        status: 'processing',
                        submitted_by: currentUser.id,
                        created_at: new Date().toISOString(),
                      },
                      ...prev,
                    ]);
                  }
                  notify('Apollo link sent to n8n AmpleLeads workflow (24–48h processing).');
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Apollo webhook failed.');
                }
              }}
            />
          )}

          {safeSection === 'meetings' && (
            <FunnelMeetingsView
              currentUser={currentUser}
              profiles={profiles}
              leads={leads}
              activities={activities}
              onLogActivity={(lead) => setActivityModal({ lead })}
              onMoveToPipeline={(lead) =>
                setActivityModal({ lead, defaultOutcome: 'moved_to_pipeline' })
              }
            />
          )}

          {safeSection === 'pipeline' && (
            <PipelineView
              currentUser={currentUser}
              profiles={profiles}
              leads={leads}
              deals={deals}
              onEditDeal={(deal) => setEditingDeal(deal)}
              onMoveDealStage={async (dealId: string, newStage: PipelineStage) => {
                if (isSupabaseConfigured && supabase) {
                  const { error } = await supabase
                    .from('pipeline_deals')
                    .update({ pipeline_stage: newStage })
                    .eq('id', dealId);
                  if (error) {
                    notify(`Failed to update deal stage: ${error.message}`);
                    return;
                  }
                }
                setDeals((prev) =>
                  prev.map((d) => (d.id === dealId ? { ...d, pipeline_stage: newStage } : d))
                );
                notify(`Deal moved to ${newStage.replace(/_/g, ' ')}.`);
              }}
              onMoveBackToFunnel={(lead) =>
                setActivityModal({ lead, defaultOutcome: 'moved_to_funnel' })
              }
            />
          )}

          {safeSection === 'team' && (
            <TeamAccountabilityView
              currentUser={currentUser}
              profiles={profiles}
              overrides={overrides}
              onOverrideLock={handleOverrideLock}
            />
          )}

          {safeSection === 'activities' && <ActivitiesView activities={activities} />}
          {safeSection === 'integrations' && (
            <IntegrationsView
              webhookBaseUrl={n8nBaseUrl}
              onSyncSheets={async () => {
                try {
                  await n8nApi.syncGoogleSheets();
                  notify('Google Master Sheet sync triggered in n8n!');
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Google Sheets sync failed.');
                }
              }}
              onTestAiBot={async () => {
                try {
                  await n8nApi.sendTestAiBotLead();
                  notify('Sent test AI Bot lead to n8n!');
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'AI Bot webhook failed.');
                }
              }}
              onTestWebsite={async () => {
                try {
                  await n8nApi.sendTestWebsiteLead();
                  notify('Sent test Website lead to n8n!');
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Website webhook failed.');
                }
              }}
            />
          )}
          {safeSection === 'revenue' && <RevenueView leads={leads} deals={deals} />}
          {safeSection === 'reports' && <ReportsView profiles={profiles} leads={leads} deals={deals} />}
          {safeSection === 'targets_kra' && (
            <TargetsKraView
              currentUser={currentUser}
              profiles={profiles}
              onUpdateTarget={async (repId, newTarget) => {
                if (isSupabaseConfigured && supabase) {
                  const { error } = await supabase
                    .from('profiles')
                    .update({ conversion_target: newTarget })
                    .eq('id', repId);
                  if (error) {
                    notify(`Failed to update target: ${error.message}`);
                    return;
                  }
                }
                setProfiles((prev) =>
                  prev.map((p) => (p.id === repId ? { ...p, conversion_target: newTarget } : p))
                );
                notify(`Updated conversion target to ${newTarget}%.`);
              }}
            />
          )}
          {safeSection === 'settings' && (
            <SettingsView
              profiles={profiles}
              settings={crmSettings}
              onSaveSettings={async (updated) => {
                if (isSupabaseConfigured && supabase) {
                  const { error } = await supabase
                    .from('crm_settings')
                    .update({
                      inactivity_days: updated.inactivity_days,
                      inactive_ratio_threshold: updated.inactive_ratio_threshold,
                      health_lock_threshold: updated.health_lock_threshold,
                      default_conversion_target: updated.default_conversion_target,
                      proposal_nudge_hours: updated.proposal_nudge_hours,
                      updated_by: currentUser.id,
                    })
                    .eq('id', 1);
                  if (error) {
                    notify(`Failed to save settings: ${error.message}`);
                    return;
                  }
                }
                setCrmSettings(updated);
                notify('Accountability settings saved.');
              }}
              onAddRep={(fullName, email) => {
                const newRep: Profile = {
                  id: `rep-${Date.now()}`,
                  full_name: fullName,
                  email,
                  role: 'sales_rep',
                  enrichment_health: 100,
                  conversion_target: 30,
                  current_conversion_rate: 0,
                  is_enrichment_locked: false,
                  is_assignment_locked: false,
                  is_active: true,
                };
                setProfiles((prev) => [...prev, newRep]);
                notify(`Added ${fullName} to Sales Team.`);
              }}
            />
          )}
        </main>
      </div>

      {selectedLead && (
        <LeadDetailDrawer
          lead={leads.find((l) => l.id === selectedLead.id) || selectedLead}
          rep={profiles.find((p) => p.id === selectedLead.assigned_to)}
          activities={activities}
          onClose={() => setSelectedLead(null)}
          onLogActivity={(lead) => {
            setSelectedLead(null);
            setActivityModal({ lead });
          }}
          onSendWhatsApp={handleSendWhatsApp}
          onTriggerDialnexa={handleTriggerDialnexa}
        />
      )}

      {activityModal && (
        <ActivityGateModal
          lead={activityModal.lead}
          defaultOutcome={activityModal.defaultOutcome}
          onClose={() => setActivityModal(null)}
          onSubmit={handleActivitySubmit}
        />
      )}

      {editingDeal && (
        <PipelineDealModal
          deal={editingDeal}
          lead={leads.find((l) => l.id === editingDeal.lead_id)}
          onClose={() => setEditingDeal(null)}
          onSave={async (updated) => {
            if (isSupabaseConfigured && supabase) {
              const { error } = await supabase
                .from('pipeline_deals')
                .update({
                  pipeline_stage: updated.pipeline_stage,
                  expected_revenue: updated.expected_revenue,
                  final_pricing: updated.final_pricing,
                  frontend_link: updated.frontend_link,
                  proposal_link: updated.proposal_link,
                })
                .eq('id', updated.id);
              if (error) {
                notify(`Failed to save deal: ${error.message}`);
                return;
              }
            }
            setDeals((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
            setEditingDeal(null);
            notify('Pipeline deal updated.');
          }}
        />
      )}

      {callQueueLeads && (
        <CallQueueModal
          leads={callQueueLeads}
          onClose={() => setCallQueueLeads(null)}
          onLogAndNext={(lead, payload) => applyActivityUpdate(lead, payload)}
        />
      )}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        leads={
          currentUser.role === 'sales_rep'
            ? leads.filter((l) => l.assigned_to === currentUser.id)
            : leads
        }
        allowedSections={allowedSections}
        role={currentUser.role}
        onNavigate={(sec) => setActiveSection(sec)}
        onSelectLead={(lead) => setSelectedLead(lead)}
        onExportCsv={() =>
          exportLeadsCsv(
            currentUser.role === 'sales_rep'
              ? leads.filter((l) => l.assigned_to === currentUser.id)
              : leads
          )
        }
      />

      {toast && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg z-50">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
