import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Cake,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  ExternalLink,
  Flame,
  Globe,
  GripVertical,
  Pencil,
  Plus,
  RefreshCw,
  Settings2,
  Sparkles,
  Timer,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  createTask,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  toggleTaskComplete,
} from '@/db/actions';
import { useUIStore } from '@/app/store';
import { useCalendarExtrasStore } from '@/features/calendar';
import {
  buildFullIcsExport,
  buildGoogleCalendarUrl,
  parseIcsEvents,
} from '@/features/calendar';
import {
  formatMonthDay,
  getBirthdaysOnDate,
  parseGoogleContactsBirthdays,
  todayInTimezone,
  type BirthdayRecord,
} from '@/features/calendar';
import { fetchPublicHolidays, HOLIDAY_REGIONS, getRegionMeta } from '@/features/calendar';
import { enableWebPushReminders, disableWebPushReminders } from '@/lib/webPush';
import { supabase } from '@/lib/supabase';
import { isHabitScheduledOnDate } from '@/lib/analytics';
import { formatDurationMin, shiftDateStr, toLocalDateStr } from '@/lib/dates';
import { downloadTextFile, cn } from '@/lib/utils';
import type { Task, TaskPriority } from '@/types';
import {
  Button,
  Card,
  Chip,
  Input,
  Label,
  Modal,
  SegmentedControl,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { confirmAction } from '@/components/ui/ConfirmDialog';

type CalendarViewMode = 'month' | 'week' | 'agenda';
type LayerKey = 'tasks' | 'habits' | 'birthdays' | 'holidays' | 'diary';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toDateStr(year: number, monthZeroIdx: number, day: number): string {
  return `${year}-${String(monthZeroIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getMondayOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const offset = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - offset);
  return toDateStr(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function CalendarPage({ embedded = false }: { embedded?: boolean }) {
  const [searchParams] = useSearchParams();
  const { userId, profile } = useAuth();
  const { tasks, habits, habitLogs, focusSessions, diaryEntries, subjects } = useUserData();
  const pushToast = useUIStore((s) => s.pushToast);

  const {
    holidayRegion,
    setHolidayRegion,
    holidayCache,
    setHolidayCache,
    birthdays,
    addBirthday,
    updateBirthday,
    deleteBirthday,
    importBirthdays,
    pushEnabled,
    setPushEnabled,
    googleCalendarLastSync,
    setGoogleCalendarLastSync,
  } = useCalendarExtrasStore();

  const tz = profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = todayInTimezone(tz);

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewYear, setViewYear] = useState(() => Number(today.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(today.slice(5, 7)) - 1);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  const [holidayStatusMsg, setHolidayStatusMsg] = useState<string | null>(null);
  const [syncingGoogle, setSyncingGoogle] = useState(false);

  // Layer filters
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    tasks: true,
    habits: true,
    birthdays: true,
    holidays: true,
    diary: true,
  });

  // Add event modal
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Birthdays Manager modal
  const [bdayModalOpen, setBdayModalOpen] = useState(false);
  const [editingBday, setEditingBday] = useState<BirthdayRecord | null>(null);
  const [bName, setBName] = useState('');
  const [bMonth, setBMonth] = useState(1);
  const [bDay, setBDay] = useState(1);
  const [bYear, setBYear] = useState('');
  const [bIsSelf, setBIsSelf] = useState(false);
  const [bNote, setBNote] = useState('');
  const [bOffsets, setBOffsets] = useState<number[]>([7, 1, 0]);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [contactsToken, setContactsToken] = useState('');
  const [importingContacts, setImportingContacts] = useState(false);

  // Touch swipe tracking for mobile month/week navigation
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (searchParams.get('open') === 'birthdays') {
      setBdayModalOpen(true);
    }
  }, [searchParams]);

  // Fetch & cache public holidays for the viewed year + region (no hardcoded festival dates!)
  const cacheKey = `${holidayRegion}:${viewYear}`;
  const cachedYear = holidayCache[cacheKey];
  const holidaysForYear = cachedYear?.items ?? [];

  const refreshHolidays = async (force = false) => {
    const stale =
      force ||
      !cachedYear ||
      Date.now() - new Date(cachedYear.fetchedAt).getTime() > 7 * 24 * 60 * 60 * 1000;
    if (!stale) return;
    setLoadingHolidays(true);
    setHolidayStatusMsg(null);
    const res = await fetchPublicHolidays(
      holidayRegion,
      viewYear,
      import.meta.env.VITE_SUPABASE_URL as string | undefined,
      (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as
        | string
        | undefined,
    );
    setLoadingHolidays(false);
    if (res.items.length > 0) {
      setHolidayCache({
        region: res.region,
        year: res.year,
        items: res.items,
        source: res.source,
        fetchedAt: res.fetchedAt,
      });
    } else if (res.message) {
      setHolidayStatusMsg(res.message);
    }
  };

  useEffect(() => {
    void refreshHolidays(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holidayRegion, viewYear]);

  // Month grid cells
  const { monthLabel, cells } = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const label = firstDay.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<{ dateStr: string; day: number; inMonth: boolean }> = [];
    const prevDays = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      list.push({ dateStr: toDateStr(py, pm, d), day: d, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ dateStr: toDateStr(viewYear, viewMonth, d), day: d, inMonth: true });
    }
    let nextDay = 1;
    while (list.length % 7 !== 0) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      list.push({ dateStr: toDateStr(ny, nm, nextDay), day: nextDay, inMonth: false });
      nextDay += 1;
    }
    return { monthLabel: label, cells: list };
  }, [viewYear, viewMonth]);

  // Week grid days (Mon..Sun around selectedDate)
  const weekDays = useMemo(() => {
    const monday = getMondayOfWeek(selectedDate);
    return Array.from({ length: 7 }, (_, i) => {
      const ds = shiftDateStr(monday, i);
      return { dateStr: ds, day: Number(ds.slice(8, 10)), label: WEEKDAYS[i] };
    });
  }, [selectedDate]);

  // Map holidays by YYYY-MM-DD
  const holidaysByDate = useMemo(() => {
    const map = new Map<string, typeof holidaysForYear>();
    for (const h of holidaysForYear) {
      const list = map.get(h.date) ?? [];
      list.push(h);
      map.set(h.date, list);
    }
    return map;
  }, [holidaysForYear]);

  // Precompute indicator dots per date
  const dotsByDate = useMemo(() => {
    const map = new Map<
      string,
      { tasks: number; focus: number; diary: boolean; habitsDone: number; birthdays: number; holidays: number }
    >();
    const ensure = (d: string) => {
      let entry = map.get(d);
      if (!entry) {
        entry = { tasks: 0, focus: 0, diary: false, habitsDone: 0, birthdays: 0, holidays: 0 };
        map.set(d, entry);
      }
      return entry;
    };
    if (layers.tasks) {
      for (const t of tasks) {
        if (t.deleted_at || !t.due_at) continue;
        ensure(toLocalDateStr(new Date(t.due_at))).tasks += 1;
      }
    }
    for (const f of focusSessions) {
      if (f.deleted_at) continue;
      ensure(toLocalDateStr(new Date(f.started_at))).focus += 1;
    }
    if (layers.diary) {
      for (const d of diaryEntries) {
        if (d.deleted_at || (!d.title.trim() && !d.body_text.trim())) continue;
        ensure(d.entry_date).diary = true;
      }
    }
    if (layers.habits) {
      for (const hl of habitLogs) {
        if (hl.deleted_at || hl.status !== 'done') continue;
        ensure(hl.log_date).habitsDone += 1;
      }
    }
    if (layers.holidays) {
      for (const h of holidaysForYear) {
        ensure(h.date).holidays += 1;
      }
    }
    if (layers.birthdays) {
      for (const cell of cells) {
        const bds = getBirthdaysOnDate(birthdays, cell.dateStr);
        if (bds.length > 0) ensure(cell.dateStr).birthdays = bds.length;
      }
      for (const wd of weekDays) {
        const bds = getBirthdaysOnDate(birthdays, wd.dateStr);
        if (bds.length > 0) ensure(wd.dateStr).birthdays = bds.length;
      }
    }
    return map;
  }, [tasks, focusSessions, diaryEntries, habitLogs, holidaysForYear, birthdays, cells, weekDays, layers]);

  // Selected day agenda details
  const agenda = useMemo(() => {
    const dayTasks = layers.tasks
      ? tasks
          .filter((t) => !t.deleted_at && t.due_at && toLocalDateStr(new Date(t.due_at)) === selectedDate)
          .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''))
      : [];
    const dayFocus = focusSessions
      .filter((f) => !f.deleted_at && toLocalDateStr(new Date(f.started_at)) === selectedDate)
      .sort((a, b) => a.started_at.localeCompare(b.started_at));
    const dayDiary = layers.diary
      ? diaryEntries.find(
          (d) => !d.deleted_at && d.entry_date === selectedDate && (d.title.trim() || d.body_text.trim()),
        )
      : undefined;
    const dayHabits = layers.habits
      ? habits.filter(
          (h) => !h.deleted_at && !h.archived_at && h.type === 'build' && isHabitScheduledOnDate(h, selectedDate),
        )
      : [];
    const doneHabitIds = new Set(
      habitLogs
        .filter((l) => !l.deleted_at && l.log_date === selectedDate && l.status === 'done')
        .map((l) => l.habit_id),
    );
    const dayBirthdays = layers.birthdays ? getBirthdaysOnDate(birthdays, selectedDate) : [];
    const dayHolidays = layers.holidays ? holidaysByDate.get(selectedDate) ?? [] : [];
    const totalFocusMin = Math.round(dayFocus.reduce((acc, s) => acc + s.duration_sec, 0) / 60);

    return {
      dayTasks,
      dayFocus,
      totalFocusMin,
      dayDiary,
      dayHabits,
      doneHabitIds,
      dayBirthdays,
      dayHolidays,
    };
  }, [tasks, focusSessions, diaryEntries, habits, habitLogs, birthdays, holidaysByDate, selectedDate, layers]);

  // 14-day rolling agenda items for Agenda view
  const rollingAgenda = useMemo(() => {
    const days: Array<{
      dateStr: string;
      tasks: Task[];
      birthdays: ReturnType<typeof getBirthdaysOnDate>;
      holidays: typeof holidaysForYear;
    }> = [];
    for (let i = 0; i < 14; i++) {
      const ds = shiftDateStr(selectedDate, i);
      const dTasks = layers.tasks
        ? tasks.filter((t) => !t.deleted_at && t.due_at && toLocalDateStr(new Date(t.due_at)) === ds)
        : [];
      const dBdays = layers.birthdays ? getBirthdaysOnDate(birthdays, ds) : [];
      const dHols = layers.holidays ? holidaysByDate.get(ds) ?? [] : [];
      if (dTasks.length > 0 || dBdays.length > 0 || dHols.length > 0 || i === 0) {
        days.push({ dateStr: ds, tasks: dTasks, birthdays: dBdays, holidays: dHols });
      }
    }
    return days;
  }, [selectedDate, tasks, birthdays, holidaysByDate, layers]);

  const navigatePeriod = (delta: number) => {
    if (viewMode === 'week') {
      const next = shiftDateStr(selectedDate, delta * 7);
      setSelectedDate(next);
      setViewYear(Number(next.slice(0, 4)));
      setViewMonth(Number(next.slice(5, 7)) - 1);
      return;
    }
    if (viewMode === 'agenda') {
      const next = shiftDateStr(selectedDate, delta * 14);
      setSelectedDate(next);
      setViewYear(Number(next.slice(0, 4)));
      setViewMonth(Number(next.slice(5, 7)) - 1);
      return;
    }
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToday = () => {
    setSelectedDate(today);
    setViewYear(Number(today.slice(0, 4)));
    setViewMonth(Number(today.slice(5, 7)) - 1);
  };

  const rescheduleTaskToDate = async (taskId: string, targetDateStr: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const prevDate = task.due_at ? toLocalDateStr(new Date(task.due_at)) : null;
    if (prevDate === targetDateStr) return;

    const prevTime = task.due_at
      ? `${String(new Date(task.due_at).getHours()).padStart(2, '0')}:${String(new Date(task.due_at).getMinutes()).padStart(2, '0')}`
      : '09:00';
    const nextDue = new Date(`${targetDateStr}T${prevTime}:00`).toISOString();
    await putAndQueue('tasks', { ...task, due_at: nextDue, scheduled_date: targetDateStr });
    pushToast({
      title: `Moved "${task.title}" to ${targetDateStr}`,
      variant: 'success',
      undoLabel: 'Undo',
      onUndo: () => void putAndQueue('tasks', task),
    });
  };

  const handleToggleLayer = (key: LayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTogglePushReminders = async () => {
    if (!userId) return;
    if (pushEnabled) {
      await disableWebPushReminders();
      setPushEnabled(false);
      pushToast({ title: 'Background birthday/calendar reminders paused' });
      return;
    }
    const res = await enableWebPushReminders(userId);
    setPushEnabled(res.enabled);
    pushToast({
      title: res.mode === 'web_push' ? 'Web Push reminders enabled' : 'In-app reminders active',
      description: res.message,
      variant: res.enabled ? 'success' : 'default',
    });
  };

  const handleTwoWayGoogleSync = async () => {
    setSyncingGoogle(true);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
      const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
        import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
      if (!supabaseUrl || !anonKey) {
        pushToast({
          title: 'Supabase not connected',
          description: 'Use Export/Import .ics or connect Supabase for two-way Google Calendar sync.',
        });
        return;
      }
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/functions/v1/calendar-sync`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
          'Content-Type': 'application/json',
        },
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; syncedAt?: string };
      if (!res.ok) {
        pushToast({
          title: 'Two-way sync setup needed',
          description:
            json.error ||
            'Configure Google Calendar OAuth secrets in Supabase. Export/Import .ics works right now.',
        });
      } else {
        setGoogleCalendarLastSync(json.syncedAt ?? new Date().toISOString());
        pushToast({ title: 'Google Calendar synced (zero duplicates)', variant: 'success' });
      }
    } finally {
      setSyncingGoogle(false);
    }
  };

  const handleExportIcs = () => {
    const ics = buildFullIcsExport({ tasks, focusSessions, habits });
    downloadTextFile(`mydync-calendar-${today}.ics`, ics, 'text/calendar;charset=utf-8');
    pushToast({ title: 'Exported .ics calendar file', variant: 'success' });
  };

  const handleImportIcs = async (file: File) => {
    if (!userId) return;
    try {
      const text = await file.text();
      const events = parseIcsEvents(text);
      if (events.length === 0) {
        pushToast({ title: 'No calendar events found in that .ics file.', variant: 'danger' });
        return;
      }
      const capped = events.slice(0, 50);
      await Promise.all(
        capped.map((ev) =>
          createTask(userId, {
            title: ev.title,
            due_at: ev.dueAt,
            notes: ev.notes,
            priority: 'medium',
            status: 'todo',
          }),
        ),
      );
      pushToast({
        title: `Imported ${capped.length} event${capped.length === 1 ? '' : 's'} as tasks`,
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Could not read that .ics file.', variant: 'danger' });
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newTitle.trim()) return;
    const dueIso = new Date(`${selectedDate}T${newTime || '09:00'}:00`).toISOString();
    await createTask(userId, {
      title: newTitle.trim(),
      due_at: dueIso,
      priority: newPriority,
      subject_id: newSubjectId || null,
      notes: newNotes.trim(),
      status: 'todo',
    });
    setNewTitle('');
    setNewNotes('');
    setAddOpen(false);
    pushToast({ title: 'Event scheduled', variant: 'success' });
  };

  const openAddBirthday = (prefillDate?: string) => {
    setEditingBday(null);
    setBName('');
    setBMonth(prefillDate ? Number(prefillDate.slice(5, 7)) : Number(selectedDate.slice(5, 7)));
    setBDay(prefillDate ? Number(prefillDate.slice(8, 10)) : Number(selectedDate.slice(8, 10)));
    setBYear('');
    setBIsSelf(false);
    setBNote('');
    setBOffsets([7, 1, 0]);
    setBdayModalOpen(true);
  };

  const openEditBirthday = (b: BirthdayRecord) => {
    setEditingBday(b);
    setBName(b.name);
    setBMonth(b.month);
    setBDay(b.day);
    setBYear(b.year ? String(b.year) : '');
    setBIsSelf(b.isSelf);
    setBNote(b.note);
    setBOffsets([...b.remindOffsets]);
    setBdayModalOpen(true);
  };

  const handleSaveBirthday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim()) return;
    const parsedYear = bYear.trim() ? Number(bYear) : null;
    const validYear =
      parsedYear && Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
        ? parsedYear
        : null;
    const maxDay = bMonth === 2 ? 29 : [4, 6, 9, 11].includes(bMonth) ? 30 : 31;
    const safeDay = Math.max(1, Math.min(maxDay, bDay));

    const payload = {
      name: bName.trim(),
      month: bMonth,
      day: safeDay,
      year: validYear,
      isSelf: bIsSelf,
      note: bNote.trim(),
      remindOffsets: bOffsets.length > 0 ? bOffsets.sort((a, b) => b - a) : [0],
      googleContactId: editingBday?.googleContactId ?? null,
    };

    if (editingBday) {
      updateBirthday(editingBday.id, payload);
      pushToast({ title: `Updated ${payload.name}'s birthday`, variant: 'success' });
    } else {
      addBirthday(payload);
      pushToast({ title: `Added ${payload.name}'s birthday`, variant: 'success' });
    }
    setEditingBday(null);
    setBName('');
    setBYear('');
    setBNote('');
    setBIsSelf(false);
  };

  const handleImportGoogleContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactsToken.trim()) return;
    setImportingContacts(true);
    try {
      const res = await fetch(
        'https://people.googleapis.com/v1/people/me/connections?personFields=names,birthdays&pageSize=200',
        { headers: { Authorization: `Bearer ${contactsToken.trim()}` } },
      );
      if (!res.ok) {
        pushToast({
          title: 'Permission denied or token expired',
          description: 'Provide a valid Google OAuth token with contacts.readonly scope.',
          variant: 'danger',
        });
        return;
      }
      const data = (await res.json()) as { connections?: Array<{ resourceName?: string; names?: Array<{ displayName?: string }>; birthdays?: Array<{ date?: { year?: number; month?: number; day?: number } }> }> };
      const existingIds = new Set(
        birthdays.map((b) => b.googleContactId).filter((x): x is string => Boolean(x)),
      );
      const parsed = parseGoogleContactsBirthdays(data.connections ?? [], existingIds);
      const added = importBirthdays(parsed);
      setContactsToken('');
      setContactsModalOpen(false);
      pushToast({
        title:
          added > 0
            ? `Imported ${added} birthday${added === 1 ? '' : 's'} from Google Contacts`
            : 'No new birthdays found (duplicates skipped)',
        variant: 'success',
      });
    } finally {
      setImportingContacts(false);
    }
  };

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, [selectedDate]);

  const regionMeta = getRegionMeta(holidayRegion);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {embedded ? (
          <p className="text-sm text-[var(--text-muted)]">
            Events, tasks, habits, birthdays & {regionMeta.label} public holidays together.
          </p>
        ) : (
          <div>
            <h1 className="font-display text-[1.85rem] font-bold tracking-tight">Calendar</h1>
            <p className="text-sm text-[var(--text-muted)]">
              Events, tasks, habits, birthdays &amp; {regionMeta.label} holidays in one calm view.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            value={viewMode}
            onChange={setViewMode}
            layoutId="cal-view-tabs"
            options={[
              { value: 'month', label: 'Month' },
              { value: 'week', label: 'Week' },
              { value: 'agenda', label: 'Agenda' },
            ]}
          />
        </div>
      </div>

      {/* Action & Region Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Layer filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['tasks', 'Tasks', 'var(--accent-tasks)'],
              ['habits', 'Habits', 'var(--accent-habits)'],
              ['birthdays', 'Birthdays', 'var(--accent-diary)'],
              ['holidays', 'Holidays', 'var(--accent-finance)'],
              ['diary', 'Diary', 'var(--primary)'],
            ] as Array<[LayerKey, string, string]>
          ).map(([key, label, color]) => (
            <Chip
              key={key}
              active={layers[key]}
              accent={color}
              onClick={() => handleToggleLayer(key)}
              className="shrink-0 whitespace-nowrap"
            >
              {label}
            </Chip>
          ))}
        </div>

        {/* Region, Birthdays, Sync, Reminders */}
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Holiday region"
            value={holidayRegion}
            onChange={(e) => setHolidayRegion(e.target.value)}
            className="h-9 w-auto text-xs rounded-full pr-7"
          >
            {HOLIDAY_REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </Select>

          <Button size="sm" variant="secondary" onClick={() => openAddBirthday()}>
            <Cake className="h-3.5 w-3.5 text-[var(--accent-diary)]" /> Birthdays ({birthdays.length})
          </Button>

          <Button
            size="sm"
            variant={pushEnabled ? 'primary' : 'outline'}
            onClick={() => void handleTogglePushReminders()}
          >
            <Bell className="h-3.5 w-3.5" />
            {pushEnabled ? 'Reminders On' : 'Turn On Reminders'}
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={syncingGoogle}
            onClick={() => void handleTwoWayGoogleSync()}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', syncingGoogle && 'animate-spin')} />
            {googleCalendarLastSync ? 'Synced' : 'Google Sync'}
          </Button>

          <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-alt)] cursor-pointer min-h-[36px] whitespace-nowrap">
            <Upload className="h-3.5 w-3.5 text-[var(--primary)]" /> Import .ics
            <input
              type="file"
              accept=".ics,text/calendar"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportIcs(file);
                e.target.value = '';
              }}
            />
          </label>
          <Button variant="outline" size="sm" onClick={handleExportIcs}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
          <Link
            to="/settings?tab=calendar"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] min-h-[36px] whitespace-nowrap"
          >
            <Settings2 className="h-3.5 w-3.5" /> Feed
          </Link>
        </div>
      </div>

      {holidayStatusMsg && (
        <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/55 px-3.5 py-2 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-[var(--accent-finance)] shrink-0" />
            {holidayStatusMsg}
          </span>
          <button
            type="button"
            onClick={() => void refreshHolidays(true)}
            className="font-semibold text-[var(--primary)] hover:underline whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Split Layout: Calendar Canvas + Selected Day Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
        <Card
          className="p-4 sm:p-6 space-y-4"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) > 55) {
              navigatePeriod(dx < 0 ? 1 : -1);
            }
          }}
        >
          {/* Period nav header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                {viewMode === 'month'
                  ? monthLabel
                  : viewMode === 'week'
                    ? `Week of ${weekDays[0]?.dateStr}`
                    : `Next 14 days`}
              </h2>
              <button
                type="button"
                onClick={jumpToday}
                className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] hover:brightness-105 cursor-pointer whitespace-nowrap"
              >
                Today
              </button>
              {loadingHolidays && (
                <RefreshCw
                  aria-label="Loading holidays"
                  className="h-3.5 w-3.5 text-[var(--text-muted)] animate-spin shrink-0"
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Previous"
                onClick={() => navigatePeriod(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={() => navigatePeriod(1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* MONTH VIEW */}
          {viewMode === 'month' && (
            <>
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((w) => (
                  <span key={w} className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] py-1">
                    {w}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {cells.map((cell) => {
                  const active = cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === today;
                  const isDropTarget = dragOverDate === cell.dateStr;
                  const dots = dotsByDate.get(cell.dateStr);
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      onDragOver={(e) => {
                        if (!dragTaskId) return;
                        e.preventDefault();
                        setDragOverDate(cell.dateStr);
                      }}
                      onDragLeave={() => setDragOverDate(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        const tid = e.dataTransfer.getData('text/plain') || dragTaskId;
                        setDragOverDate(null);
                        setDragTaskId(null);
                        if (tid) void rescheduleTaskToDate(tid, cell.dateStr);
                      }}
                      className={cn(
                        'relative flex flex-col items-center justify-between rounded-[14px] p-1.5 sm:p-2 h-[52px] sm:h-[68px] border transition-all cursor-pointer',
                        isDropTarget
                          ? 'border-dashed border-[var(--accent-tasks)] bg-[var(--primary-soft)] scale-[1.03]'
                          : active
                            ? 'border-[var(--primary)] bg-[var(--primary-soft)] shadow-xs'
                            : isToday
                              ? 'border-[var(--primary)]/45 bg-[var(--surface-alt)]/40'
                              : 'border-transparent hover:bg-[var(--surface-alt)]/60',
                        !cell.inMonth && 'opacity-38',
                      )}
                    >
                      <span
                        className={cn(
                          'text-xs sm:text-sm font-bold font-num',
                          active || isToday ? 'text-[var(--primary)]' : 'text-[var(--text)]',
                        )}
                      >
                        {cell.day}
                      </span>
                      <div className="flex items-center justify-center gap-1 h-2.5 flex-wrap">
                        {dots && dots.tasks > 0 && (
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-tasks)' }} />
                        )}
                        {dots && dots.habitsDone > 0 && (
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-habits)' }} />
                        )}
                        {dots && dots.birthdays > 0 && (
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-diary)' }} />
                        )}
                        {dots && dots.holidays > 0 && (
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-finance)' }} />
                        )}
                        {dots && dots.diary && (
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--primary)' }} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* WEEK VIEW */}
          {viewMode === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((wd) => {
                const active = wd.dateStr === selectedDate;
                const isToday = wd.dateStr === today;
                const isDropTarget = dragOverDate === wd.dateStr;
                const dayTasks = layers.tasks
                  ? tasks.filter((t) => !t.deleted_at && t.due_at && toLocalDateStr(new Date(t.due_at)) === wd.dateStr)
                  : [];
                const dayBdays = layers.birthdays ? getBirthdaysOnDate(birthdays, wd.dateStr) : [];
                const dayHols = layers.holidays ? holidaysByDate.get(wd.dateStr) ?? [] : [];
                return (
                  <div
                    key={wd.dateStr}
                    onClick={() => setSelectedDate(wd.dateStr)}
                    onDragOver={(e) => {
                      if (!dragTaskId) return;
                      e.preventDefault();
                      setDragOverDate(wd.dateStr);
                    }}
                    onDragLeave={() => setDragOverDate(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      const tid = e.dataTransfer.getData('text/plain') || dragTaskId;
                      setDragOverDate(null);
                      setDragTaskId(null);
                      if (tid) void rescheduleTaskToDate(tid, wd.dateStr);
                    }}
                    className={cn(
                      'rounded-[16px] border p-2.5 min-h-[110px] space-y-1.5 transition-all cursor-pointer',
                      isDropTarget
                        ? 'border-dashed border-[var(--accent-tasks)] bg-[var(--primary-soft)]'
                        : active
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50'
                          : isToday
                            ? 'border-[var(--primary)]/45 bg-[var(--surface-alt)]/40'
                            : 'border-[var(--border)] bg-[var(--surface-alt)]/25',
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-[var(--text-muted)] uppercase">{wd.label}</span>
                      <span className={cn('font-num font-bold', isToday && 'text-[var(--primary)]')}>
                        {wd.day}
                      </span>
                    </div>
                    {dayHols.map((h) => (
                      <div
                        key={h.name}
                        className="rounded-[8px] px-1.5 py-0.5 text-[10px] font-semibold truncate bg-[color-mix(in_srgb,var(--accent-finance)_16%,transparent)] text-[var(--accent-finance)]"
                      >
                        {h.name}
                      </div>
                    ))}
                    {dayBdays.map((b) => (
                      <div
                        key={b.birthday.id}
                        className="rounded-[8px] px-1.5 py-0.5 text-[10px] font-semibold truncate bg-[color-mix(in_srgb,var(--accent-diary)_16%,transparent)] text-[var(--accent-diary)]"
                      >
                        🎂 {b.birthday.name}
                      </div>
                    ))}
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => {
                          setDragTaskId(t.id);
                          e.dataTransfer.setData('text/plain', t.id);
                        }}
                        className="rounded-[8px] px-1.5 py-1 text-[10px] font-medium truncate bg-[var(--surface)] border border-[var(--border)] cursor-grab active:cursor-grabbing"
                      >
                        {t.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {/* AGENDA VIEW */}
          {viewMode === 'agenda' && (
            <div className="space-y-3">
              {rollingAgenda.map((group) => (
                <div key={group.dateStr} className="rounded-[16px] bg-[var(--surface-alt)]/35 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setSelectedDate(group.dateStr)}
                      className="text-xs font-bold uppercase tracking-wider text-[var(--primary)] hover:underline cursor-pointer font-num"
                    >
                      {group.dateStr === today ? `Today · ${group.dateStr}` : group.dateStr}
                    </button>
                    <span className="text-[10px] text-[var(--text-muted)] font-num">
                      {group.tasks.length + group.birthdays.length + group.holidays.length} items
                    </span>
                  </div>
                  {group.holidays.map((h) => (
                    <div key={h.name} className="flex items-center gap-2 text-xs text-[var(--accent-finance)] font-semibold">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" /> {h.name}
                    </div>
                  ))}
                  {group.birthdays.map((b) => (
                    <div key={b.birthday.id} className="flex items-center gap-2 text-xs text-[var(--accent-diary)] font-semibold">
                      <Cake className="h-3.5 w-3.5 shrink-0" /> {b.birthday.name}&apos;s birthday
                      {b.turningAge ? ` (turns ${b.turningAge})` : ''}
                    </div>
                  ))}
                  {group.tasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2 text-xs bg-[var(--surface)] rounded-[10px] px-2.5 py-2">
                      <span className={cn('font-medium truncate', t.status === 'done' && 'line-through opacity-60')}>
                        {t.title}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] font-num shrink-0">
                        {t.due_at ? new Date(t.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-tasks)' }} /> Tasks (drag to move)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-habits)' }} /> Habits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-diary)' }} /> Birthdays
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-finance)' }} /> Holidays ({regionMeta.countryCode})
            </span>
          </div>
        </Card>

        {/* Selected Day Panel */}
        <Card className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                Selected Day
              </p>
              <h2 className="font-display text-lg font-bold mt-0.5">{selectedDateFormatted}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => openAddBirthday(selectedDate)}
                aria-label="Add birthday on selected day"
                title="Add birthday"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 text-[var(--accent-diary)] hover:border-[var(--accent-diary)]/45 cursor-pointer"
              >
                <Cake className="h-4 w-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setAddOpen(true)}
                aria-label="Schedule task on selected day"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-[var(--primary-foreground)] shadow-sm hover:brightness-105 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </motion.button>
            </div>
          </div>

          {/* Holidays on selected day */}
          {agenda.dayHolidays.length > 0 && (
            <div className="space-y-1.5">
              {agenda.dayHolidays.map((h) => (
                <div
                  key={h.name}
                  className="rounded-[12px] bg-[color-mix(in_srgb,var(--accent-finance)_12%,transparent)] px-3 py-2 text-xs font-semibold text-[var(--accent-finance)] flex items-center gap-2"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{h.name}</span>
                </div>
              ))}
            </div>
          )}

          {/* Birthdays on selected day */}
          {agenda.dayBirthdays.length > 0 && (
            <div className="space-y-1.5">
              {agenda.dayBirthdays.map((item) => (
                <div
                  key={item.birthday.id}
                  className="rounded-[12px] bg-[color-mix(in_srgb,var(--accent-diary)_12%,transparent)] px-3 py-2 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--accent-diary)] truncate">
                      {item.birthday.isSelf ? `${item.birthday.name} (Your birthday!)` : `${item.birthday.name}'s birthday`}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {item.turningAge ? `Turns ${item.turningAge}` : 'Annual celebration'}
                      {item.observedFromLeapDay ? ' · observed Feb 28' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Edit ${item.birthday.name}'s birthday`}
                    onClick={() => openEditBirthday(item.birthday)}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Tasks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-[var(--accent-tasks)]" /> Tasks & Events
              </span>
              <span className="font-num">{agenda.dayTasks.length}</span>
            </div>

            {agenda.dayTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] rounded-[12px] bg-[var(--surface-alt)]/45 px-3 py-2.5">
                Nothing scheduled. Tap <strong>+</strong> to add an event.
              </p>
            ) : (
              <div className="space-y-2">
                {agenda.dayTasks.map((task: Task) => {
                  const done = task.status === 'done';
                  const timeStr = task.due_at
                    ? new Date(task.due_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                    : '';
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDragTaskId(task.id);
                        e.dataTransfer.setData('text/plain', task.id);
                      }}
                      className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/40 p-3 space-y-2 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-start gap-2">
                        <GripVertical className="h-3.5 w-3.5 text-[var(--text-muted)]/60 mt-1 shrink-0 hidden sm:block" />
                        <button
                          type="button"
                          onClick={() => userId && void toggleTaskComplete(userId, task)}
                          className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0"
                          aria-label={`Toggle ${task.title}`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--accent-habits)]" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-sm font-semibold leading-snug', done && 'line-through opacity-60')}>
                            {task.title}
                          </p>
                          {timeStr && (
                            <p className="text-[11px] font-num text-[var(--text-muted)] mt-0.5">
                              {timeStr}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-[var(--border)]/60">
                        <input
                          type="date"
                          aria-label={`Move ${task.title} to date`}
                          value={selectedDate}
                          onChange={(e) => {
                            if (e.target.value) void rescheduleTaskToDate(task.id, e.target.value);
                          }}
                          className="h-7 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 text-[10px] font-num text-[var(--text-muted)]"
                        />
                        <div className="flex items-center gap-1">
                          <a
                            href={buildGoogleCalendarUrl(task)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            <ExternalLink className="h-2.5 w-2.5" /> GCal
                          </a>
                          <button
                            type="button"
                            aria-label={`Delete ${task.title}`}
                            onClick={async () => {
                              const ok = await confirmAction({
                                title: 'Delete task?',
                                description: `"${task.title}" will be removed from your calendar and task list.`,
                                confirmLabel: 'Delete task',
                                variant: 'danger',
                              });
                              if (!ok) return;
                              void softDeleteAndQueue('tasks', task.id);
                              pushToast({
                                title: `Deleted "${task.title}"`,
                                undoLabel: 'Undo',
                                onUndo: () => void restoreSoftDeleted('tasks', task.id),
                              });
                            }}
                            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Focus & Habits Summary */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border)] text-xs">
            <div className="rounded-[12px] bg-[var(--surface-alt)]/45 p-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <Timer className="h-3.5 w-3.5 text-[var(--accent-finance)]" /> Focus
              </span>
              <span className="font-num font-semibold">{formatDurationMin(agenda.totalFocusMin)}</span>
            </div>
            <div className="rounded-[12px] bg-[var(--surface-alt)]/45 p-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-habits)]" /> Habits
              </span>
              <span className="font-num font-semibold">
                {agenda.dayHabits.filter((h) => agenda.doneHabitIds.has(h.id)).length}/{agenda.dayHabits.length}
              </span>
            </div>
          </div>

          {/* Diary link */}
          <Link
            to={`/diary/${selectedDate}`}
            className="flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/50 px-3.5 py-2.5 text-xs font-semibold text-[var(--accent-diary)] hover:border-[var(--accent-diary)]/45 transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <BookOpen className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {agenda.dayDiary?.title || (agenda.dayDiary ? 'View diary entry' : 'Write diary for this day')}
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </Card>
      </div>

      {/* Add Scheduled Event Modal */}
      <Modal
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Schedule event"
        description={`Adds a scheduled task on ${selectedDateFormatted}.`}
      >
        <form onSubmit={handleAddEvent} className="space-y-4">
          <div>
            <Label htmlFor="cal-title">Title</Label>
            <Input
              id="cal-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Team sync, gym session, study block..."
              required
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cal-time">Time</Label>
              <Input
                id="cal-time"
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="cal-prio">Priority</Label>
              <Select
                id="cal-prio"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="cal-area">Area (optional)</Label>
            <Select
              id="cal-area"
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
            >
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="cal-notes">Notes (optional)</Label>
            <Textarea
              id="cal-notes"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Details or meeting link..."
              className="min-h-[80px]"
            />
          </div>
          <Button type="submit" className="w-full">
            Save to calendar
          </Button>
        </form>
      </Modal>

      {/* Birthdays Manager Modal (Add / Edit / Delete w/ confirm + Google Contacts import) */}
      <Modal
        open={bdayModalOpen}
        onOpenChange={setBdayModalOpen}
        size="lg"
        title="Birthdays & reminders"
        description="Stored strictly as calendar dates (timezone-safe, handles Feb 29 on Feb 28 in non-leap years)."
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {editingBday ? 'Edit birthday' : 'Add birthday'}
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setContactsModalOpen(true)}
            >
              <Users className="h-3.5 w-3.5 text-[var(--primary)]" /> Import from Google Contacts
            </Button>
          </div>

          <form onSubmit={handleSaveBirthday} className="space-y-3.5 rounded-[16px] bg-[var(--surface-alt)]/40 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="bd-name">Name</Label>
                <Input
                  id="bd-name"
                  required
                  value={bName}
                  onChange={(e) => setBName(e.target.value)}
                  placeholder="Mom, Priya, Rahul…"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="bd-month">Month</Label>
                  <Select
                    id="bd-month"
                    value={String(bMonth)}
                    onChange={(e) => setBMonth(Number(e.target.value))}
                  >
                    {MONTH_NAMES.map((mn, i) => (
                      <option key={mn} value={i + 1}>{mn.slice(0, 3)}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="bd-day">Day</Label>
                  <Input
                    id="bd-day"
                    type="number"
                    min={1}
                    max={bMonth === 2 ? 29 : 31}
                    value={bDay}
                    onChange={(e) => setBDay(Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="bd-year">Year (opt.)</Label>
                  <Input
                    id="bd-year"
                    type="number"
                    min={1900}
                    max={2100}
                    value={bYear}
                    onChange={(e) => setBYear(e.target.value)}
                    placeholder="1998"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label>Remind me</Label>
              <div className="flex flex-wrap gap-2">
                {[
                  [7, '7 days before'],
                  [1, '1 day before'],
                  [0, 'On the day'],
                ].map(([offset, lbl]) => {
                  const active = bOffsets.includes(Number(offset));
                  return (
                    <Chip
                      key={offset}
                      active={active}
                      accent="var(--accent-diary)"
                      onClick={() =>
                        setBOffsets((prev) =>
                          prev.includes(Number(offset))
                            ? prev.filter((x) => x !== Number(offset))
                            : [...prev, Number(offset)],
                        )
                      }
                    >
                      {lbl}
                    </Chip>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <Label htmlFor="bd-note">Note (optional)</Label>
                <Input
                  id="bd-note"
                  value={bNote}
                  onChange={(e) => setBNote(e.target.value)}
                  placeholder="Gift idea, favorite cake…"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium h-11 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bIsSelf}
                  onChange={(e) => setBIsSelf(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-diary)]"
                />
                This is my own birthday (greet me on Home)
              </label>
            </div>

            <div className="flex justify-end gap-2">
              {editingBday && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingBday(null)}
                >
                  Cancel edit
                </Button>
              )}
              <Button type="submit" size="sm">
                {editingBday ? 'Update birthday' : 'Save birthday'}
              </Button>
            </div>
          </form>

          {/* Saved birthdays list */}
          {birthdays.length > 0 && (
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {[...birthdays]
                .sort((a, b) => a.month - b.month || a.day - b.day)
                .map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-[14px] bg-[var(--surface-alt)]/35 px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {b.name} {b.isSelf ? <span className="text-[var(--accent-diary)] text-xs">(You)</span> : null}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] font-num">
                        {formatMonthDay(b.month, b.day, b.year)} · Reminds:{' '}
                        {b.remindOffsets.map((o) => (o === 0 ? 'day' : `${o}d`)).join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${b.name}`}
                        onClick={() => openEditBirthday(b)}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${b.name}`}
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: `Delete ${b.name}'s birthday?`,
                            description: 'Reminders for this birthday will be removed.',
                            confirmLabel: 'Delete',
                            variant: 'danger',
                          });
                          if (ok) {
                            deleteBirthday(b.id);
                            pushToast({ title: `Removed ${b.name}'s birthday` });
                          }
                        }}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Google Contacts Permission & Import Modal */}
      <Modal
        open={contactsModalOpen}
        onOpenChange={setContactsModalOpen}
        title="Import from Google Contacts"
        description="MyDync asks your explicit permission first and only reads contact names and birthdays (contacts.readonly). Nothing is stored on our servers except the birthdays you save."
      >
        <form onSubmit={(e) => void handleImportGoogleContacts(e)} className="space-y-4">
          <div className="rounded-[12px] bg-[var(--surface-alt)]/55 p-3 text-xs text-[var(--text-muted)] leading-relaxed">
            Duplicates are automatically skipped by Google Contact ID. Paste a read-only OAuth
            access token scoped to <code>contacts.readonly</code> to import birthdays directly.
          </div>
          <div>
            <Label htmlFor="gc-token">OAuth Access Token (contacts.readonly)</Label>
            <Input
              id="gc-token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              required
              value={contactsToken}
              onChange={(e) => setContactsToken(e.target.value)}
              placeholder="ya29...."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setContactsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={importingContacts}>
              {importingContacts ? 'Importing…' : 'Allow & Import'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
