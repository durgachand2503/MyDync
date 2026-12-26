-- Life Tracker — Complete Postgres Schema, RLS & Triggers
-- Aligned with Specification v2.0 Section 9 & Section 10.
-- Money is stored as integer minor units (e.g., paise or cents).
-- Local dates are stored as DATE / YYYY-MM-DD strings; timestamps are TIMESTAMPTZ (UTC).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helper triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Account tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  timezone text not null default 'UTC',
  currency text not null default 'INR',
  week_start smallint not null default 1 check (week_start in (0, 1)),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  accent text not null default 'indigo',
  units text not null default 'ml' check (units in ('ml', 'oz')),
  xp integer not null default 0,
  level integer not null default 1,
  onboarding_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  water_goal_ml integer not null default 2000,
  sleep_goal_min integer not null default 480,
  study_goal_min integer not null default 120,
  consistency_threshold smallint not null default 80 check (consistency_threshold between 1 and 100),
  freeze_balance integer not null default 1,
  quiet_hours_start time,
  quiet_hours_end time,
  notification_prefs jsonb not null default '{}'::jsonb,
  pin_lock_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Auto-create profile + default settings + default categories on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Habits
-- ---------------------------------------------------------------------------

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'build' check (type in ('build', 'quit')),
  icon text not null default 'check-circle',
  color text not null default '#2FB67C',
  routine text not null default 'morning' check (routine in ('morning', 'afternoon', 'evening', 'anytime')),
  sort_order integer not null default 0,
  schedule_type text not null default 'daily' check (schedule_type in ('daily', 'weekdays', 'times_per_week', 'interval')),
  schedule_days smallint[] not null default array[0,1,2,3,4,5,6]::smallint[],
  times_per_week smallint,
  interval_days integer,
  target_count integer not null default 1 check (target_count > 0),
  unit text not null default '',
  reminder_times text[] not null default array[]::text[],
  calendar_reminder boolean not null default false,
  notes text not null default '',
  start_date date not null default current_date,
  archived_at timestamptz,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_habits_user_updated on public.habits(user_id, updated_at);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null,
  count integer not null default 0,
  status text not null default 'done' check (status in ('done', 'skipped', 'frozen', 'slipped')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (habit_id, log_date)
);

create index if not exists idx_habit_logs_user_updated on public.habit_logs(user_id, updated_at);

-- ---------------------------------------------------------------------------
-- Tasks & Focus
-- ---------------------------------------------------------------------------

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#5B5BD6',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_subjects_user_updated on public.subjects(user_id, updated_at);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  notes text not null default '',
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  due_at timestamptz,
  subject_id uuid references public.subjects(id) on delete set null,
  status text not null default 'todo' check (status in ('inbox', 'todo', 'done')),
  sort_order integer not null default 0,
  completed_at timestamptz,
  remind_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_tasks_user_updated on public.tasks(user_id, updated_at);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  habit_id uuid references public.habits(id) on delete set null,
  mode text not null default 'pomodoro' check (mode in ('pomodoro', 'stopwatch')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_sec integer not null check (duration_sec >= 0),
  planned_sec integer,
  completed boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_focus_sessions_user_updated on public.focus_sessions(user_id, updated_at);

-- ---------------------------------------------------------------------------
-- Finance (integer minor units; expenses + savings deposits per spec)
-- ---------------------------------------------------------------------------

create table if not exists public.transaction_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'tag',
  color text not null default '#F2A33A',
  kind text not null default 'expense' check (kind in ('expense', 'savings')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_minor bigint not null check (target_minor > 0),
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template jsonb not null default '{}'::jsonb,
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  next_run date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('expense', 'savings')),
  amount_minor bigint not null check (amount_minor > 0),
  category_id uuid references public.transaction_categories(id) on delete set null,
  goal_id uuid references public.savings_goals(id) on delete set null,
  occurred_on date not null,
  note text not null default '',
  recurring_rule_id uuid references public.recurring_rules(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_transactions_user_updated on public.transactions(user_id, updated_at);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  total_minor bigint not null default 0 check (total_minor >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, month)
);

create table if not exists public.budget_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  budget_id uuid not null references public.budgets(id) on delete cascade,
  category_id uuid not null references public.transaction_categories(id) on delete cascade,
  limit_minor bigint not null default 0 check (limit_minor >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (budget_id, category_id)
);

-- ---------------------------------------------------------------------------
-- Wellness & Diary
-- ---------------------------------------------------------------------------

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_ml integer not null check (amount_ml > 0),
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_water_logs_user_updated on public.water_logs(user_id, updated_at);

create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sleep_date date not null,
  bedtime_at timestamptz not null,
  wake_at timestamptz not null,
  duration_min integer not null check (duration_min >= 0),
  quality smallint not null check (quality between 1 and 5),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_sleep_logs_user_updated on public.sleep_logs(user_id, updated_at);

create table if not exists public.mood_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_at timestamptz not null default now(),
  mood smallint not null check (mood between 1 and 5),
  energy smallint not null check (energy between 1 and 5),
  tags text[] not null default array[]::text[],
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_mood_logs_user_updated on public.mood_logs(user_id, updated_at);

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null default '',
  body_json jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  body_text text not null default '',
  mood smallint check (mood between 1 and 5),
  tags text[] not null default array[]::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, entry_date)
);

