// Core TypeScript domain types matching Spec v2.0 Section 9 (Supabase Postgres)

export type ThemeMode = 'light' | 'dark' | 'system';
export type WaterUnit = 'ml' | 'oz';
export type HabitType = 'build' | 'quit';
export type HabitRoutine = 'morning' | 'afternoon' | 'evening' | 'anytime';
export type HabitScheduleType = 'daily' | 'weekdays' | 'times_per_week' | 'interval';
export type HabitLogStatus = 'done' | 'skipped' | 'frozen' | 'slipped';
export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'inbox' | 'todo' | 'done';
export type FocusMode = 'pomodoro' | 'stopwatch';
export type TransactionType = 'expense' | 'savings' | 'income';

export interface SyncMetadata {
  id: string;
  user_id: string;
  created_at: string; // ISO UTC
  updated_at: string; // ISO UTC
  deleted_at: string | null;
}

export interface Profile {
  id: string; // auth user id
  display_name: string;
  avatar_url: string | null;
  timezone: string;
  currency: string;
  week_start: 0 | 1;
  theme: ThemeMode;
  accent: string;
  units: WaterUnit;
  xp: number;
  level: number;
  onboarding_done: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface UserSettings extends SyncMetadata {
  water_goal_ml: number;
  sleep_goal_min: number;
  study_goal_min: number;
  consistency_threshold: number;
  freeze_balance: number;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  notification_prefs: Record<string, boolean>;
  pin_lock_enabled: boolean;
}

export interface Habit extends SyncMetadata {
  name: string;
  type: HabitType;
  icon: string;
  color: string;
  routine: HabitRoutine;
  sort_order: number;
  schedule_type: HabitScheduleType;
  schedule_days: number[]; // 0=Sun..6=Sat
  times_per_week: number | null;
  interval_days: number | null;
  target_count: number;
  unit: string;
  reminder_times: string[];
  calendar_reminder: boolean;
  notes: string;
  start_date: string; // YYYY-MM-DD
  archived_at: string | null;
  current_streak: number;
  longest_streak: number;
}

export interface HabitLog extends SyncMetadata {
  habit_id: string;
  log_date: string; // YYYY-MM-DD
  count: number;
  status: HabitLogStatus;
  note: string;
}

export interface Subject extends SyncMetadata {
  name: string;
  color: string;
}

export interface Task extends SyncMetadata {
  title: string;
  notes: string;
  priority: TaskPriority;
  due_at: string | null; // ISO UTC
  scheduled_date?: string | null; // Optional YYYY-MM-DD (derived from due_at if absent)
  scheduled_time?: string | null; // Optional HH:MM
  duration_min?: number | null;
  subject_id: string | null;
  status: TaskStatus;
  sort_order: number;
  completed_at: string | null;
  remind_at: string | null;
}

export interface TaskSubtask extends SyncMetadata {
  task_id: string;
  title: string;
  done: boolean;
  sort_order: number;
}

export interface DailyChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface DailyCheckin extends SyncMetadata {
  checkin_date: string; // YYYY-MM-DD
  water_drops: number;
  water_goal_drops: number;
  mood: number | null;
  energy: number | null;
  checklist: DailyChecklistItem[];
  notes: string;
}

export interface FocusSession extends SyncMetadata {
  subject_id: string | null;
  task_id: string | null;
  habit_id: string | null;
  mode: FocusMode;
  started_at: string; // ISO UTC
  ended_at: string; // ISO UTC
  duration_sec: number;
  planned_sec: number | null;
  completed: boolean;
  note: string;
}

export interface TransactionCategory extends SyncMetadata {
  name: string;
  icon: string;
  color: string;
  kind: TransactionType;
  is_default: boolean;
}

export interface SavingsGoal extends SyncMetadata {
  name: string;
  target_minor: number;
  deadline: string | null; // YYYY-MM-DD
}

export interface Transaction extends SyncMetadata {
  type: TransactionType;
  amount_minor: number;
  category_id: string | null;
  goal_id: string | null;
  occurred_on: string; // YYYY-MM-DD
  note: string;
  recurring_rule_id: string | null;
}

export interface Budget extends SyncMetadata {
  month: string; // YYYY-MM
  total_minor: number;
}

export interface BudgetItem extends SyncMetadata {
  budget_id: string;
  category_id: string;
  limit_minor: number;
}

export interface WaterLog extends SyncMetadata {
  amount_ml: number;
  logged_at: string; // ISO UTC
}

export interface SleepLog extends SyncMetadata {
  sleep_date: string; // YYYY-MM-DD
  bedtime_at: string; // ISO UTC
  wake_at: string; // ISO UTC
  duration_min: number;
  quality: 1 | 2 | 3 | 4 | 5;
  note: string;
}

export interface MoodLog extends SyncMetadata {
  logged_at: string; // ISO UTC
  mood: 1 | 2 | 3 | 4 | 5;
  energy: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  note: string;
}

export interface DiaryEntry extends SyncMetadata {
  entry_date: string; // YYYY-MM-DD
  title: string;
  body_json: Record<string, unknown>;
  body_text: string;
  mood: 1 | 2 | 3 | 4 | 5 | null;
  tags: string[];
}

export interface Achievement {
  key: string;
  title: string;
  description: string;
  threshold: number;
  category: string;
}

export interface UserAchievement extends SyncMetadata {
  achievement_key: string;
  unlocked_at: string;
}

export interface XpEvent extends SyncMetadata {
  source: string;
  ref_id: string | null;
  points: number;
  occurred_at: string;
}

export interface CalendarFeed extends SyncMetadata {
  token_hash: string;
  revoked_at: string | null;
}

export type SyncTableName =
  | 'user_settings'
  | 'habits'
  | 'habit_logs'
  | 'subjects'
  | 'tasks'
  | 'focus_sessions'
  | 'transaction_categories'
  | 'savings_goals'
  | 'transactions'
  | 'budgets'
  | 'budget_items'
  | 'water_logs'
  | 'sleep_logs'
  | 'mood_logs'
  | 'diary_entries'
  | 'user_achievements'
  | 'xp_events'
  | 'calendar_feeds';

export interface OutboxEntry {
  id?: number;
  operation: 'upsert' | 'delete';
  table: SyncTableName;
  row_id: string;
  payload: Record<string, unknown>;
  attempt_count: number;
  created_at: string;
  last_error?: string;
}

export interface SyncMeta {
  key: string;
  value: string;
}
