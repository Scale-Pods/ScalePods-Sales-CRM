-- ============================================================================
-- ScalePods AI Sales CRM - 003: Auth User -> Profiles Auto-Sync & Team Seed
-- Run this in Supabase SQL Editor AFTER 002_rules_and_rls.sql.
-- ============================================================================

-- 1. Auto-create public.profiles row whenever a user is created in Supabase Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role public.user_role := 'sales_rep';
  v_name text;
begin
  -- Assign role by email (or user_metadata.role if provided)
  if lower(new.email) = 'adnan@scalepods.co' then
    v_role := 'manager';
    v_name := coalesce(new.raw_user_meta_data->>'full_name', 'Adnan Shaikh');
  elsif lower(new.email) = 'palki@scalepods.co' then
    v_role := 'lead_gen_admin';
    v_name := coalesce(new.raw_user_meta_data->>'full_name', 'Palki');
  elsif lower(new.email) = 'divit@scalepods.co' then
    v_role := 'sales_rep';
    v_name := coalesce(new.raw_user_meta_data->>'full_name', 'Divit');
  elsif lower(new.email) = 'rakshan@scalepods.co' then
    v_role := 'sales_rep';
    v_name := coalesce(new.raw_user_meta_data->>'full_name', 'Rakshan');
  else
    v_role := coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'sales_rep');
    v_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (new.id, v_name, lower(new.email), v_role)
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email,
        role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Backfill if you already created any of these 4 users in Auth -> Users
insert into public.profiles (id, full_name, email, role)
select
  u.id,
  case lower(u.email)
    when 'adnan@scalepods.co' then 'Adnan Shaikh'
    when 'palki@scalepods.co' then 'Palki'
    when 'divit@scalepods.co' then 'Divit'
    when 'rakshan@scalepods.co' then 'Rakshan'
    else split_part(u.email, '@', 1)
  end,
  lower(u.email),
  case lower(u.email)
    when 'adnan@scalepods.co' then 'manager'::public.user_role
    when 'palki@scalepods.co' then 'lead_gen_admin'::public.user_role
    else 'sales_rep'::public.user_role
  end
from auth.users u
on conflict (id) do update
  set role = excluded.role,
      full_name = excluded.full_name;
