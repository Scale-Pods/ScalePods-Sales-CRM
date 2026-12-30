-- ============================================================================
-- ScalePods AI Sales CRM - 004: Configurable Settings, Apollo Batches & Pricing Gate
-- Run this in Supabase SQL Editor AFTER 003_seed_users.sql.
-- ============================================================================

-- 1. Configurable Accountability & Nudge Settings (Single Row)
create table if not exists public.crm_settings (
  id integer primary key default 1 check (id = 1),
  inactivity_days integer not null default 7,
  inactive_ratio_threshold numeric(5,2) not null default 30.00,
  health_lock_threshold numeric(5,2) not null default 40.00,
  default_conversion_target numeric(5,2) not null default 30.00,
  proposal_nudge_hours integer not null default 24,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.crm_settings (id) values (1) on conflict (id) do nothing;

-- 2. Apollo / AmpleLeads Batches
create table if not exists public.apollo_batches (
  id uuid primary key default gen_random_uuid(),
  apollo_url text not null,
  country text,
  industry text,
  lead_count integer not null default 0,
  status text not null default 'processing' check (status in ('processing', 'delivered', 'delayed')),
  submitted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);

-- 3. Add final_pricing to pipeline_deals & enforce M8 gate before Proposal Call Booked
alter table public.pipeline_deals
  add column if not exists final_pricing numeric(12,2);

create or replace function public.enforce_pipeline_proposal_gate()
returns trigger language plpgsql as $$
begin
  if new.pipeline_stage = 'proposal_call_booked'
     and (
       coalesce(trim(new.frontend_link), '') = ''
       or coalesce(trim(new.proposal_link), '') = ''
       or coalesce(new.final_pricing, 0) <= 0
     ) then
    raise exception 'Cannot move to Proposal Call Booked until Frontend Link, Proposal Link, and Final Pricing are all recorded.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_pipeline_proposal_gate on public.pipeline_deals;
create trigger trg_enforce_pipeline_proposal_gate
  before insert or update on public.pipeline_deals
  for each row execute function public.enforce_pipeline_proposal_gate();

-- 4. Update run_accountability_check() to read thresholds from crm_settings
create or replace function public.run_accountability_check()
returns jsonb language plpgsql security definer as $$
declare
  v_settings record;
  v_rep record;
  v_total_enriched integer;
  v_inactive_count integer;
  v_total_assigned integer;
  v_converted_count integer;
  v_inactive_ratio numeric;
  v_health numeric;
  v_conv_rate numeric;
  v_locked_reps integer := 0;
begin
  select * into v_settings from public.crm_settings where id = 1;

  update public.leads
  set is_inactive = true
  where assigned_to is not null
    and is_enriched = true
    and stage in ('new', 'funnel')
    and coalesce(last_activity_at, enriched_at, assigned_at, created_at)
        < now() - make_interval(days => coalesce(v_settings.inactivity_days, 7));

  for v_rep in
    select id, conversion_target from public.profiles where role = 'sales_rep' and is_active = true
  loop
    select
      count(*) filter (where is_enriched = true),
      count(*) filter (where is_enriched = true and is_inactive = true),
      count(*),
      count(*) filter (where stage in ('meeting_booked', 'pipeline', 'closed_won'))
    into v_total_enriched, v_inactive_count, v_total_assigned, v_converted_count
    from public.leads
    where assigned_to = v_rep.id;

    if v_total_enriched > 0 then
      v_inactive_ratio := (v_inactive_count::numeric / v_total_enriched::numeric) * 100.0;
      if v_inactive_ratio > coalesce(v_settings.inactive_ratio_threshold, 30.0) then
        v_health := greatest(0.0, 100.0 - ((v_inactive_ratio - coalesce(v_settings.inactive_ratio_threshold, 30.0)) * 2.0));
      else
        v_health := 100.0 - v_inactive_ratio;
      end if;
    else
      v_inactive_ratio := 0.0;
      v_health := 100.0;
    end if;

    if v_total_assigned > 0 then
      v_conv_rate := (v_converted_count::numeric / v_total_assigned::numeric) * 100.0;
    else
      v_conv_rate := 0.0;
    end if;

    update public.profiles
    set
      enrichment_health = round(v_health, 2),
      current_conversion_rate = round(v_conv_rate, 2),
      is_enrichment_locked = (v_health < coalesce(v_settings.health_lock_threshold, 40.0)),
      is_assignment_locked = (
        v_health < coalesce(v_settings.health_lock_threshold, 40.0)
        or (v_total_assigned >= 10 and v_conv_rate < v_rep.conversion_target)
      )
    where id = v_rep.id;

    if v_health < coalesce(v_settings.health_lock_threshold, 40.0) then
      v_locked_reps := v_locked_reps + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'status', 'ok',
    'checked_at', now(),
    'enrichment_locked_reps', v_locked_reps
  );
end;
$$;

-- 5. RLS & Grants for crm_settings and apollo_batches
alter table public.crm_settings enable row level security;
alter table public.apollo_batches enable row level security;

create policy "crm_settings_select" on public.crm_settings
  for select using (auth.uid() is not null);
create policy "crm_settings_update_manager" on public.crm_settings
  for update using (public.current_user_role() = 'manager');

create policy "apollo_batches_select" on public.apollo_batches
  for select using (public.current_user_role() in ('manager', 'lead_gen_admin'));
create policy "apollo_batches_insert" on public.apollo_batches
  for insert with check (public.current_user_role() in ('manager', 'lead_gen_admin'));

grant select, update on public.crm_settings to authenticated;
grant select, insert, update on public.apollo_batches to authenticated;
grant all on public.crm_settings, public.apollo_batches to service_role;
