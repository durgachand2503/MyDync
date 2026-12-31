import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Check,
  CheckSquare,
  Clock,
  Droplets,
  Flame,
  Moon,
  Pencil,
  Send,
  SmilePlus,
  Sparkles,
  Timer,
  Volume2,
  Wallet,
} from 'lucide-react';
import {
  formatTime12h,
  isWithinQuietHours,
  playSoftChime,
  showLocalNotification,
  type ChimeStyle,
} from '@/lib/notifications';
import { useNotificationStore } from '@/app/store/notifications';
import { useUIStore } from '@/app/store';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

interface TopicMeta {
  key: string;
  label: string;
  description: string;
  icon: typeof Bell;
  color: string;
}

const TOPICS: TopicMeta[] = [
  { key: 'habits', label: 'Habit reminders', description: 'Gentle nudges for scheduled habits left today', icon: Flame, color: 'var(--accent-habits)' },
  { key: 'water', label: 'Hydration reminders', description: 'Spaced nudges until you hit your daily water goal', icon: Droplets, color: 'var(--accent-wellness)' },
  { key: 'tasks', label: 'Task due alerts', description: 'Heads up when tasks are due soon or overdue', icon: CheckSquare, color: 'var(--accent-tasks)' },
  { key: 'focus', label: 'Focus timer phases', description: 'Alert when a Pomodoro or break finishes', icon: Timer, color: 'var(--primary)' },
  { key: 'mood', label: 'Daily mood check-in', description: 'One quiet prompt to log mood & energy', icon: SmilePlus, color: 'var(--accent-wellness)' },
  { key: 'diary', label: 'Diary reflection', description: 'Gentle evening prompt to journal your day', icon: BookOpen, color: 'var(--accent-diary)' },
  { key: 'budget', label: 'Budget alerts', description: 'Warn at 80% and 100% of monthly spend limits', icon: Wallet, color: 'var(--accent-finance)' },
  { key: 'weekly_review', label: 'Weekly review', description: 'Sunday evening summary & report card prompt', icon: Sparkles, color: 'var(--primary)' },
];

const CHIME_OPTIONS: Array<{ id: ChimeStyle; label: string }> = [
  { id: 'chime', label: 'Soft Chime' },
  { id: 'bell', label: 'Warm Bell' },
  { id: 'pulse', label: 'Double Pulse' },
  { id: 'silent', label: 'Silent' },
];

interface NotificationsSettingsTabProps {
  notifPerm: NotificationPermission | 'unsupported';
  quietStart: string;
  quietEnd: string;
  notifPrefs: Record<string, boolean>;
  onQuietStartChange: (v: string) => void;
  onQuietEndChange: (v: string) => void;
  onToggleTopic: (key: string, enabled: boolean) => void;
  onEnableBrowser: () => Promise<void>;
  onSave: (override?: {
    quietStart?: string;
    quietEnd?: string;
    notifPrefs?: Record<string, boolean>;
  }) => Promise<void>;
}

