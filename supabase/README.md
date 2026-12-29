# ScalePods Sales CRM — Supabase Setup

Copy and paste these SQL scripts into your **Supabase Dashboard → SQL Editor** in order:

1. **`001_schema.sql`** — Creates enums, `profiles`, `leads` (with email/LinkedIn/phone deduplication indexes), `lead_activities` (mandatory comment + next follow-up gate), `pipeline_deals`, and `lock_overrides`.
2. **`002_rules_and_rls.sql`** — Creates:
   - `sync_lead_on_activity` trigger (auto-increments `call_count`, updates `last_call_at`, `last_outcome`, `next_followup_at`, clears `is_inactive`).
   - `enforce_lead_rules` trigger (blocks assigning to locked reps; enforces `next_followup_at` on stage transitions).
   - `run_accountability_check()` RPC (7-day inactivity flag, 30% inactive threshold, <40% health lock, conversion target check).
   - `override_rep_lock(p_rep_id, p_reason)` RPC (Manager-only manual override).
   - Row-Level Security (RLS) policies for `lead_gen_admin` (Palki), `sales_rep` (Divit, Rakshan, +1, scaling to 5–10), and `manager` (Adnan).
3. **`003_seed_users.sql`** — Auto-syncs `auth.users` into `public.profiles` with the right roles (`adnan@scalepods.co` → `manager`, `palki@scalepods.co` → `lead_gen_admin`, `divit@scalepods.co` / `rakshan@scalepods.co` → `sales_rep`). After running this, create the 4 users in **Supabase Dashboard → Authentication → Users → Add User** (with **Auto Confirm User** checked).

## Optional: Run Accountability Check inside Supabase (`pg_cron`)
If you enable the `pg_cron` extension in Supabase (**Database → Extensions**), you can run the accountability check daily at 8:00 AM UTC directly in Postgres (or trigger it from the `n8n` workflow `06_accountability_cron_and_proposal_nudge.json`):

```sql
select cron.schedule(
  'scalepods-daily-accountability',
  '0 8 * * *',
  $$select public.run_accountability_check();$$
);
```
