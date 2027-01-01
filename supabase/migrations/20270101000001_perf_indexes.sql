-- MyDync — Additive Performance Indexes (Zero Data Loss, Fully Idempotent)
-- Adds missing sync `(user_id, updated_at)` indexes, partial active-row indexes
-- matching actual `WHERE deleted_at IS NULL` filters/sorts, and foreign-key indexes.

-- 1. Missing sync `(user_id, updated_at)` indexes
create index if not exists idx_transaction_categories_user_updated
  on public.transaction_categories(user_id, updated_at);
create index if not exists idx_savings_goals_user_updated
  on public.savings_goals(user_id, updated_at);
create index if not exists idx_budgets_user_updated
  on public.budgets(user_id, updated_at);
create index if not exists idx_budget_items_user_updated
  on public.budget_items(user_id, updated_at);
create index if not exists idx_user_achievements_user_updated
  on public.user_achievements(user_id, updated_at);
create index if not exists idx_xp_events_user_updated
  on public.xp_events(user_id, updated_at);

-- 2. Partial active-row query & sort indexes (`WHERE deleted_at IS NULL`)
create index if not exists idx_tasks_active_user_due
  on public.tasks(user_id, due_at)
  where deleted_at is null and due_at is not null;
create index if not exists idx_tasks_active_user_status_sort
  on public.tasks(user_id, status, sort_order)
  where deleted_at is null;
create index if not exists idx_habits_active_user_routine_sort
  on public.habits(user_id, routine, sort_order)
  where deleted_at is null and archived_at is null;
create index if not exists idx_habits_active_calendar_reminders
  on public.habits(user_id)
  where deleted_at is null and archived_at is null and calendar_reminder = true;
create index if not exists idx_habit_logs_active_user_date
  on public.habit_logs(user_id, log_date)
  where deleted_at is null;
create index if not exists idx_focus_sessions_active_user_started
  on public.focus_sessions(user_id, started_at desc)
  where deleted_at is null;
create index if not exists idx_transactions_active_user_occurred
  on public.transactions(user_id, occurred_on desc)
  where deleted_at is null;
create index if not exists idx_transactions_active_user_type_occurred
  on public.transactions(user_id, type, occurred_on desc)
  where deleted_at is null;
create index if not exists idx_water_logs_active_user_logged
  on public.water_logs(user_id, logged_at desc)
  where deleted_at is null;
create index if not exists idx_sleep_logs_active_user_date
  on public.sleep_logs(user_id, sleep_date desc)
  where deleted_at is null;
create index if not exists idx_mood_logs_active_user_logged
  on public.mood_logs(user_id, logged_at desc)
  where deleted_at is null;
create index if not exists idx_diary_entries_active_user_date
  on public.diary_entries(user_id, entry_date desc)
  where deleted_at is null;
create index if not exists idx_xp_events_active_user
  on public.xp_events(user_id)
  where deleted_at is null;

-- Optional tables (created by later migrations such as 20261231000001_holidays_birthdays_push.sql):
-- guard with to_regclass() so this script succeeds cleanly on any migration state.
do $$
begin
  if to_regclass('public.birthdays') is not null then
    execute 'create index if not exists idx_birthdays_active_user on public.birthdays(user_id) where deleted_at is null';
  end if;
  if to_regclass('public.push_subscriptions') is not null then
    execute 'create index if not exists idx_push_subscriptions_active_user on public.push_subscriptions(user_id) where deleted_at is null';
  end if;
  if to_regclass('public.calendar_feeds') is not null then
    execute 'create index if not exists idx_calendar_feeds_user_updated on public.calendar_feeds(user_id, updated_at)';
  end if;
  if to_regclass('public.calendar_event_links') is not null then
    execute 'create index if not exists idx_calendar_event_links_user_updated on public.calendar_event_links(user_id, updated_at)';
  end if;
end $$;

-- 3. Foreign-key lookup & ON DELETE SET NULL acceleration
create index if not exists idx_tasks_subject_id
  on public.tasks(subject_id)
  where subject_id is not null;
create index if not exists idx_transactions_category_id
  on public.transactions(category_id)
  where category_id is not null;
create index if not exists idx_transactions_goal_id
  on public.transactions(goal_id)
  where goal_id is not null;