export function NotificationsSettingsTab({
  notifPerm,
  quietStart,
  quietEnd,
  notifPrefs,
  onEnableBrowser,
  onSave,
}: NotificationsSettingsTabProps) {
  const { schedule, updateSchedule, addNotification } = useNotificationStore();
  const { pushToast } = useUIStore();
  const quietNow = isWithinQuietHours(quietStart, quietEnd);

  // Quiet hours edit state
  const [editingQuiet, setEditingQuiet] = useState(false);
  const [draftQuietStart, setDraftQuietStart] = useState(quietStart);
  const [draftQuietEnd, setDraftQuietEnd] = useState(quietEnd);
  const [savingQuiet, setSavingQuiet] = useState(false);

  // Reminder timing edit state
  const [editingTiming, setEditingTiming] = useState(false);
  const [draftHabitTime, setDraftHabitTime] = useState(schedule.habitTime);
  const [draftMoodTime, setDraftMoodTime] = useState(schedule.moodTime);
  const [draftWaterInterval, setDraftWaterInterval] = useState(String(schedule.waterIntervalHours));

  // Notification topics edit state
  const [editingTopics, setEditingTopics] = useState(false);
  const [draftPrefs, setDraftPrefs] = useState<Record<string, boolean>>(notifPrefs);
  const [savingTopics, setSavingTopics] = useState(false);

  const handleTestAlert = async () => {
    playSoftChime(schedule.chimeStyle);
    addNotification({
      dedupeKey: `test-${Date.now()}`,
      topic: 'system',
      title: 'Test notification',
      body: 'Your MyDync alerts, sound, and Notification Center are working smoothly.',
      route: '/settings?tab=notifications',
    });
    const sentNative = await showLocalNotification(
      'MyDync',
      'Test notification — alerts are ready!',
      { tag: 'mydync-test', route: '/settings?tab=notifications', bypassQuiet: true },
    );
    pushToast({
      title: sentNative ? 'Test alert sent (browser + inbox)' : 'Test alert added to inbox',
      description: sentNative
        ? 'Check the bell icon in the header and your OS notifications.'
        : 'Enable browser alerts above to also receive native OS popups.',
      variant: 'success',
    });
  };

  const handleSaveQuiet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuiet(true);
    await onSave({ quietStart: draftQuietStart, quietEnd: draftQuietEnd });
    setSavingQuiet(false);
    setEditingQuiet(false);
  };

  const handleSaveTiming = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchedule({
      habitTime: draftHabitTime || '19:00',
      moodTime: draftMoodTime || '20:00',
      waterIntervalHours: Math.max(1, Number(draftWaterInterval) || 3),
    });
    setEditingTiming(false);
    pushToast({ title: 'Reminder timing updated', variant: 'success' });
  };

  const handleSaveTopics = async () => {
    setSavingTopics(true);
    await onSave({ notifPrefs: draftPrefs });
    setSavingTopics(false);
    setEditingTopics(false);
  };

  return (
    <div className="space-y-5">
      {/* Status & Quick Actions Hero */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary-soft)] text-[var(--primary)]">
              {quietNow ? <BellOff className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">Notifications & alerts</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    notifPerm === 'granted'
                      ? 'bg-[color-mix(in_srgb,var(--accent-habits)_16%,transparent)] text-[var(--accent-habits)]'
                      : notifPerm === 'denied'
                        ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                        : 'bg-[var(--surface-alt)] text-[var(--text-muted)]',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      notifPerm === 'granted'
                        ? 'bg-[var(--accent-habits)]'
                        : notifPerm === 'denied'
                          ? 'bg-[var(--danger)]'
                          : 'bg-[var(--text-muted)]',
                    )}
                  />
                  {notifPerm === 'granted'
                    ? 'Browser alerts allowed'
                    : notifPerm === 'denied'
                      ? 'Blocked in browser'
                      : notifPerm === 'unsupported'
                        ? 'Not supported here'
                        : 'Browser alerts off'}
                </span>
                {quietNow && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                    <Moon className="h-3 w-3" /> Quiet hours active now
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void handleTestAlert()}>
              <Send className="h-3.5 w-3.5" /> Test alert
            </Button>
            {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
              <Button size="sm" onClick={() => void onEnableBrowser()}>
                <Bell className="h-3.5 w-3.5" /> Enable browser alerts
              </Button>
            )}
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          On the <strong>MyDync Android APK</strong>, scheduled tasks, Focus timers, and daily
          reminders are synced to native <strong>AlarmManager</strong> so alerts arrive even when
          the app is closed or after a phone restart. On web browsers, reminders run while MyDync
          is open or installed as a PWA.
        </p>
      </Card>

      {/* Quiet Hours & Reminder Timing (Read -> Edit -> Save/Cancel) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4 text-[var(--primary)]" />
              <h3 className="text-sm font-bold">Quiet hours</h3>
            </div>
            {!editingQuiet && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setDraftQuietStart(quietStart);
                  setDraftQuietEnd(quietEnd);
                  setEditingQuiet(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
          </div>

          {editingQuiet ? (
            <form onSubmit={handleSaveQuiet} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="nq-start">Start</Label>
                  <Input
                    id="nq-start"
                    type="time"
                    value={draftQuietStart}
                    onChange={(e) => setDraftQuietStart(e.target.value)}
                    autoFocus
                  />
                </div>
                <div>
                  <Label htmlFor="nq-end">End</Label>
                  <Input
                    id="nq-end"
                    type="time"
                    value={draftQuietEnd}
                    onChange={(e) => setDraftQuietEnd(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <Button variant="ghost" size="sm" onClick={() => setEditingQuiet(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingQuiet}>
                  <Check className="h-3.5 w-3.5" />
                  {savingQuiet ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Start
                </p>
                <p className="font-display text-lg font-bold font-num mt-1">
                  {quietStart ? formatTime12h(quietStart) : 'Off'}
                </p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  End
                </p>
                <p className="font-display text-lg font-bold font-num mt-1">
                  {quietEnd ? formatTime12h(quietEnd) : 'Off'}
                </p>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--primary)]" />
              <h3 className="text-sm font-bold">Reminder timing</h3>
            </div>
            {!editingTiming && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setDraftHabitTime(schedule.habitTime);
                  setDraftMoodTime(schedule.moodTime);
                  setDraftWaterInterval(String(schedule.waterIntervalHours));
                  setEditingTiming(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
          </div>

          {editingTiming ? (
            <form onSubmit={handleSaveTiming} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ns-habit">Habits nudge</Label>
                  <Input
                    id="ns-habit"
                    type="time"
                    value={draftHabitTime}
                    onChange={(e) => setDraftHabitTime(e.target.value)}
                    autoFocus
                  />
                </div>
                <div>
                  <Label htmlFor="ns-mood">Mood check-in</Label>
                  <Input
                    id="ns-mood"
                    type="time"
                    value={draftMoodTime}
                    onChange={(e) => setDraftMoodTime(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="ns-water">Hydration nudge interval</Label>
                <Select
                  id="ns-water"
                  value={draftWaterInterval}
                  onChange={(e) => setDraftWaterInterval(e.target.value)}
                >
                  <option value="2">Every 2 hours</option>
                  <option value="3">Every 3 hours</option>
                  <option value="4">Every 4 hours</option>
                </Select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <Button variant="ghost" size="sm" onClick={() => setEditingTiming(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  <Check className="h-3.5 w-3.5" /> Save
                </Button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Habits
                </p>
                <p className="font-display text-sm font-bold font-num mt-1">
                  {formatTime12h(schedule.habitTime)}
                </p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Mood
                </p>
                <p className="font-display text-sm font-bold font-num mt-1">
                  {formatTime12h(schedule.moodTime)}
                </p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Water
                </p>
                <p className="font-display text-sm font-bold font-num mt-1">
                  Every {schedule.waterIntervalHours}h
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Alert Sound Selector */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[var(--primary)]" />
            <h3 className="text-sm font-bold">Alert sound</h3>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => playSoftChime(schedule.chimeStyle)}
            disabled={schedule.chimeStyle === 'silent'}
          >
            Preview
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {CHIME_OPTIONS.map((opt) => {
            const active = schedule.chimeStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  updateSchedule({ chimeStyle: opt.id });
                  playSoftChime(opt.id);
                }}
                className={cn(
                  'rounded-full px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer min-h-[38px]',
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/50 text-[var(--text-muted)] hover:text-[var(--text)]',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Notification Topics (Read -> Edit -> Save/Cancel) */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">Notification topics</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {editingTopics
                ? 'Toggle which reminders you want to receive and click Save changes.'
                : 'Choose which reminders MyDync should deliver.'}
            </p>
          </div>
          {!editingTopics && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setDraftPrefs({ ...notifPrefs });
                setEditingTopics(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          )}
        </div>

        <div className="divide-y divide-[var(--border)]">
          {TOPICS.map(({ key, label, description, icon: Icon, color }) => {
            const enabled = (editingTopics ? draftPrefs[key] : notifPrefs[key]) !== false;
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`,
                      color,
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{label}</p>
                    <p className="text-xs text-[var(--text-muted)]">{description}</p>
                  </div>
                </div>

                {editingTopics ? (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`Toggle ${label}`}
                    onClick={() =>
                      setDraftPrefs((prev) => ({ ...prev, [key]: !enabled }))
                    }
                    className={cn(
                      'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer',
                      enabled
                        ? 'bg-[var(--primary)]'
                        : 'bg-[var(--surface-alt)] border border-[var(--border-strong)]',
                    )}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className={cn(
                        'inline-block h-5 w-5 rounded-full shadow-sm',
                        enabled ? 'translate-x-6 bg-[var(--primary-foreground)]' : 'translate-x-1 bg-[var(--surface)] border border-[var(--border-strong)]',
                      )}
                    />
                  </button>
                ) : (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shrink-0',
                      enabled
                        ? 'bg-[color-mix(in_srgb,var(--accent-habits)_16%,transparent)] text-[var(--accent-habits)]'
                        : 'bg-[var(--surface-alt)] text-[var(--text-muted)]',
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        enabled ? 'bg-[var(--accent-habits)]' : 'bg-[var(--text-muted)]',
                      )}
                    />
                    {enabled ? 'On' : 'Off'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {editingTopics && (
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <Button variant="ghost" size="sm" onClick={() => setEditingTopics(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void handleSaveTopics()} disabled={savingTopics}>
              <Check className="h-3.5 w-3.5" />
              {savingTopics ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
