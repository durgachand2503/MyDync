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
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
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
  dedupeCategoriesAndSubjects,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
} from '@/db/actions';
import { DASHBOARD_WIDGET_LABELS, useTimerStore, useUIStore } from '@/store';
import {
  readAmbientFromPrefs,
  readThemeWorldFromPrefs,
  withAmbientPref,
  withThemeWorldPref,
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
import { ThemesSettingsTab } from '@/components/settings/ThemesSettingsTab';
import { NotificationsSettingsTab } from '@/components/settings/NotificationsSettingsTab';
import { DevicePermissionsCard } from '@/components/settings/DevicePermissionsCard';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { THEMES } from '@/themes/themes';
import { APP_VERSION } from '@/lib/version';

type SettingsTab =
  | 'general'
  | 'themes'
  | 'goals'
  | 'categories'
  | 'calendar'
  | 'notifications'
  | 'security'
  | 'data';

const TABS: Array<{ key: SettingsTab; label: string; icon: typeof SlidersHorizontal }> = [
  { key: 'general', label: 'General', icon: SlidersHorizontal },
  { key: 'themes', label: 'Themes', icon: Palette },
  { key: 'goals', label: 'Goals & Timer', icon: Target },
  { key: 'categories', label: 'Categories', icon: Tag },
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'security', label: 'Security', icon: Lock },
  { key: 'data', label: 'Data & Backup', icon: Database },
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

function getNotifPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined') return 'unsupported';
  const native = (window as unknown as { MyDyncNative?: { canNotify?: () => boolean } }).MyDyncNative;
  if (native?.canNotify) {
    return native.canNotify() ? 'granted' : 'default';
  }
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function SettingsPage() {
  const { userId, email, isLocalPreview, refreshProfile, signOut, sendPasswordReset } = useAuth();
  const { profile, settings, categories, subjects, transactions, tasks, focusSessions, habits } =
    useUserData();
  const {
    theme,
    themeWorld,
    dashboardWidgets,
    toggleDashboardWidget,
    resetDashboardWidgets,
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
  const [accent, setAccent] = useState(profile?.accent ?? 'default');
  const [currency, setCurrency] = useState(profile?.currency ?? 'INR');
  const [units, setUnits] = useState<WaterUnit>(profile?.units ?? 'ml');
  const [weekStart, setWeekStart] = useState<0 | 1>(profile?.week_start ?? 1);
  const [timezone, setTimezone] = useState(profile?.timezone ?? getBrowserTimezone());
  const [savingGeneral, setSavingGeneral] = useState(false);
  const [editingGeneral, setEditingGeneral] = useState(false);

  // Goals & timer state
  const [waterGoal, setWaterGoal] = useState(String(settings?.water_goal_ml ?? 2000));
  const [sleepGoal, setSleepGoal] = useState(String((settings?.sleep_goal_min ?? 480) / 60));
  const [studyGoal, setStudyGoal] = useState(String(settings?.study_goal_min ?? 120));
  const [editingGoals, setEditingGoals] = useState(false);

  const [editingTimer, setEditingTimer] = useState(false);
  const [draftFocusMin, setDraftFocusMin] = useState(String(timer.focusMinutes));
  const [draftShortMin, setDraftShortMin] = useState(String(timer.shortBreakMinutes));
  const [draftLongMin, setDraftLongMin] = useState(String(timer.longBreakMinutes));
  const [draftSound, setDraftSound] = useState(timer.soundEnabled);
  const [draftWake, setDraftWake] = useState(timer.wakeLockEnabled);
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
  const [sendingReset, setSendingReset] = useState(false);

  // Backup preview state
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    parsed: Record<string, unknown[]>;
    counts: Array<{ table: string; count: number }>;
  } | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem('mydync-last-backup-at');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setAccent(profile.accent || 'default');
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
    if (accent && accent !== 'default' && accent !== 'theme') {
      document.documentElement.dataset.accent = accent;
    } else {
      delete document.documentElement.dataset.accent;
    }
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
    setEditingGeneral(false);
    pushToast({ title: 'Preferences saved', variant: 'success' });
  };

  const handleCancelGeneral = () => {
    if (profile) {
      setDisplayName(profile.display_name);
      setCurrency(profile.currency);
      setUnits(profile.units);
      setWeekStart(profile.week_start);
      setTimezone(profile.timezone || getBrowserTimezone());
    }
    setEditingGeneral(false);
  };

  const handleAccentQuickPick = async (nextAccent: string) => {
    setAccent(nextAccent);
    if (nextAccent && nextAccent !== 'default' && nextAccent !== 'theme') {
      document.documentElement.dataset.accent = nextAccent;
    } else {
      delete document.documentElement.dataset.accent;
    }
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
    setEditingGoals(false);
    pushToast({ title: 'Daily goals updated', variant: 'success' });
  };

  const handleCancelGoals = () => {
    if (settings) {
      setWaterGoal(String(settings.water_goal_ml));
      setSleepGoal(String(settings.sleep_goal_min / 60));
      setStudyGoal(String(settings.study_goal_min));
      setConsistency(String(settings.consistency_threshold));
    }
    setEditingGoals(false);
  };

  const handleStartEditTimer = () => {
    setDraftFocusMin(String(timer.focusMinutes));
    setDraftShortMin(String(timer.shortBreakMinutes));
    setDraftLongMin(String(timer.longBreakMinutes));
    setDraftSound(timer.soundEnabled);
    setDraftWake(timer.wakeLockEnabled);
    setEditingTimer(true);
  };

  const handleSaveTimer = (e: React.FormEvent) => {
    e.preventDefault();
    timer.setConfig({
      focusMinutes: Math.max(5, Math.min(120, Number(draftFocusMin) || 25)),
      shortBreakMinutes: Math.max(1, Math.min(30, Number(draftShortMin) || 5)),
      longBreakMinutes: Math.max(5, Math.min(60, Number(draftLongMin) || 15)),
      soundEnabled: draftSound,
      wakeLockEnabled: draftWake,
    });
    setEditingTimer(false);
    pushToast({ title: 'Timer defaults saved', variant: 'success' });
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

  const handleSaveNotifications = async (override?: {
    quietStart?: string;
    quietEnd?: string;
    notifPrefs?: Record<string, boolean>;
  }) => {
    if (!settings) return;
    const qStart = override?.quietStart ?? quietStart;
    const qEnd = override?.quietEnd ?? quietEnd;
    const rawPrefs = override?.notifPrefs ?? notifPrefs;
    const existingWorld = readThemeWorldFromPrefs(settings.notification_prefs);
    const existingAmbient = readAmbientFromPrefs(settings.notification_prefs);
    let nextPrefs = existingWorld
      ? withThemeWorldPref(rawPrefs, existingWorld)
      : rawPrefs;
    if (existingAmbient) {
      nextPrefs = withAmbientPref(nextPrefs, existingAmbient);
    }
    setQuietStart(qStart);
    setQuietEnd(qEnd);
    setNotifPrefs(rawPrefs);
    await putAndQueue('user_settings', {
      ...settings,
      quiet_hours_start: qStart || null,
      quiet_hours_end: qEnd || null,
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
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem('mydync-last-backup-at', nowIso);
    } catch {
      // ignore storage errors
    }
    setLastBackupAt(nowIso);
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
    const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB guard
    if (file.size > MAX_BACKUP_BYTES) {
      pushToast({ title: 'Backup file exceeds 10 MB limit.', variant: 'danger' });
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown[]>;
      const counts = db.tables
        .filter((t) => t.name !== 'outbox' && t.name !== 'sync_meta')
        .map((t) => ({
          table: t.name,
          count: Array.isArray(parsed[t.name]) ? parsed[t.name].length : 0,
        }))
        .filter((c) => c.count > 0);
      if (counts.length === 0) {
        pushToast({ title: 'No restorable records found in this JSON file.', variant: 'danger' });
        return;
      }
      setPendingImport({ fileName: file.name, parsed, counts });
    } catch {
      pushToast({
        title: 'Could not read file. Make sure it is a valid JSON export.',
        variant: 'danger',
      });
    }
  };

  const confirmImportJson = async () => {
    if (!pendingImport) return;
    try {
      const { parsed } = pendingImport;
      const syncable = new Set<string>(SYNC_TABLES);
      const now = new Date().toISOString();
      for (const table of db.tables) {
        if (table.name === 'outbox' || table.name === 'sync_meta') continue;
        const rows = parsed[table.name];
        if (Array.isArray(rows) && rows.length > 0) {
          // Force ownership to the current signed-in user so imported files cannot inject foreign user_id values.
          const sanitized = rows
            .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
            .map((r) =>
              userId && table.name !== 'profiles' && table.name !== 'achievements'
                ? { ...r, user_id: userId }
                : userId && table.name === 'profiles'
                  ? { ...r, id: userId }
                  : r,
            );
          await table.bulkPut(sanitized as never[]);
          if (syncable.has(table.name) && userId && !isLocalPreview) {
            await db.outbox.bulkAdd(
              sanitized.map((r) => ({
                operation: 'upsert' as const,
                table: table.name as (typeof SYNC_TABLES)[number],
                row_id: String(r.id ?? ''),
                payload: r,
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
      setPendingImport(null);
      pushToast({ title: 'Backup imported and queued to sync', variant: 'success' });
    } catch {
      pushToast({ title: 'Import failed — please verify your backup file.', variant: 'danger' });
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
          Explore 19 Themes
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
                      ? 'bg-[var(--text-muted)]/60'
                      : syncStatus === 'syncing'
                        ? 'bg-[var(--accent-wellness)] animate-pulse'
                        : syncStatus === 'offline'
                          ? 'bg-[var(--accent-finance)]'
                          : 'bg-[var(--accent-habits)]'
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
              <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 px-2 py-0.5 text-[10px] font-bold font-num text-[var(--text-muted)]">
                v{APP_VERSION}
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
          className="isolate card-surface p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible lg:sticky lg:top-24"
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
          {activeTab === 'themes' && (
            <ThemesSettingsTab
              accent={accent}
              onPickAccent={(k) => void handleAccentQuickPick(k)}
            />
          )}

          {activeTab === 'general' && (
            <div className="space-y-5">
              {/* Profile & Regional Preferences Card (Read -> Edit -> Save/Cancel) */}
              <Card className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Profile & regional</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {editingGeneral
                        ? 'Update your details below and save changes.'
                        : 'Your display name, currency, measurement units, and timezone.'}
                    </p>
                  </div>
                  {!editingGeneral && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditingGeneral(true)}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                  )}
                </div>

                {editingGeneral ? (
                  <form onSubmit={handleSaveGeneral} className="space-y-5">
                    <div>
                      <Label htmlFor="st-name">Display name</Label>
                      <Input
                        id="st-name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        autoFocus
                      />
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

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                      <Button variant="ghost" size="sm" onClick={handleCancelGeneral}>
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" disabled={savingGeneral}>
                        <Check className="h-3.5 w-3.5" />
                        {savingGeneral ? 'Saving...' : 'Save changes'}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5 sm:col-span-2 lg:col-span-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Display name
                      </p>
                      <p className="text-sm font-bold mt-1 truncate">{displayName || 'User'}</p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Currency
                      </p>
                      <p className="text-sm font-bold font-num mt-1">{currency}</p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Water unit
                      </p>
                      <p className="text-sm font-bold mt-1">
                        {units === 'ml' ? 'Milliliters (ml)' : 'Fluid ounces (oz)'}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        First day of week
                      </p>
                      <p className="text-sm font-bold mt-1">
                        {weekStart === 1 ? 'Monday' : 'Sunday'}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5 sm:col-span-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Timezone
                      </p>
                      <p className="text-sm font-bold font-num mt-1 truncate">{timezone}</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Dashboard Card Visibility */}
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Dashboard cards</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Choose which widgets appear on your Home dashboard.
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={resetDashboardWidgets}>
                    Show all
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {DASHBOARD_WIDGET_LABELS.map(({ key, label }) => {
                    const enabled = dashboardWidgets[key] !== false;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleDashboardWidget(key)}
                        aria-pressed={enabled}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                          enabled
                            ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                            : 'border-[var(--border)] bg-[var(--surface-alt)]/45 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {enabled && <Check className="h-3.5 w-3.5" />}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'goals' && (
            <div className="space-y-5">
              {/* Daily goals card (Read -> Edit -> Save/Cancel) */}
              <Card className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Daily goals</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {editingGoals
                        ? 'Adjust your targets and click Save goals.'
                        : 'Used across your Dashboard rings, Life Score, and insights.'}
                    </p>
                  </div>
                  {!editingGoals && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditingGoals(true)}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                  )}
                </div>

                {editingGoals ? (
                  <form onSubmit={handleSaveGoals} className="space-y-4">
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
                          autoFocus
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
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                      <Button variant="ghost" size="sm" onClick={handleCancelGoals}>
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        <Check className="h-3.5 w-3.5" /> Save goals
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Hydration
                      </p>
                      <p className="font-display text-xl font-bold font-num mt-1">
                        {Number(waterGoal).toLocaleString()}
                        <span className="text-xs font-medium text-[var(--text-muted)] ml-1">ml</span>
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Sleep
                      </p>
                      <p className="font-display text-xl font-bold font-num mt-1">
                        {sleepGoal}
                        <span className="text-xs font-medium text-[var(--text-muted)] ml-1">hrs</span>
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Study / Focus
                      </p>
                      <p className="font-display text-xl font-bold font-num mt-1">
                        {studyGoal}
                        <span className="text-xs font-medium text-[var(--text-muted)] ml-1">min</span>
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Consistency
                      </p>
                      <p className="font-display text-xl font-bold font-num mt-1">
                        {consistency}
                        <span className="text-xs font-medium text-[var(--text-muted)] ml-0.5">%</span>
                      </p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Focus timer defaults card (Read -> Edit -> Save/Cancel) */}
              <Card className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Focus timer defaults</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {editingTimer
                        ? 'Customize session durations and click Save timer.'
                        : 'Saved durations used whenever you open the Focus timer.'}
                    </p>
                  </div>
                  {!editingTimer && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleStartEditTimer}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                  )}
                </div>

                {editingTimer ? (
                  <form onSubmit={handleSaveTimer} className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label htmlFor="tm-focus">Focus (min)</Label>
                        <Input
                          id="tm-focus"
                          type="number"
                          min={5}
                          max={120}
                          value={draftFocusMin}
                          onChange={(e) => setDraftFocusMin(e.target.value)}
                          autoFocus
                        />
                      </div>
                      <div>
                        <Label htmlFor="tm-short">Short break (min)</Label>
                        <Input
                          id="tm-short"
                          type="number"
                          min={1}
                          max={30}
                          value={draftShortMin}
                          onChange={(e) => setDraftShortMin(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="tm-long">Long break (min)</Label>
                        <Input
                          id="tm-long"
                          type="number"
                          min={5}
                          max={60}
                          value={draftLongMin}
                          onChange={(e) => setDraftLongMin(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-5 pt-1 text-sm">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftSound}
                          onChange={(e) => setDraftSound(e.target.checked)}
                        />
                        Play chime when phase ends
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftWake}
                          onChange={(e) => setDraftWake(e.target.checked)}
                        />
                        Keep screen awake while focusing
                      </label>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                      <Button variant="ghost" size="sm" onClick={() => setEditingTimer(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        <Check className="h-3.5 w-3.5" /> Save timer
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Focus
                        </p>
                        <p className="font-display text-xl font-bold font-num mt-1">
                          {timer.focusMinutes}
                          <span className="text-xs font-medium text-[var(--text-muted)] ml-1">min</span>
                        </p>
                      </div>
                      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Short break
                        </p>
                        <p className="font-display text-xl font-bold font-num mt-1">
                          {timer.shortBreakMinutes}
                          <span className="text-xs font-medium text-[var(--text-muted)] ml-1">min</span>
                        </p>
                      </div>
                      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Long break
                        </p>
                        <p className="font-display text-xl font-bold font-num mt-1">
                          {timer.longBreakMinutes}
                          <span className="text-xs font-medium text-[var(--text-muted)] ml-1">min</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 px-3 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                        End chime: <strong className="text-[var(--text)]">{timer.soundEnabled ? 'On' : 'Off'}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 px-3 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                        Screen wake lock: <strong className="text-[var(--text)]">{timer.wakeLockEnabled ? 'On' : 'Off'}</strong>
                      </span>
                    </div>
                  </div>
                )}
              </Card>

              {/* Dashboard Card Visibility */}
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Dashboard cards</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Choose which widgets appear on your Home dashboard.
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={resetDashboardWidgets}>
                    Show all
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {DASHBOARD_WIDGET_LABELS.map(({ key, label }) => {
                    const enabled = dashboardWidgets[key] !== false;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleDashboardWidget(key)}
                        aria-pressed={enabled}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                          enabled
                            ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                            : 'border-[var(--border)] bg-[var(--surface-alt)]/45 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {enabled && <Check className="h-3.5 w-3.5" />}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="space-y-5">
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold">Finance categories</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Add, edit, or delete custom expense and savings categories.
                    </p>
                  </div>
                  {(() => {
                    const seen = new Set<string>();
                    let dups = 0;
                    for (const c of categories) {
                      const k = `${c.kind}::${c.name.trim().toLowerCase()}`;
                      if (seen.has(k)) dups += 1;
                      else seen.add(k);
                    }
                    if (dups === 0) return null;
                    return (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          if (!userId) return;
                          const res = await dedupeCategoriesAndSubjects(userId);
                          pushToast({
                            title: `Cleaned up ${res.removedCategories + res.removedSubjects} duplicate${
                              res.removedCategories + res.removedSubjects === 1 ? '' : 's'
                            }`,
                            variant: 'success',
                          });
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Clean up {dups} duplicates
                      </Button>
                    );
                  })()}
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
                                      onClick={async () => {
                                        const ok = await confirmAction({
                                          title: 'Delete category?',
                                          description: `Remove "${cat.name}" from your finance categories?`,
                                          confirmLabel: 'Delete',
                                          variant: 'danger',
                                        });
                                        if (!ok) return;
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
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Delete subject tag?',
                            description: `Remove "${s.name}" from your subject tags?`,
                            confirmLabel: 'Delete',
                            variant: 'danger',
                          });
                          if (!ok) return;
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
                    className="inline-flex items-center gap-1.5 rounded-full bg-[image:var(--grad-primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] shadow-xs hover:brightness-105"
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
            <NotificationsSettingsTab
              notifPerm={notifPerm}
              quietStart={quietStart}
              quietEnd={quietEnd}
              notifPrefs={notifPrefs}
              onQuietStartChange={setQuietStart}
              onQuietEndChange={setQuietEnd}
              onToggleTopic={(key, enabled) =>
                setNotifPrefs((prev) => ({ ...prev, [key]: enabled }))
              }
              onEnableBrowser={handleEnableNotifications}
              onSave={handleSaveNotifications}
            />
          )}

          {activeTab === 'security' && (
            <div className="space-y-5">
              {!isLocalPreview && email && (
                <Card className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold">Password & sign-in</h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Send a reset link to <strong className="text-[var(--text)]">{email}</strong> to
                        change your password (or set one for Android APK sign-in).
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={sendingReset || !isSupabaseConfigured}
                      onClick={async () => {
                        setSendingReset(true);
                        const res = await sendPasswordReset(email);
                        setSendingReset(false);
                        if (res.error) {
                          pushToast({ title: res.error, variant: 'danger' });
                        } else {
                          pushToast({
                            title: 'Reset email sent',
                            description: `Check ${email} (and spam folder).`,
                            variant: 'success',
                          });
                        }
                      }}
                    >
                      {sendingReset ? 'Sending...' : 'Send reset email'}
                    </Button>
                  </div>
                </Card>
              )}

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

              <DevicePermissionsCard />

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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">Export & import</h2>
                  {(() => {
                    if (!lastBackupAt) {
                      return (
                        <span className="rounded-full bg-[color-mix(in_srgb,var(--accent-finance)_14%,transparent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-finance)]">
                          No backup exported yet
                        </span>
                      );
                    }
                    const daysAgo = Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / 86_400_000);
                    return (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold font-num ${
                          daysAgo >= 30
                            ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                            : 'bg-[var(--surface-alt)] text-[var(--text-muted)]'
                        }`}
                      >
                        Last backup: {daysAgo === 0 ? 'today' : `${daysAgo}d ago`}
                      </span>
                    );
                  })()}
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Keep your own copy of everything or preview & restore from a previous JSON export.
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

      {/* Backup Import Preview Modal */}
      <Modal
        open={Boolean(pendingImport)}
        onOpenChange={(open) => {
          if (!open) setPendingImport(null);
        }}
        title="Preview backup restore"
        description={pendingImport ? `File: ${pendingImport.fileName}` : undefined}
      >
        {pendingImport && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--text-muted)]">
              Review the records found before merging them into your workspace:
            </p>
            <div className="grid grid-cols-2 gap-2 max-h-[240px] overflow-y-auto">
              {pendingImport.counts.map((c) => (
                <div
                  key={c.table}
                  className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)]/50 px-3 py-2 text-xs"
                >
                  <span className="capitalize truncate">{c.table.replaceAll('_', ' ')}</span>
                  <strong className="font-num ml-2">{c.count}</strong>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <Button variant="ghost" size="sm" onClick={() => setPendingImport(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={() => void confirmImportJson()}>
                <Upload className="h-3.5 w-3.5" /> Confirm import
              </Button>
            </div>
          </div>
        )}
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
