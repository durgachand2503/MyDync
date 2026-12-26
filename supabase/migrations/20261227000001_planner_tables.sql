-- MyDync — Planner Integration Migration (task_subtasks, daily_checkins, task duration/schedule helpers)
-- Idempotent & safe to run in Supabase SQL Editor after 20261226000001 and 20261226000002.

-- 1. Optional planner columns on public.tasks (nullable so existing rows remain valid)
alter table public.tasks
  add column if not exists scheduled_date date,
  add column if not exists scheduled_time text,
  add column if not exists duration_min integer check (duration_min is null or duration_min > 0);

create index if not exists idx_tasks_user_scheduled_date
  on public.tasks(user_id, scheduled_date)
  where deleted_at is null;

-- 2. Dedicated task_subtasks table
create table if not exists public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_task_subtasks_user_task
  on public.task_subtasks(user_id, task_id);

create index if not exists idx_task_subtasks_user_updated
  on public.task_subtasks(user_id, updated_at);

alter table public.task_subtasks enable row level security;

drop policy if exists "task_subtasks_own_all" on public.task_subtasks;
create policy "task_subtasks_own_all" on public.task_subtasks
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists trg_task_subtasks_updated_at on public.task_subtasks;
create trigger trg_task_subtasks_updated_at
  before insert or update on public.task_subtasks
  for each row execute function public.set_updated_at();

-- 3. Dedicated daily_checkins table (keyed by user_id + checkin_date)
create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null,
  water_drops smallint not null default 0 check (water_drops between 0 and 20),
  water_goal_drops smallint not null default 8 check (water_goal_drops between 1 and 20),
  mood smallint check (mood is null or mood between 1 and 5),
  energy smallint check (energy is null or energy between 1 and 5),
  checklist jsonb not null default '[]'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, checkin_date)
);

create index if not exists idx_daily_checkins_user_updated
  on public.daily_checkins(user_id, updated_at);

alter table public.daily_checkins enable row level security;

drop policy if exists "daily_checkins_own_all" on public.daily_checkins;
create policy "daily_checkins_own_all" on public.daily_checkins
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists trg_daily_checkins_updated_at on public.daily_checkins;
create trigger trg_daily_checkins_updated_at
  before insert or update on public.daily_checkins
  for each row execute function public.set_updated_at();

-- 4. Enable Supabase Realtime for new planner tables (safe if already added)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.task_subtasks;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.daily_checkins;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
