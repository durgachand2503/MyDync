-- MyDync — Approved Security Hardening Migration (Phases 2 & 3)
-- 1. Explicit TO authenticated per-command RLS on task_subtasks & daily_checkins
-- 2. Bound xp_events points & guard profiles.xp/level against direct client tampering
-- 3. Immutable append-only audit_logs table for account deletion / privileged mutations

-- 1. Explicit per-operation RLS policies
drop policy if exists "task_subtasks_own_all" on public.task_subtasks;
drop policy if exists "task_subtasks_select" on public.task_subtasks;
drop policy if exists "task_subtasks_insert" on public.task_subtasks;
drop policy if exists "task_subtasks_update" on public.task_subtasks;
drop policy if exists "task_subtasks_delete" on public.task_subtasks;

create policy "task_subtasks_select" on public.task_subtasks
  for select to authenticated using (auth.uid() = user_id);
create policy "task_subtasks_insert" on public.task_subtasks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "task_subtasks_update" on public.task_subtasks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "task_subtasks_delete" on public.task_subtasks
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "daily_checkins_own_all" on public.daily_checkins;
drop policy if exists "daily_checkins_select" on public.daily_checkins;
drop policy if exists "daily_checkins_insert" on public.daily_checkins;
drop policy if exists "daily_checkins_update" on public.daily_checkins;
drop policy if exists "daily_checkins_delete" on public.daily_checkins;

create policy "daily_checkins_select" on public.daily_checkins
  for select to authenticated using (auth.uid() = user_id);
create policy "daily_checkins_insert" on public.daily_checkins
  for insert to authenticated with check (auth.uid() = user_id);
create policy "daily_checkins_update" on public.daily_checkins
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "daily_checkins_delete" on public.daily_checkins
  for delete to authenticated using (auth.uid() = user_id);

-- 2. Bound xp_events points so malicious clients cannot insert extreme values
alter table public.xp_events
  drop constraint if exists xp_events_points_bounds;
alter table public.xp_events
  add constraint xp_events_points_bounds check (points >= 1 and points <= 100);

-- Recompute profiles.xp & level authoritatively when xp_events rows are inserted
create or replace function public.sync_profile_xp_from_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total_xp integer;
  lvl integer := 1;
  rem integer;
  need integer;
begin
  select coalesce(sum(points), 0)::integer
    into total_xp
    from public.xp_events
   where user_id = new.user_id and deleted_at is null;

  rem := total_xp;
  loop
    need := 100 + 50 * (lvl - 1);
    exit when rem < need;
    rem := rem - need;
    lvl := lvl + 1;
  end loop;

  update public.profiles
     set xp = total_xp,
         level = lvl
   where id = new.user_id;

  return new;
end;
$$;

drop trigger if exists trg_xp_events_sync_profile on public.xp_events;
create trigger trg_xp_events_sync_profile
  after insert on public.xp_events
  for each row execute function public.sync_profile_xp_from_event();

-- Prevent direct client edits to profiles.xp or profiles.level outside service role / trigger
create or replace function public.guard_profile_xp_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('role', true) = 'authenticated'
     and pg_trigger_depth() = 1
     and (new.xp is distinct from old.xp or new.level is distinct from old.level) then
    new.xp := old.xp;
    new.level := old.level;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_xp on public.profiles;
create trigger trg_guard_profile_xp
  before update on public.profiles
  for each row execute function public.guard_profile_xp_columns();

-- 3. Immutable append-only audit_logs table (writes via service role / Edge Functions only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_actor_created
  on public.audit_logs(actor_id, created_at desc);

alter table public.audit_logs enable row level security;

drop policy if exists "audit_logs_read_own" on public.audit_logs;
create policy "audit_logs_read_own" on public.audit_logs
  for select to authenticated using (auth.uid() = actor_id);
