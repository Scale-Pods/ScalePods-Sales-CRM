-- ============================================================================
-- ScalePods AI Sales CRM - 002: Business Rules, Triggers, Cron & RLS
-- Run this in Supabase SQL Editor AFTER 001_schema.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Activity Sync Trigger:
--    Automatically updates lead call_count, last_call_at, last_outcome,
--    next_followup_at, and clears is_inactive when an activity is logged.
-- ----------------------------------------------------------------------------
create or replace function public.sync_lead_on_activity()
returns trigger language plpgsql security definer as $$
begin
  update public.leads
  set
    call_count = case when new.activity_type = 'call' then call_count + 1 else call_count end,
    last_call_at = case when new.activity_type = 'call' then new.created_at else last_call_at end,
    last_activity_at = new.created_at,
    last_outcome = new.outcome,
    next_followup_at = new.next_followup_at,
    is_inactive = false,
    stage = case
      when new.outcome = 'meeting_booked' then 'meeting_booked'
      when new.outcome = 'moved_to_funnel' then 'funnel'
      when new.outcome = 'moved_to_pipeline' then 'pipeline'
      when new.outcome in ('not_interested', 'lost') then 'closed_lost'
      else stage
    end
  where id = new.lead_id;

  return new;
end;
$$;

drop trigger if exists trg_sync_lead_on_activity on public.lead_activities;
create trigger trg_sync_lead_on_activity
  after insert on public.lead_activities
  for each row execute function public.sync_lead_on_activity();

-- ----------------------------------------------------------------------------
-- 2. Mandatory Gate & Assignment Lock Guard on Leads
-- ----------------------------------------------------------------------------
create or replace function public.enforce_lead_rules()
returns trigger language plpgsql as $$
declare
  v_rep_locked boolean;
begin
  -- Block assigning leads to a locked sales rep
  if new.assigned_to is not null and (old.assigned_to is distinct from new.assigned_to) then
    select is_assignment_locked into v_rep_locked
    from public.profiles
    where id = new.assigned_to;

    if coalesce(v_rep_locked, false) then
      raise exception 'Cannot assign lead: sales rep assignment access is locked due to accountability/conversion threshold.';
    end if;

    if new.assigned_at is null then
      new.assigned_at = now();
    end if;
  end if;

  -- Enforce mandatory next_followup_at when moving into funnel, meeting_booked, or pipeline
  if new.stage in ('funnel', 'meeting_booked', 'pipeline')
     and (old.stage is distinct from new.stage)
     and new.next_followup_at is null then
    raise exception 'Mandatory Gate: next_followup_at is required before updating lead stage to %.', new.stage;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_lead_rules on public.leads;
create trigger trg_enforce_lead_rules
  before insert or update on public.leads
  for each row execute function public.enforce_lead_rules();

-- ----------------------------------------------------------------------------
-- 3. Accountability Cron Function (7d / 30% / 40% + Conversion Gate)
--    Call via n8n daily cron or pg_cron: select public.run_accountability_check();
-- ----------------------------------------------------------------------------
create or replace function public.run_accountability_check()
returns jsonb language plpgsql security definer as $$
declare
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
  -- Step A: Flag enriched/assigned leads with no activity in 7 days as inactive
  update public.leads
  set is_inactive = true
  where assigned_to is not null
    and is_enriched = true
    and stage in ('new', 'funnel')
    and coalesce(last_activity_at, enriched_at, assigned_at, created_at) < now() - interval '7 days';

  -- Step B: Recalculate health & conversion per active sales rep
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
      -- Health drops as inactive ratio exceeds 30%
      if v_inactive_ratio > 30.0 then
        v_health := greatest(0.0, 100.0 - ((v_inactive_ratio - 30.0) * 2.0));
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
      is_enrichment_locked = (v_health < 40.0),
      is_assignment_locked = (v_health < 40.0 or (v_total_assigned >= 10 and v_conv_rate < v_rep.conversion_target))
    where id = v_rep.id;

    if v_health < 40.0 then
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

-- ----------------------------------------------------------------------------
-- 4. Manager Manual Lock Override RPC
-- ----------------------------------------------------------------------------
create or replace function public.override_rep_lock(
  p_rep_id uuid,
  p_reason text
)
returns void language plpgsql security definer as $$
declare
  v_caller_role public.user_role;
begin
  select role into v_caller_role from public.profiles where id = auth.uid();
  if v_caller_role <> 'manager' then
    raise exception 'Only managers can override rep locks.';
  end if;

  update public.profiles
  set is_enrichment_locked = false,
      is_assignment_locked = false
  where id = p_rep_id;

  insert into public.lock_overrides (rep_id, overridden_by, reason)
  values (p_rep_id, auth.uid(), p_reason);
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Row-Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_activities enable row level security;
alter table public.pipeline_deals enable row level security;
alter table public.lock_overrides enable row level security;

-- Helper function to get current user role
create or replace function public.current_user_role()
returns public.user_role language sql stable security definer as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles: everyone can read profiles; only manager can update lock/target fields
create policy "profiles_select_all" on public.profiles
  for select using (auth.uid() is not null);

create policy "profiles_update_manager" on public.profiles
  for update using (public.current_user_role() = 'manager');

-- Leads:
-- Manager & Lead Gen Admin can see/manage all leads
-- Sales Rep can only see & update leads assigned to them
create policy "leads_select_policy" on public.leads
  for select using (
    public.current_user_role() in ('manager', 'lead_gen_admin')
    or assigned_to = auth.uid()
  );

create policy "leads_insert_admin_manager" on public.leads
  for insert with check (
    public.current_user_role() in ('manager', 'lead_gen_admin')
  );

create policy "leads_update_policy" on public.leads
  for update using (
    public.current_user_role() in ('manager', 'lead_gen_admin')
    or assigned_to = auth.uid()
  );

-- Lead Activities:
-- Manager sees all; Rep/Admin sees activities on leads they can access
create policy "activities_select_policy" on public.lead_activities
  for select using (
    public.current_user_role() in ('manager', 'lead_gen_admin')
    or exists (
      select 1 from public.leads l
      where l.id = lead_activities.lead_id and l.assigned_to = auth.uid()
    )
  );

create policy "activities_insert_policy" on public.lead_activities
  for insert with check (
    user_id = auth.uid()
    and (
      public.current_user_role() in ('manager', 'lead_gen_admin')
      or exists (
        select 1 from public.leads l
        where l.id = lead_activities.lead_id and l.assigned_to = auth.uid()
      )
    )
  );

-- Pipeline Deals:
create policy "pipeline_select_policy" on public.pipeline_deals
  for select using (
    public.current_user_role() = 'manager'
    or owner_id = auth.uid()
  );

create policy "pipeline_insert_policy" on public.pipeline_deals
  for insert with check (
    public.current_user_role() = 'manager'
    or owner_id = auth.uid()
  );

create policy "pipeline_update_policy" on public.pipeline_deals
  for update using (
    public.current_user_role() = 'manager'
    or owner_id = auth.uid()
  );

-- Lock Overrides: Manager only
create policy "lock_overrides_manager" on public.lock_overrides
  for all using (public.current_user_role() = 'manager');

-- ----------------------------------------------------------------------------
-- 6. Explicit Role Grants (for Supabase REST / service_role & authenticated)
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select, insert, update on public.profiles, public.leads, public.lead_activities, public.pipeline_deals, public.lock_overrides to authenticated;
grant execute on function public.override_rep_lock(uuid, text) to authenticated;
