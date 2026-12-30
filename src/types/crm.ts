export type UserRole = 'lead_gen_admin' | 'sales_rep' | 'manager';

export type LeadSource = 'apollo_ampleleads' | 'ai_bot' | 'meta_ads' | 'website';

export type EnrichmentProvider = 'prospeo' | 'lusha';

export type LeadStage = 'new' | 'funnel' | 'meeting_booked' | 'pipeline' | 'closed_won' | 'closed_lost';

export type LeadOutcome =
  | 'meeting_booked'
  | 'follow_up_scheduled'
  | 'not_done'
  | 'never_answered'
  | 'not_interested'
  | 'lost'
  | 'moved_to_pipeline'
  | 'moved_to_funnel';

export type ActivityType = 'call' | 'email' | 'whatsapp' | 'linkedin' | 'stage_move' | 'note';

export type PipelineStage =
  | 'intro_meeting_done'
  | 'proposal_call_booked'
  | 'proposal_call_done'
  | 'proposal_sent'
  | 'closed'
  | 'not_closed';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  enrichment_health: number;
  conversion_target: number;
  current_conversion_rate: number;
  is_enrichment_locked: boolean;
  is_assignment_locked: boolean;
  is_active: boolean;
}

export interface Lead {
  id: string;
  source: LeadSource;
  source_channel_detail?: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  linkedin_url?: string | null;
  company_name?: string | null;
  job_title?: string | null;
  country?: string | null;
  industry?: string | null;
  is_enriched: boolean;
  enrichment_provider?: EnrichmentProvider | null;
  enriched_at?: string | null;
  assigned_to?: string | null;
  assigned_at?: string | null;
  stage: LeadStage;
  last_outcome?: LeadOutcome | null;
  call_count: number;
  last_call_at?: string | null;
  last_activity_at?: string | null;
  next_followup_at?: string | null;
  is_inactive: boolean;
  created_at: string;
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  user_id: string;
  user_name?: string;
  activity_type: ActivityType;
  outcome: LeadOutcome;
  comment: string;
  next_followup_at: string;
  created_at: string;
}

export interface PipelineDeal {
  id: string;
  lead_id: string;
  owner_id: string;
  pipeline_stage: PipelineStage;
  expected_revenue: number;
  final_pricing?: number | null;
  frontend_link?: string | null;
  proposal_link?: string | null;
  pricing_finalized_by?: string | null;
  last_nudge_at?: string | null;
  created_at: string;
}

export interface CrmSettings {
  id: number;
  inactivity_days: number;
  inactive_ratio_threshold: number;
  health_lock_threshold: number;
  default_conversion_target: number;
  proposal_nudge_hours: number;
}

export interface LockOverride {
  id: string;
  rep_id: string;
  overridden_by: string;
  reason: string;
  created_at: string;
}

export interface ApolloBatch {
  id: string;
  apollo_url: string;
  country?: string | null;
  industry?: string | null;
  lead_count: number;
  status: 'processing' | 'delivered' | 'delayed';
  submitted_by?: string | null;
  created_at: string;
  delivered_at?: string | null;
}

export type NavSection =
  | 'dashboard'
  | 'leads'
  | 'enriched_leads'
  | 'activities'
  | 'meetings'
  | 'pipeline'
  | 'revenue'
  | 'targets_kra'
  | 'team'
  | 'reports'
  | 'integrations'
  | 'settings';
