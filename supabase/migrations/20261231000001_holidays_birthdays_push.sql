-- MyDync — Calendar Holidays, Birthdays (DATE only), Web Push Dedupe & Google Sync Links
-- Idempotent migration. All user data strictly protected by Row Level Security (TO authenticated).

-- 1. User Birthdays (stored strictly as calendar DATE — NEVER timestamptz!)
create table if not exists public.birthdays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  birth_date date not null,
  birth_year smallint check (birth_year is null or birth_year between 1900 and 2100),
  has_year boolean not null default false,
  is_self boolean not null default false,
  note text not null default '',
  remind_offsets smallint[] not null default array[7, 1, 0]::smallint[],
  google_contact_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_birthdays_user_updated on public.birthdays(user_id, updated_at);
create unique index if not exists idx_birthdays_user_google_contact
  on public.birthdays(user_id, google_contact_id)
  where google_contact_id is not null and deleted_at is null;

alter table public.birthdays enable row level security;

drop policy if exists "birthdays_select_own" on public.birthdays;
drop policy if exists "birthdays_insert_own" on public.birthdays;
drop policy if exists "birthdays_update_own" on public.birthdays;
drop policy if exists "birthdays_delete_own" on public.birthdays;

create policy "birthdays_select_own" on public.birthdays
  for select to authenticated using (auth.uid() = user_id);
create policy "birthdays_insert_own" on public.birthdays
  for insert to authenticated with check (auth.uid() = user_id);
create policy "birthdays_update_own" on public.birthdays
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "birthdays_delete_own" on public.birthdays
  for delete to authenticated using (auth.uid() = user_id);

drop trigger if exists birthdays_set_updated on public.birthdays;
create trigger birthdays_set_updated
  before insert or update on public.birthdays
  for each row execute function public.set_updated_at();

-- 2. Cached Public Holidays (populated by service-role Edge Function `public-holidays`)
create table if not exists public.holidays_cache (
  id uuid primary key default gen_random_uuid(),
  region_code text not null,
  holiday_date date not null,
  name text not null,
  local_name text not null default '',
  description text not null default '',
  holiday_type text not null default 'public' check (holiday_type in ('public', 'regional', 'observance')),
  source text not null default 'google-ics',
  fetched_at timestamptz not null default now(),
  unique (region_code, holiday_date, name)
);

create index if not exists idx_holidays_cache_region_date
  on public.holidays_cache(region_code, holiday_date);

alter table public.holidays_cache enable row level security;

drop policy if exists "holidays_cache_read_authenticated" on public.holidays_cache;
create policy "holidays_cache_read_authenticated" on public.holidays_cache
  for select to authenticated using (true);

-- 3. Immutable Reminder Delivery Dedupe Log (prevents duplicate Web Push across retries/devices)
create table if not exists public.reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dedupe_key text not null,
  channel text not null default 'web_push' check (channel in ('web_push', 'in_app', 'native_alarm')),
  delivered_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);

create index if not exists idx_reminder_deliveries_user_time
  on public.reminder_deliveries(user_id, delivered_at desc);

alter table public.reminder_deliveries enable row level security;

drop policy if exists "reminder_deliveries_select_own" on public.reminder_deliveries;
create policy "reminder_deliveries_select_own" on public.reminder_deliveries
  for select to authenticated using (auth.uid() = user_id);

-- 4. Deduplicate Google Calendar event links cleanly for two-way sync
create unique index if not exists idx_calendar_event_links_user_google_event
  on public.calendar_event_links(user_id, google_event_id)
  where deleted_at is null;

create unique index if not exists idx_calendar_event_links_user_task
  on public.calendar_event_links(user_id, task_id)
  where task_id is not null and deleted_at is null;

-- 5. Add region setting on user_settings (nullable safe default IN-AP)
alter table public.user_settings
  add column if not exists holiday_region text not null default 'IN-AP';

-- 6. Add birthdays to Supabase Realtime safely
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.birthdays;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