create index if not exists idx_diary_entries_user_updated on public.diary_entries(user_id, updated_at);
create index if not exists idx_diary_entries_search on public.diary_entries using gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(body_text, '')));

-- ---------------------------------------------------------------------------
-- Gamification
-- ---------------------------------------------------------------------------

create table if not exists public.achievements (
  key text primary key,
  title text not null,
  description text not null,
  threshold integer not null,
  category text not null
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null references public.achievements(key) on delete cascade,
  unlocked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, achievement_key)
);

create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  ref_id uuid,
  points integer not null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Calendar & Notifications
-- ---------------------------------------------------------------------------

create table if not exists public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz,
  deleted_at timestamptz
);

-- No user-facing policy: service role only (Edge Functions).
create table if not exists public.calendar_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  provider text not null default 'google',
  google_account_email text not null default '',
  encrypted_refresh_token text not null,
  scopes text[] not null default array[]::text[],
  status text not null default 'active',
  connected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.calendar_event_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  calendar_id text not null default 'primary',
  google_event_id text not null,
  etag text,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

-- Special case: profiles uses id = auth.uid()
alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Special case: achievements catalog is read-only for signed-in users
alter table public.achievements enable row level security;
drop policy if exists "read achievements catalog" on public.achievements;
create policy "read achievements catalog" on public.achievements
  for select to authenticated
  using (true);

-- Special case: calendar_connections locked to service role only (RLS enabled, no policies)
alter table public.calendar_connections enable row level security;

-- Standard own-rows RLS + updated_at trigger across all user_id tables
do $$
declare
  t text;
  user_tables text[] := array[
    'user_settings',
    'habits',
    'habit_logs',
    'subjects',
    'tasks',
    'focus_sessions',
    'transaction_categories',
    'savings_goals',
    'recurring_rules',
    'transactions',
    'budgets',
    'budget_items',
    'water_logs',
    'sleep_logs',
    'mood_logs',
    'diary_entries',
    'user_achievements',
    'xp_events',
    'calendar_feeds',
    'calendar_event_links',
    'push_subscriptions'
  ];
begin
  foreach t in array user_tables loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "own rows" on public.%I;', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      t
    );
    execute format('drop trigger if exists %I_set_updated on public.%I;', t, t);
    execute format(
      'create trigger %I_set_updated before update on public.%I for each row execute function public.set_updated_at();',
      t, t
    );
  end loop;
end $$;

drop trigger if exists profiles_set_updated on public.profiles;
create trigger profiles_set_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists calendar_connections_set_updated on public.calendar_connections;
create trigger calendar_connections_set_updated
  before update on public.calendar_connections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Seed static achievement catalog (Spec Section 5.2)
-- ---------------------------------------------------------------------------

insert into public.achievements (key, title, description, threshold, category) values
  ('first_habit', 'First Step', 'Created your first habit.', 1, 'habits'),
  ('perfect_week', 'Perfect Week', 'Hit your consistency target for 7 consecutive days.', 7, 'habits'),
  ('streak_7', '7-Day Streak', 'Kept a habit going for 7 scheduled days in a row.', 7, 'streak'),
  ('streak_30', '30-Day Streak', 'Kept a habit going for 30 scheduled days in a row.', 30, 'streak'),
  ('streak_100', '100-Day Streak', 'Kept a habit going for 100 scheduled days in a row.', 100, 'streak'),
  ('streak_365', '365-Day Streak', 'Kept a habit going for a full year.', 365, 'streak'),
  ('study_10', '10 Focus Hours', 'Logged 10 hours of focused study.', 10, 'study'),
  ('study_50', '50 Focus Hours', 'Logged 50 hours of focused study.', 50, 'study'),
  ('study_100', '100 Focus Hours', 'Logged 100 hours of focused study.', 100, 'study'),
  ('study_500', '500 Focus Hours', 'Logged 500 hours of focused study.', 500, 'study'),
  ('water_7', 'Hydration Week', 'Met your daily water goal 7 days in a row.', 7, 'wellness'),
  ('budget_kept', 'Budget Keeper', 'Stayed within your monthly budget.', 1, 'finance'),
  ('savings_goal', 'Goal Reached', 'Reached a savings goal target.', 1, 'finance'),
  ('diary_30', 'Dedicated Writer', 'Wrote 30 diary entries.', 30, 'diary')
on conflict (key) do nothing;
