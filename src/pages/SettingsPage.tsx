import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  Calendar,
  Check,
  Copy,
  Database,
  Download,
  Lock,
  LogOut,
  Moon,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import { db } from '@/db';
import {
  addFinanceCategory,
  addSubject,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
} from '@/db/actions';
import { useTimerStore, useUIStore } from '@/store';
import {
  THEME_LIST,
  applyThemeWorldToDom,
  readThemeWorldFromPrefs,
  withThemeWorldPref,
  type ThemeWorld,
} from '@/themes/themes';
import { runSyncNow, SYNC_TABLES } from '@/sync/engine';
import { levelFromXp } from '@/lib/analytics';
import { currentMonthStr } from '@/lib/dates';
import { requestNotificationPermission } from '@/lib/notifications';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  downloadTextFile,
  generateFeedToken,
  getBrowserTimezone,
  sha256Hex,
  uuid,
} from '@/lib/utils';
import { buildFullIcsExport } from '@/lib/calendar';
import type { TransactionCategory, TransactionType, WaterUnit } from '@/types';
import { Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { clearPinSession, hasConfiguredPin, PIN_HASH_KEY } from '@/components/ui/PinGate';
import { THEMES } from '@/themes/themes';

type SettingsTab =
  | 'general'
  | 'goals'
  | 'categories'
  | 'calendar'
  | 'notifications'
  | 'security'
  | 'data';

const TABS: Array<{ key: SettingsTab; label: string; icon: typeof SlidersHorizontal }> = [
  { key: 'general', label: 'General', icon: SlidersHorizontal },
  { key: 'goals', label: 'Goals & Timer', icon: Target },
  { key: 'categories', label: 'Categories', icon: Tag },
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'security', label: 'Security', icon: Lock },
  { key: 'data', label: 'Data & Backup', icon: Database },
];

const ACCENT_OPTIONS = [
  { key: 'indigo', label: 'Indigo', swatch: '#5B5BD6' },
  { key: 'emerald', label: 'Emerald', swatch: '#2FB67C' },
  { key: 'sky', label: 'Sky', swatch: '#3AA7E8' },
  { key: 'amber', label: 'Amber', swatch: '#D98218' },
  { key: 'rose', label: 'Rose', swatch: '#E5648B' },
  { key: 'violet', label: 'Violet', swatch: '#8E4EC6' },
];

const CATEGORY_COLORS = [
  '#F2A33A',
  '#E5484D',
  '#E5648B',
  '#5B5BD6',
  '#3AA7E8',
  '#2FB67C',
  '#8E4EC6',
  '#6E7781',
];

const TIMEZONE_OPTIONS = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Europe/Zurich',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Australia/Sydney',
  'Pacific/Auckland',
  'UTC',
];

const NOTIFICATION_TOPICS: Array<{ key: string; label: string; description: string }> = [
  { key: 'habits', label: 'Habit reminders', description: 'Gentle nudges for scheduled habits' },
  { key: 'water', label: 'Hydration reminders', description: 'Spaced reminders until you hit your goal' },
  { key: 'tasks', label: 'Task due alerts', description: 'Heads up before tasks are due' },
  { key: 'focus', label: 'Focus timer phases', description: 'When a Pomodoro or break finishes' },
  { key: 'mood', label: 'Daily mood check-in', description: 'One quiet prompt to log mood & energy' },
  { key: 'budget', label: 'Budget alerts', description: 'Warn at 80% and 100% of monthly limits' },
  { key: 'weekly_review', label: 'Weekly review', description: 'Sunday summary of your week' },
];

function getNotifPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function SettingsPage() {
  const { userId, email, isLocalPreview, refreshProfile, signOut } = useAuth();
  const { profile, settings, categories, subjects, transactions, tasks, focusSessions, habits } =
    useUserData();
  const {
    theme,
    themeWorld,
    setThemeWorld,
    setThemeShowcaseOpen,
    syncStatus,
    lastSyncedAt,
    lastSyncError,
    pushToast,
  } = useUIStore();
  const timer = useTimerStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramTab = searchParams.get('tab') as SettingsTab | null;
  const activeTab: SettingsTab = TABS.some((t) => t.key === paramTab) ? (paramTab as SettingsTab) : 'general';
  const setTab = (next: SettingsTab) => setSearchParams(next === 'general' ? {} : { tab: next }, { replace: true });

  const outboxCount = useLiveQuery(() => db.outbox.count(), [], 0);
  const activeFeeds = useLiveQuery(
    () =>
      userId
        ? db.calendar_feeds
            .where('user_id')
            .equals(userId)
            .filter((f) => !f.deleted_at && !f.revoked_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  // Profile & general state
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [accent, setAccent] = useState(profile?.accent ?? 'indigo');
  const [currency, setCurrency] = useState(profile?.currency ?? 'INR');
  const [units, setUnits] = useState<WaterUnit>(profile?.units ?? 'ml');
  const [weekStart, setWeekStart] = useState<0 | 1>(profile?.week_start ?? 1);
  const [timezone, setTimezone] = useState(profile?.timezone ?? getBrowserTimezone());
  const [savingGeneral, setSavingGeneral] = useState(false);

  // Goals & timer state
  const [waterGoal, setWaterGoal] = useState(String(settings?.water_goal_ml ?? 2000));
  const [sleepGoal, setSleepGoal] = useState(String((settings?.sleep_goal_min ?? 480) / 60));
  const [studyGoal, setStudyGoal] = useState(String(settings?.study_goal_min ?? 120));
  const [consistency, setConsistency] = useState(String(settings?.consistency_threshold ?? 80));

  // Notification state
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(getNotifPermission);
  const [quietStart, setQuietStart] = useState(settings?.quiet_hours_start ?? '22:30');
  const [quietEnd, setQuietEnd] = useState(settings?.quiet_hours_end ?? '07:00');
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>(settings?.notification_prefs ?? {});

  // Categories & subjects state
  const [newCatName, setNewCatName] = useState('');
  const [newCatKind, setNewCatKind] = useState<TransactionType>('expense');
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLORS[0]);
  const [editingCat, setEditingCat] = useState<TransactionCategory | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState(CATEGORY_COLORS[0]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(CATEGORY_COLORS[3]);

  // Calendar state
  const [feedUrl, setFeedUrl] = useState<string | null>(null);

  // Security / Delete modal state
  const [pinInput, setPinInput] = useState('');
  const [pinConfigured, setPinConfigured] = useState(hasConfiguredPin);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setAccent(profile.accent || 'indigo');
      setCurrency(profile.currency);
      setUnits(profile.units);
      setWeekStart(profile.week_start);
      setTimezone(profile.timezone || getBrowserTimezone());
    }
  }, [profile]);

  useEffect(() => {
    if (settings) {
      setWaterGoal(String(settings.water_goal_ml));
      setSleepGoal(String(settings.sleep_goal_min / 60));
      setStudyGoal(String(settings.study_goal_min));
      setConsistency(String(settings.consistency_threshold));
      setQuietStart(settings.quiet_hours_start ?? '');
      setQuietEnd(settings.quiet_hours_end ?? '');
      setNotifPrefs(settings.notification_prefs ?? {});
    }
  }, [settings]);

  const tzList = TIMEZONE_OPTIONS.includes(timezone)
    ? TIMEZONE_OPTIONS
    : [timezone, ...TIMEZONE_OPTIONS];

  const syncProfileToCloud = async (patch: Record<string, unknown>) => {
    if (userId && isSupabaseConfigured && supabase && !isLocalPreview) {
      await supabase.from('profiles').update(patch).eq('id', userId);
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !profile) return;
    setSavingGeneral(true);
    const now = new Date().toISOString();
    const nextProfile = {
      ...profile,
      display_name: displayName.trim() || profile.display_name,
      theme,
      accent,
      currency,
      units,
      week_start: weekStart,
      timezone,
      updated_at: now,
    };
    await db.profiles.put(nextProfile);
    document.documentElement.dataset.accent = accent;
    await syncProfileToCloud({
      display_name: nextProfile.display_name,
      theme: nextProfile.theme,
      accent: nextProfile.accent,
      currency: nextProfile.currency,
      units: nextProfile.units,
      week_start: nextProfile.week_start,
      timezone: nextProfile.timezone,
    });
    await refreshProfile();
    setSavingGeneral(false);
    pushToast({ title: 'Preferences saved', variant: 'success' });
  };

  const handleThemeWorldPick = async (world: ThemeWorld) => {
    setThemeWorld(world);
    applyThemeWorldToDom(world);
    if (settings) {
      await putAndQueue('user_settings', {
        ...settings,
        notification_prefs: withThemeWorldPref(settings.notification_prefs, world),
      });
    }
    pushToast({
      title: `Theme set to ${THEME_LIST.find((t) => t.id === world)?.name ?? world}`,
      variant: 'success',
    });
  };

  const handleAccentQuickPick = async (nextAccent: string) => {
    setAccent(nextAccent);
    document.documentElement.dataset.accent = nextAccent;
    if (profile) {
      await db.profiles.put({ ...profile, accent: nextAccent, updated_at: new Date().toISOString() });
      await syncProfileToCloud({ accent: nextAccent });
      await refreshProfile();
    }
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await putAndQueue('user_settings', {
      ...settings,
      water_goal_ml: Math.max(500, Number(waterGoal) || 2000),
      sleep_goal_min: Math.max(180, Math.round((Number(sleepGoal) || 8) * 60)),
      study_goal_min: Math.max(15, Number(studyGoal) || 120),
      consistency_threshold: Math.min(100, Math.max(1, Number(consistency) || 80)),
    });
    pushToast({ title: 'Daily goals updated', variant: 'success' });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const dup = categories.some(
      (c) => c.kind === newCatKind && c.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (dup) {
      pushToast({ title: `"${trimmed}" already exists in ${newCatKind}.`, variant: 'danger' });
      return;
    }
    await addFinanceCategory(userId, {
      name: trimmed,
      icon: 'tag',
      color: newCatColor,
      kind: newCatKind,
      is_default: false,
    });
    setNewCatName('');
    pushToast({ title: `Added "${trimmed}"`, variant: 'success' });
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editCatName.trim()) return;
    await putAndQueue('transaction_categories', {
      ...editingCat,
      name: editCatName.trim(),
      color: editCatColor,
    });
    setEditingCat(null);
    pushToast({ title: 'Category updated', variant: 'success' });
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newSubjectName.trim()) return;
    const trimmed = newSubjectName.trim();
    if (subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      pushToast({ title: `"${trimmed}" already exists.`, variant: 'danger' });
      return;
    }
    await addSubject(userId, trimmed, newSubjectColor);
    setNewSubjectName('');
    pushToast({ title: `Added subject "${trimmed}"`, variant: 'success' });
  };

  const handleGenerateFeed = async () => {
    if (!userId) return;
    const token = generateFeedToken();
    const tokenHash = await sha256Hex(token);
    const now = new Date().toISOString();
    await putAndQueue('calendar_feeds', {
      id: uuid(),
      user_id: userId,
      token_hash: tokenHash,
      revoked_at: null,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });
    const base =
      (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
      'https://<project-ref>.supabase.co';
    setFeedUrl(`${base}/functions/v1/ics-feed?token=${token}`);
    pushToast({ title: 'Private calendar link generated', variant: 'success' });
  };

  const handleRevokeFeeds = async () => {
    if (activeFeeds.length === 0) return;
    const now = new Date().toISOString();
    await Promise.all(
      activeFeeds.map((f) => putAndQueue('calendar_feeds', { ...f, revoked_at: now })),
    );
    setFeedUrl(null);
    pushToast({ title: 'All calendar feed links revoked', variant: 'success' });
  };

  const handleSaveNotifications = async () => {
    if (!settings) return;
    const existingWorld = readThemeWorldFromPrefs(settings.notification_prefs);
    const nextPrefs = existingWorld
      ? withThemeWorldPref(notifPrefs, existingWorld)
      : notifPrefs;
    await putAndQueue('user_settings', {
      ...settings,
      quiet_hours_start: quietStart || null,
      quiet_hours_end: quietEnd || null,
      notification_prefs: nextPrefs,
    });
    pushToast({ title: 'Notification settings saved', variant: 'success' });
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    pushToast({
      title:
        perm === 'granted'
          ? 'Notifications enabled'
          : perm === 'unsupported'
            ? 'Notifications are not supported in this browser.'
            : 'Notification permission was denied.',
    });
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const clean = pinInput.trim();
    if (clean.length < 4 || clean.length > 6 || !/^\d+$/.test(clean)) {
      pushToast({ title: 'PIN must be 4 to 6 digits.', variant: 'danger' });
      return;
    }
    const hash = await sha256Hex(clean);
    localStorage.setItem(PIN_HASH_KEY, hash);
    clearPinSession();
    setPinConfigured(true);
    setPinInput('');
    await putAndQueue('user_settings', { ...settings, pin_lock_enabled: true });
    pushToast({ title: 'PIN lock enabled for Diary and Finance', variant: 'success' });
  };

  const handleRemovePin = async () => {
    if (!settings) return;
    localStorage.removeItem(PIN_HASH_KEY);
    clearPinSession();
    setPinConfigured(false);
    await putAndQueue('user_settings', { ...settings, pin_lock_enabled: false });
    pushToast({ title: 'PIN lock disabled' });
  };

  const handleExportJson = async () => {
    const dump: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    for (const table of db.tables) {
      if (table.name === 'outbox' || table.name === 'sync_meta') continue;
      dump[table.name] = await table.toArray();
    }
    downloadTextFile('mydync-backup.json', JSON.stringify(dump, null, 2));
    pushToast({ title: 'JSON backup downloaded', variant: 'success' });
  };

  const handleExportFinanceCsv = () => {
    const header = 'date,type,category,amount_minor,note';
    const rows = transactions
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
      .map((t) => {
        const cat = categories.find((c) => c.id === t.category_id)?.name ?? '';
        return `${t.occurred_on},${t.type},"${cat}",${t.amount_minor},"${t.note.replaceAll('"', '""')}"`;
      });
    downloadTextFile(
      `mydync-finance-${currentMonthStr()}.csv`,
      [header, ...rows].join('\n'),
      'text/csv',
    );
    pushToast({ title: 'Finance CSV downloaded', variant: 'success' });
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown[]>;
      const syncable = new Set<string>(SYNC_TABLES);
      const now = new Date().toISOString();
      for (const table of db.tables) {
        if (table.name === 'outbox' || table.name === 'sync_meta') continue;
        const rows = parsed[table.name];
        if (Array.isArray(rows) && rows.length > 0) {
          await table.bulkPut(rows as never[]);
          if (syncable.has(table.name) && userId && !isLocalPreview) {
            await db.outbox.bulkAdd(
              rows.map((r) => ({
                operation: 'upsert' as const,
                table: table.name as (typeof SYNC_TABLES)[number],
                row_id: String((r as { id?: string }).id ?? ''),
                payload: r as Record<string, unknown>,
                attempt_count: 0,
                created_at: now,
              })),
            );
          }
        }
      }
      if (userId && !isLocalPreview) {
        void runSyncNow(userId, { fullRepair: true });
      }
      pushToast({ title: 'Backup imported and queued to sync', variant: 'success' });
    } catch {
      pushToast({
        title: 'Could not import file. Make sure it is a valid JSON export.',
        variant: 'danger',
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    try {
      if (isSupabaseConfigured && supabase && !isLocalPreview) {
        const { error } = await supabase.functions.invoke('delete-account');
        if (error) throw error;
      }
      await signOut();
      navigate('/login');
    } catch {
      pushToast({ title: 'Could not delete account right now.', variant: 'danger' });
    } finally {
      setDeleting(false);
    }
  };

  const lvl = levelFromXp(profile?.xp ?? 0);
  const currentWorldMeta = THEMES[themeWorld];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[1.9rem] sm:text-[2.2rem] font-bold tracking-tight leading-tight">
            Settings
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Sculpt your MyDync world, goals, categories, privacy, and backups.
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => setThemeShowcaseOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)] shadow-xs transition-colors cursor-pointer min-h-[38px]"
        >
          <Palette className="h-3.5 w-3.5 text-[var(--primary)]" />
          Explore 6 Themes
        </motion.button>
      </div>

      {/* Hero Profile Summary Card */}
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-45"
          style={{ background: currentWorldMeta.previewBg }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20"
          style={{
            background: 'linear-gradient(180deg, transparent 0%, var(--surface) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative shrink-0">
            <ProgressRing
              value={lvl.progressPct}
              max={100}
              size={76}
              strokeWidth={5}
              color="var(--primary)"
              gradientTo="var(--primary-end)"
              label="Level progress"
            >
              <span className="font-display text-2xl font-extrabold text-[var(--text)]">
                {(profile?.display_name || 'U').slice(0, 1).toUpperCase()}
              </span>
            </ProgressRing>
          </div>

          <div className="flex-1 min-w-0 space-y-2 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold truncate">
                {profile?.display_name || 'User'}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-0.5 text-[11px] font-semibold">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isLocalPreview
                      ? 'bg-zinc-400'
                      : syncStatus === 'syncing'
                        ? 'bg-sky-400 animate-pulse'
                        : syncStatus === 'offline'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                  }`}
                />
                {isLocalPreview
                  ? 'Local preview'
                  : syncStatus === 'syncing'
                    ? 'Syncing...'
                    : syncStatus === 'offline'
                      ? 'Offline'
                      : 'Cloud synced'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                <Sparkles className="h-3 w-3" /> {currentWorldMeta.name}
              </span>
            </div>

            <p className="text-xs text-[var(--text-muted)] truncate">{email ?? 'Offline account'}</p>

            <div className="flex items-center gap-3 max-w-[380px] pt-0.5">
              <span className="text-xs font-bold font-num whitespace-nowrap text-[var(--text)]">
                Level {lvl.level}
              </span>
              <div className="flex-1 h-2 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[image:var(--grad-primary)] transition-all duration-500"
                  style={{ width: `${lvl.progressPct}%` }}
                />
              </div>
              <span className="text-[11px] text-[var(--text-muted)] font-num whitespace-nowrap">
                {lvl.xpInLevel} / {lvl.xpNeeded} XP
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabbed layout with animated active pill */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
        <nav
          aria-label="Settings sections"
          className="card-surface p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible lg:sticky lg:top-24"
        >
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`relative flex items-center gap-2.5 rounded-[14px] px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors min-h-[42px] cursor-pointer ${
                  active
                    ? 'text-[var(--primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-tab-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-[14px] bg-[var(--primary-soft)] border border-[var(--primary)]/20"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Tab Panel */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="min-w-0 space-y-5"
        >
          {activeTab === 'general' && (
            <div className="space-y-5">
              {/* 5-World Theme Studio Card */}
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold flex items-center gap-2">
                      <Palette className="h-4.5 w-4.5 text-[var(--primary)]" />
                      Theme Studio
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      6 handcrafted worlds — three daylight and three dark, each transforming typography, surfaces, parallax headers, and motion.
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--surface-alt)] px-3 py-1 text-[11px] font-semibold font-num text-[var(--text-muted)]">
                    Active: {currentWorldMeta.name}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {THEME_LIST.map((w) => {
                    const active = themeWorld === w.id;
                    return (
                      <motion.button
                        key={w.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => void handleThemeWorldPick(w.id)}
                        aria-pressed={active}
                        className={`group text-left overflow-hidden rounded-[20px] border transition-all cursor-pointer flex flex-col ${
                          active
                            ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/28 shadow-[0_12px_28px_-14px_color-mix(in_srgb,var(--primary)_55%,transparent)]'
                            : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div
                          className="relative h-20 px-3.5 py-2.5 flex items-end justify-between"
                          style={{ background: w.previewBg }}
                        >
                          <div className="flex items-center gap-1.5">
                            {w.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="h-3.5 w-3.5 rounded-full border border-white/40 shadow-xs"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span
                            className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold backdrop-blur-md ${
                              active
                                ? 'text-white'
                                : w.mode === 'light'
                                  ? 'bg-white/75 text-slate-700'
                                  : 'bg-black/35 text-white/85'
                            }`}
                            style={active ? { backgroundColor: w.previewAccent } : undefined}
                          >
                            {active ? (
                              <>
                                <Check className="h-3 w-3" /> Active
                              </>
                            ) : w.mode === 'light' ? (
                              <>
                                <Sun className="h-3 w-3" /> Light
                              </>
                            ) : (
                              <>
                                <Moon className="h-3 w-3" /> Dark
                              </>
                            )}
                          </span>
                        </div>
                        <div className="p-3 bg-[var(--surface)] space-y-1 flex-1">
                          <p className="text-sm font-bold">{w.name}</p>
                          <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                            {w.tagline}
                          </p>
                          <p className="text-[10px] font-medium text-[var(--text-muted)]/80 pt-0.5">
                            {w.fontSummary}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </Card>

              {/* Profile & Regional Preferences Card */}
              <Card className="p-5 sm:p-6">
                <form onSubmit={handleSaveGeneral} className="space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold">Profile & regional</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Changes to accent color apply right away; save to persist name, currency, and timezone.
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="st-name">Display name</Label>
                    <Input
                      id="st-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Accent override (Observatory)</Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {ACCENT_OPTIONS.map((opt) => {
                        const selected = accent === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => void handleAccentQuickPick(opt.key)}
                            aria-pressed={selected}
                            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                              selected
                                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)]'
                                : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-alt)]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: opt.swatch }}
                            />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <Label htmlFor="st-curr">Currency</Label>
                      <Select
                        id="st-curr"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                      >
                        <option value="INR">INR (₹)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="AED">AED (د.إ)</option>
                        <option value="SGD">SGD ($)</option>
                        <option value="CAD">CAD ($)</option>
                        <option value="AUD">AUD ($)</option>
                        <option value="NZD">NZD ($)</option>
                        <option value="CHF">CHF (Fr)</option>
                        <option value="JPY">JPY (¥)</option>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="st-unit">Water unit</Label>
                      <Select
                        id="st-unit"
                        value={units}
                        onChange={(e) => setUnits(e.target.value as WaterUnit)}
                      >
                        <option value="ml">Milliliters (ml)</option>
                        <option value="oz">Fluid ounces (oz)</option>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="st-week">First day of week</Label>
                      <Select
                        id="st-week"
                        value={String(weekStart)}
                        onChange={(e) => setWeekStart(Number(e.target.value) as 0 | 1)}
                      >
                        <option value="1">Monday</option>
                        <option value="0">Sunday</option>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="st-tz">Timezone</Label>
                      <Select
                        id="st-tz"
                        value={timezone}
                        onChange={(e) => setTimezone(e.target.value)}
                      >
                        {tzList.map((tz) => (
                          <option key={tz} value={tz}>{tz}</option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={savingGeneral}>
                      {savingGeneral ? 'Saving...' : 'Save preferences'}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}

          {activeTab === 'goals' && (
            <div className="space-y-5">
              <Card className="p-6">
                <form onSubmit={handleSaveGoals} className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold">Daily goals</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Used across your Dashboard rings, Life Score, and correlation insights.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="st-water">Daily water goal (ml)</Label>
                      <Input
                        id="st-water"
                        type="number"
                        min={500}
                        step={100}
                        value={waterGoal}
                        onChange={(e) => setWaterGoal(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="st-sleep">Sleep goal (hours)</Label>
                      <Input
                        id="st-sleep"
                        type="number"
                        min={3}
                        max={14}
                        step={0.5}
                        value={sleepGoal}
                        onChange={(e) => setSleepGoal(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="st-study">Daily study / focus goal (min)</Label>
                      <Input
                        id="st-study"
                        type="number"
                        min={15}
                        step={15}
                        value={studyGoal}
                        onChange={(e) => setStudyGoal(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="st-cons">Habit consistency threshold (%)</Label>
                      <Input
                        id="st-cons"
                        type="number"
                        min={1}
                        max={100}
                        value={consistency}
                        onChange={(e) => setConsistency(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <Button type="submit">Save goals</Button>
                  </div>
                </form>
              </Card>

              <Card className="p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold">Focus timer defaults</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Changes save automatically to this device.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="tm-focus">Focus (min)</Label>
                    <Input
                      id="tm-focus"
                      type="number"
                      min={5}
                      max={120}
                      value={timer.focusMinutes}
                      onChange={(e) =>
                        timer.setConfig({ focusMinutes: Math.max(5, Number(e.target.value) || 25) })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="tm-short">Short break (min)</Label>
                    <Input
                      id="tm-short"
                      type="number"
                      min={1}
                      max={30}
                      value={timer.shortBreakMinutes}
                      onChange={(e) =>
                        timer.setConfig({ shortBreakMinutes: Math.max(1, Number(e.target.value) || 5) })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="tm-long">Long break (min)</Label>
                    <Input
                      id="tm-long"
                      type="number"
                      min={5}
                      max={60}
                      value={timer.longBreakMinutes}
                      onChange={(e) =>
                        timer.setConfig({ longBreakMinutes: Math.max(5, Number(e.target.value) || 15) })
                      }
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={timer.soundEnabled}
                      onChange={(e) => timer.setConfig({ soundEnabled: e.target.checked })}
                    />
                    Play chime when phase ends
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={timer.wakeLockEnabled}
                      onChange={(e) => timer.setConfig({ wakeLockEnabled: e.target.checked })}
                    />
                    Keep screen awake while focusing
                  </label>
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold">Finance categories</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Add, edit, or delete custom expense and savings categories.
                  </p>
                </div>

                <form onSubmit={handleAddCategory} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-2.5 items-end">
                    <div>
                      <Label htmlFor="st-cat-name">Category name</Label>
                      <Input
                        id="st-cat-name"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="e.g., Rent, Subscriptions, Gym"
                      />
                    </div>
                    <div>
                      <Label htmlFor="st-cat-kind">Type</Label>
                      <Select
                        id="st-cat-kind"
                        value={newCatKind}
                        onChange={(e) => setNewCatKind(e.target.value as TransactionType)}
                      >
                        <option value="expense">Expense</option>
                        <option value="savings">Savings</option>
                      </Select>
                    </div>
                    <Button type="submit" style={{ backgroundColor: 'var(--accent-finance)' }}>
                      <Plus className="h-4 w-4" /> Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)]">Color:</span>
                    {CATEGORY_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Select color ${hex}`}
                        aria-pressed={newCatColor === hex}
                        onClick={() => setNewCatColor(hex)}
                        className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                          newCatColor === hex ? 'ring-2 ring-offset-2 ring-[var(--text)] scale-110' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {(['expense', 'savings'] as TransactionType[]).map((kind) => {
                    const list = categories.filter((c) => c.kind === kind);
                    return (
                      <div key={kind} className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {kind === 'expense' ? 'Expenses' : 'Savings'}
                        </p>
                        <ul className="space-y-1.5">
                          {list.map((cat) => (
                            <li
                              key={cat.id}
                              className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] px-3 py-2 text-sm"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="h-3 w-3 rounded-full shrink-0"
                                  style={{ backgroundColor: cat.color }}
                                />
                                <span className="truncate font-medium">{cat.name}</span>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                {cat.is_default ? (
                                  <span className="text-[10px] text-[var(--text-muted)] px-1.5">Default</span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      aria-label={`Edit ${cat.name}`}
                                      onClick={() => {
                                        setEditingCat(cat);
                                        setEditCatName(cat.name);
                                        setEditCatColor(cat.color);
                                      }}
                                      className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Delete ${cat.name}`}
                                      onClick={() => {
                                        void softDeleteAndQueue('transaction_categories', cat.id);
                                        pushToast({
                                          title: `Deleted "${cat.name}"`,
                                          undoLabel: 'Undo',
                                          onUndo: () => void restoreSoftDeleted('transaction_categories', cat.id),
                                        });
                                      }}
                                      className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Task & Focus subjects */}
              <Card className="p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold">Task & focus subjects</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Tags used to group tasks and break down study time.
                  </p>
                </div>
                <form onSubmit={handleAddSubject} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <Input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="e.g., Math, Design, Reading"
                      className="flex-1"
                    />
                    <Button type="submit">
                      <Plus className="h-4 w-4" /> Add subject
                    </Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)]">Color:</span>
                    {CATEGORY_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Subject color ${hex}`}
                        onClick={() => setNewSubjectColor(hex)}
                        className={`h-6 w-6 rounded-full cursor-pointer ${
                          newSubjectColor === hex ? 'ring-2 ring-offset-2 ring-[var(--text)] scale-110' : 'opacity-80'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </form>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] pl-3 pr-1.5 py-1 text-xs font-medium"
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.name}
                      <button
                        type="button"
                        aria-label={`Delete subject ${s.name}`}
                        onClick={() => {
                          void softDeleteAndQueue('subjects', s.id);
                          pushToast({
                            title: `Deleted "${s.name}"`,
                            undoLabel: 'Undo',
                            onUndo: () => void restoreSoftDeleted('subjects', s.id),
                          });
                        }}
                        className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'calendar' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Calendar integration</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Use the built-in Calendar hub, export/import .ics files, or subscribe with a private live feed.
                    </p>
                  </div>
                  <Link
                    to="/calendar"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[image:var(--grad-primary)] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-110"
                  >
                    <Calendar className="h-3.5 w-3.5" /> Open Calendar
                  </Link>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const ics = buildFullIcsExport({ tasks, focusSessions, habits });
                      downloadTextFile(
                        `mydync-calendar-${new Date().toISOString().slice(0, 10)}.ics`,
                        ics,
                        'text/calendar;charset=utf-8',
                      );
                      pushToast({ title: 'Exported .ics calendar file', variant: 'success' });
                    }}
                  >
                    <Download className="h-4 w-4" /> Export all (.ics)
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void handleGenerateFeed()}>
                    <RefreshCw className="h-4 w-4" /> Generate live feed URL
                  </Button>
                  {activeFeeds.length > 0 && (
                    <Button variant="outline" size="sm" onClick={() => void handleRevokeFeeds()}>
                      <Trash2 className="h-4 w-4" /> Revoke ({activeFeeds.length})
                    </Button>
                  )}
                </div>

                {feedUrl && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-[var(--text-muted)]">
                      Copy this link now — for security, only its hash is stored and it won&apos;t be
                      shown again after you leave this page.
                    </p>
                    <div className="flex items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-2.5 text-xs">
                      <code className="flex-1 truncate">{feedUrl}</code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          void navigator.clipboard?.writeText(feedUrl);
                          pushToast({ title: 'Link copied' });
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </Card>

              <Card className="p-6 space-y-3">
                <h3 className="text-sm font-bold">How to subscribe in your calendar app</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5 space-y-1">
                    <p className="font-bold text-[var(--text)]">Google Calendar</p>
                    <p className="text-[var(--text-muted)] leading-relaxed">
                      Settings → Add calendar → <strong>From URL</strong> → paste your private feed link.
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5 space-y-1">
                    <p className="font-bold text-[var(--text)]">Apple Calendar</p>
                    <p className="text-[var(--text-muted)] leading-relaxed">
                      File → <strong>New Calendar Subscription</strong> → paste the link & pick hourly refresh.
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5 space-y-1">
                    <p className="font-bold text-[var(--text)]">Outlook</p>
                    <p className="text-[var(--text-muted)] leading-relaxed">
                      Add calendar → <strong>Subscribe from web</strong> → paste URL & name it MyDync.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'notifications' && (
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Notifications & quiet hours</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Browser status:{' '}
                    <strong className="text-[var(--text)] capitalize">
                      {notifPerm === 'granted'
                        ? 'Allowed'
                        : notifPerm === 'denied'
                          ? 'Blocked in browser'
                          : notifPerm === 'unsupported'
                            ? 'Not supported'
                            : 'Not enabled'}
                    </strong>
                  </p>
                </div>
                {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                  <Button variant="secondary" size="sm" onClick={() => void handleEnableNotifications()}>
                    <Bell className="h-4 w-4" /> Enable browser alerts
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 max-w-[340px]">
                <div>
                  <Label htmlFor="nq-start">Quiet hours start</Label>
                  <Input
                    id="nq-start"
                    type="time"
                    value={quietStart}
                    onChange={(e) => setQuietStart(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="nq-end">Quiet hours end</Label>
                  <Input
                    id="nq-end"
                    type="time"
                    value={quietEnd}
                    onChange={(e) => setQuietEnd(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1 border-t border-[var(--border)]">
                {NOTIFICATION_TOPICS.map((topic) => {
                  const enabled = notifPrefs[topic.key] !== false;
                  return (
                    <label
                      key={topic.key}
                      className="flex items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 hover:bg-[var(--surface-alt)] cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-medium">{topic.label}</p>
                        <p className="text-xs text-[var(--text-muted)]">{topic.description}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) =>
                          setNotifPrefs((prev) => ({ ...prev, [topic.key]: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[var(--primary)]"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <Button onClick={() => void handleSaveNotifications()}>Save notifications</Button>
              </div>
            </Card>
          )}

          {activeTab === 'security' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-[var(--primary)]" />
                    <h2 className="text-base font-semibold">PIN lock (Diary & Finance)</h2>
                  </div>
                  {pinConfigured && settings?.pin_lock_enabled && (
                    <span className="rounded-full bg-[color-mix(in_srgb,var(--accent-habits)_16%,transparent)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-habits)]">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Protect Diary and Finance on shared devices. Stored locally as a SHA-256 hash and
                  automatically cleared on sign-out.
                </p>
                <form onSubmit={handleSetPin} className="flex flex-wrap items-center gap-2.5">
                  <Input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    placeholder={pinConfigured ? 'New 4–6 digit PIN' : 'Set 4–6 digit PIN'}
                    className="w-[180px]"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    {pinConfigured ? 'Update PIN' : 'Enable PIN'}
                  </Button>
                  {pinConfigured && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => void handleRemovePin()}>
                      Disable lock
                    </Button>
                  )}
                </form>
              </Card>

              <Card className="p-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm">
                  <Shield className="h-4.5 w-4.5 text-[var(--primary)]" />
                  <Link to="/privacy" className="font-medium text-[var(--primary)] hover:underline">
                    Read Privacy Policy
                  </Link>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void signOut().then(() => navigate('/login'))}
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </Button>
              </Card>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold">Sync status</h2>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                      Pending local changes: <strong>{outboxCount}</strong>
                      {lastSyncedAt
                        ? ` · Last synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                    </p>
                    {lastSyncError && (
                      <p className="text-xs text-[var(--danger)] mt-1">
                        Last sync error: {lastSyncError}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isLocalPreview || syncStatus === 'syncing'}
                      onClick={() => {
                        void runSyncNow(userId).then((res) => {
                          if (res.ok) {
                            pushToast({
                              title: `Synced (${res.pushed} sent, ${res.pulled} updated)`,
                              variant: 'success',
                            });
                          } else if (res.error) {
                            pushToast({ title: res.error, variant: 'danger' });
                          }
                        });
                      }}
                    >
                      <RefreshCw className={`h-4 w-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                      Sync now
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isLocalPreview || syncStatus === 'syncing'}
                      onClick={() => {
                        void runSyncNow(userId, { fullRepair: true }).then((res) => {
                          if (res.ok) {
                            pushToast({
                              title: `Full sync complete (${res.pulled} rows refreshed)`,
                              variant: 'success',
                            });
                          } else if (res.error) {
                            pushToast({ title: res.error, variant: 'danger' });
                          }
                        });
                      }}
                    >
                      Full sync (repair)
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-3">
                <h2 className="text-base font-semibold">Export & import</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Keep your own copy of everything or restore from a previous JSON export.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Button variant="outline" size="sm" onClick={() => void handleExportJson()}>
                    <Download className="h-4 w-4" /> Export JSON backup
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExportFinanceCsv}>
                    <Download className="h-4 w-4" /> Export Finance CSV
                  </Button>
                  <label className="inline-flex items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-alt)] cursor-pointer min-h-[34px]">
                    <Upload className="h-4 w-4" /> Import JSON
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleImportJson(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </Card>

              <Card className="p-6 border-[color-mix(in_srgb,var(--danger)_35%,transparent)] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[var(--danger)]">Delete account</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Permanently deletes your account and all synced and local data.
                  </p>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setDeleteConfirmText('');
                    setDeleteModalOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Delete account
                </Button>
              </Card>
            </div>
          )}
        </motion.div>
      </div>

      {/* Edit Finance Category Modal */}
      <Modal
        open={Boolean(editingCat)}
        onOpenChange={(open) => {
          if (!open) setEditingCat(null);
        }}
        title="Edit category"
      >
        <form onSubmit={handleUpdateCategory} className="space-y-4">
          <div>
            <Label htmlFor="ec-name">Name</Label>
            <Input
              id="ec-name"
              required
              autoFocus
              value={editCatName}
              onChange={(e) => setEditCatName(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">Color:</span>
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Color ${hex}`}
                onClick={() => setEditCatColor(hex)}
                className={`h-6 w-6 rounded-full cursor-pointer ${
                  editCatColor === hex ? 'ring-2 ring-offset-2 ring-[var(--text)] scale-110' : 'opacity-80'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingCat(null)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Account Confirmation Modal */}
      <Modal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        title="Delete your account?"
        description="This permanently removes all habits, tasks, focus logs, finance entries, wellness data, and diary notes. It cannot be undone."
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="del-confirm">Type DELETE to confirm</Label>
            <Input
              id="del-confirm"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || deleting}
              onClick={() => void handleDeleteAccount()}
            >
              {deleting ? 'Deleting...' : 'Permanently delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
