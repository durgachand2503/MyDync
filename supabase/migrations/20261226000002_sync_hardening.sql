-- Life Tracker — Sync Hardening Migration
-- 1. Make set_updated_at() run BEFORE INSERT OR UPDATE so the Postgres server clock
--    is always authoritative (eliminates cross-device clock skew skipping rows).
-- 2. Ensure profiles.currency defaults to INR.
-- 3. Add all user-synced tables to the supabase_realtime publication for instant
--    cross-device updates between laptop and mobile.

alter table public.profiles alter column currency set default 'INR';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
  sync_tables text[] := array[
    'profiles',
    'user_settings',
    'habits',
    'habit_logs',
    'subjects',
    'tasks',
    'focus_sessions',
    'transaction_categories',
    'savings_goals',
    'transactions',
    'budgets',
    'budget_items',
    'water_logs',
    'sleep_logs',
    'mood_logs',
    'diary_entries',
    'user_achievements',
    'xp_events',
    'calendar_feeds'
  ];
begin
  foreach t in array sync_tables loop
    execute format('drop trigger if exists %I_set_updated on public.%I;', t, t);
    execute format(
      'create trigger %I_set_updated before insert or update on public.%I for each row execute function public.set_updated_at();',
      t, t
    );

    -- Safely add to supabase_realtime publication if not already a member
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
       and not exists (
         select 1
         from pg_publication_tables
         where pubname = 'supabase_realtime'
           and schemaname = 'public'
           and tablename = t
       ) then
      execute format('alter publication supabase_realtime add table public.%I;', t);
    end if;
  end loop;
end $$;
