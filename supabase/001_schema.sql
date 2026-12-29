-- ============================================================================
-- ScalePods AI Sales CRM - 001: Core Schema
-- Copy & paste this entire file into Supabase SQL Editor and run it first.
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('lead_gen_admin', 'sales_rep', 'manager');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_source as enum ('apollo_ampleleads', 'ai_bot', 'meta_ads', 'website');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enrichment_provider as enum ('prospeo', 'lusha');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_stage as enum ('new', 'funnel', 'meeting_booked', 'pipeline', 'closed_won', 'closed_lost');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_outcome as enum (
    'meeting_booked',
    'follow_up_scheduled',
    'not_done',
    'never_answered',
    'not_interested',
    'lost',
    'moved_to_pipeline',
    'moved_to_funnel'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.activity_type as enum ('call', 'email', 'whatsapp', 'linkedin', 'stage_move', 'note');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pipeline_stage as enum (
    'intro_meeting_done',
    'proposal_call_booked',
    'proposal_call_done',
    'proposal_sent',
    'closed',
    'not_closed'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. Profiles (Role-Based Access + Accountability Metrics)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique not null,
  role public.user_role not null default 'sales_rep',
  -- Accountability & health tracking (used for sales_rep)
  enrichment_health numeric(5,2) not null default 100.00,
  conversion_target numeric(5,2) not null default 30.00, -- variable conversion % (e.g. 30%)
  current_conversion_rate numeric(5,2) not null default 0.00,
  is_enrichment_locked boolean not null default false,
  is_assignment_locked boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Leads (Master Lead Base across all 4 sources)
-- ----------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  source public.lead_source not null,
  source_channel_detail text, -- e.g. 'voice', 'email', 'whatsapp' for ai_bot, or campaign/form name
  external_id text,           -- ID from AmpleLeads, Meta Graph API, etc.

  -- Contact & company details
  first_name text,
  last_name text,
  full_name text generated always as (trim(coalesce(first_name, '') || ' ' || coalesce(last_name, ''))) stored,
  email text,
  phone text,
  linkedin_url text,
  company_name text,
  job_title text,
  country text,
  industry text,
  raw_payload jsonb default '{}'::jsonb,

  -- Enrichment tracking (Prospeo primary, Lusha secondary)
  is_enriched boolean not null default false,
  enrichment_provider public.enrichment_provider,
  enriched_at timestamptz,
  enriched_by uuid references public.profiles(id) on delete set null,

  -- Assignment & daily tracker
  assigned_to uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz,
  stage public.lead_stage not null default 'new',
  last_outcome public.lead_outcome,
  call_count integer not null default 0,
  last_call_at timestamptz,
  last_activity_at timestamptz,
  next_followup_at timestamptz,
  is_inactive boolean not null default false, -- flagged after 7 days without activity

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Deduplication unique indexes (?on_conflict=email requires a non-partial unique index on email)
drop index if exists public.idx_leads_unique_email;
create unique index if not exists idx_leads_unique_email
  on public.leads (email);
create unique index if not exists idx_leads_unique_linkedin
  on public.leads (lower(linkedin_url)) where linkedin_url is not null and linkedin_url <> '';
create unique index if not exists idx_leads_unique_phone
  on public.leads (phone) where phone is not null and phone <> '';

create index if not exists idx_leads_source on public.leads (source);
create index if not exists idx_leads_assigned_to on public.leads (assigned_to);
create index if not exists idx_leads_stage on public.leads (stage);
create index if not exists idx_leads_is_enriched on public.leads (is_enriched);
create index if not exists idx_leads_next_followup on public.leads (next_followup_at);

-- ----------------------------------------------------------------------------
-- 4. Lead Activities / Notes Timeline (Mandatory Gate)
-- ----------------------------------------------------------------------------
create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  activity_type public.activity_type not null,
  outcome public.lead_outcome not null,
  comment text not null check (char_length(trim(comment)) > 0),
  next_followup_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_activities_lead_id on public.lead_activities (lead_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Pipeline Deals (Promoted from Funnel; requires Proposal + Frontend Link)
-- ----------------------------------------------------------------------------
create table if not exists public.pipeline_deals (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references public.leads(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  pipeline_stage public.pipeline_stage not null default 'intro_meeting_done',
  expected_revenue numeric(12,2) not null default 0.00,
  frontend_link text,
  proposal_link text,
  pricing_finalized_by uuid references public.profiles(id) on delete set null,
  pricing_finalized_at timestamptz,
  last_nudge_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pipeline_deals_owner on public.pipeline_deals (owner_id);
create index if not exists idx_pipeline_deals_stage on public.pipeline_deals (pipeline_stage);

-- ----------------------------------------------------------------------------
-- 6. Lock Overrides (Audit Log for Manager Manual Overrides)
-- ----------------------------------------------------------------------------
create table if not exists public.lock_overrides (
  id uuid primary key default gen_random_uuid(),
  rep_id uuid not null references public.profiles(id) on delete cascade,
  overridden_by uuid not null references public.profiles(id) on delete restrict,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. Updated_at Helper Trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

drop trigger if exists trg_pipeline_deals_updated_at on public.pipeline_deals;
create trigger trg_pipeline_deals_updated_at before update on public.pipeline_deals
  for each row execute function public.set_updated_at();
