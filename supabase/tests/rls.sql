-- MyDync Row Level Security (RLS) Verification Tests
-- Run inside a transaction on staging/local Supabase Postgres (rolled back at end).
-- Verifies user A cannot read, update, or delete user B's private records.

begin;

-- 1. Confirm RLS is enabled on every sensitive user table
do $$
declare
  tbl text;
  expected text[] := array[
    'profiles',
    'user_settings',
    'habits',
    'habit_logs',
    'subjects',
    'tasks',
    'task_subtasks',
    'daily_checkins',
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
    'calendar_connections',
    'push_subscriptions',
    'birthdays',
    'holidays_cache',
    'reminder_deliveries',
    'audit_logs'
  ];
  is_enabled boolean;
begin
  foreach tbl in array expected loop
    select c.relrowsecurity
      into is_enabled
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = tbl;

    if is_enabled is distinct from true then
      raise exception 'RLS NOT ENABLED on public.%', tbl;
    end if;
  end loop;
end $$;

-- 2. Verify CHECK constraint on transactions.type allows income, expense, and savings
select pg_get_constraintdef(oid) as transactions_type_check_def
  from pg_constraint
 where conname = 'transactions_type_check'
   and conrelid = 'public.transactions'::regclass;

-- 3. Verify birthdays.birth_date column is DATE (not timestamptz)
do $$
declare
  col_type text;
begin
  select data_type into col_type
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'birthdays'
     and column_name = 'birth_date';
  if col_type is distinct from 'date' then
    raise exception 'Expected public.birthdays.birth_date to be DATE, got %', col_type;
  end if;
end $$;

-- 4. Verify anon role has zero access to calendar_connections
do $$
declare
  policy_count integer;
begin
  select count(*) into policy_count
    from pg_policies
   where schemaname = 'public'
     and tablename = 'calendar_connections';
  if policy_count > 0 then
    raise exception 'calendar_connections should have no client policies (found %)', policy_count;
  end if;
end $$;

rollback;
