import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  BellOff,
  BookOpen,
  CheckCheck,
  CheckSquare,
  Clock,
  Droplets,
  Flame,
  Settings,
  SmilePlus,
  Sparkles,
  Timer,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useUserData } from '@/app/useUserData';
import { isWithinQuietHours, type NotificationTopic } from '@/lib/notifications';
import { useNotificationStore } from '@/app/store/notifications';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

const TOPIC_META: Record<
  NotificationTopic,
  { icon: typeof Bell; color: string; label: string }
> = {
  habits: { icon: Flame, color: 'var(--accent-habits)', label: 'Habits' },
  water: { icon: Droplets, color: 'var(--accent-wellness)', label: 'Hydration' },
  tasks: { icon: CheckSquare, color: 'var(--accent-tasks)', label: 'Tasks' },
  focus: { icon: Timer, color: 'var(--primary)', label: 'Focus' },
  mood: { icon: SmilePlus, color: 'var(--accent-wellness)', label: 'Mood' },
  diary: { icon: BookOpen, color: 'var(--accent-diary)', label: 'Diary' },
  budget: { icon: Wallet, color: 'var(--accent-finance)', label: 'Finance' },
  weekly_review: { icon: Sparkles, color: 'var(--primary)', label: 'Insights' },
  system: { icon: Bell, color: 'var(--primary)', label: 'System' },
};

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export function NotificationCenter() {
  const navigate = useNavigate();
  const { settings } = useUserData();
  const { items, markRead, markAllRead, dismiss, clearAll, snoozeTopic } =
    useNotificationStore();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [panelTop, setPanelTop] = useState<number>(64);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const measureHeaderBottom = () => {
    const hdr = document.getElementById('mydync-header');
    if (hdr) {
      setPanelTop(Math.round(hdr.getBoundingClientRect().bottom + 8));
    }
  };

  const quietActive = isWithinQuietHours(
    settings?.quiet_hours_start,
    settings?.quiet_hours_end,
  );

  const unreadCount = useMemo(() => items.filter((i) => !i.read).length, [items]);
  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((i) => !i.read) : items),
    [items, filter],
  );

  useEffect(() => {
    if (!open) return;
    measureHeaderBottom();
    const onResize = () => measureHeaderBottom();
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, { passive: true });
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        title={
          quietActive
            ? 'Quiet hours active — alerts paused'
            : unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
              : 'Notifications'
        }
        className={cn(
          'relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors cursor-pointer',
          open
            ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
            : 'border-[var(--border)] bg-[var(--surface-alt)]/55 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]',
        )}
      >
        {quietActive ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
        {unreadCount > 0 && !quietActive && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[9px] font-bold text-white font-num shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ top: typeof window !== 'undefined' && window.innerWidth < 640 ? `${panelTop}px` : undefined }}
            className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto sm:top-[calc(100%+26px)] sm:w-[360px] rounded-[22px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-display text-sm font-bold">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[10px] font-bold font-num text-[var(--primary)]">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    title="Mark all read"
                    aria-label="Mark all notifications read"
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirmAction({
                        title: 'Clear all notifications?',
                        description: 'This removes every alert currently listed in your inbox.',
                        confirmLabel: 'Clear all',
                        variant: 'danger',
                      });
                      if (ok) clearAll();
                    }}
                    title="Clear all"
                    aria-label="Clear all notifications"
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <Link
                  to="/settings?tab=notifications"
                  onClick={() => setOpen(false)}
                  title="Notification settings"
                  aria-label="Notification settings"
                  className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]"
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Quiet hours notice */}
            {quietActive && (
              <div className="px-4 py-2 bg-[var(--surface-alt)]/70 border-b border-[var(--border)] flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <BellOff className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
                <span>Quiet hours active — new reminders are paused.</span>
              </div>
            )}

            {/* Filter tabs */}
            {items.length > 0 && (
              <div className="px-4 py-2 border-b border-[var(--border)] flex items-center gap-1.5">
                {(['all', 'unread'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={cn(
                      'rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                      filter === tab
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)]',
                    )}
                  >
                    {tab === 'all' ? `All (${items.length})` : `Unread (${unreadCount})`}
                  </button>
                ))}
              </div>
            )}

            {/* List */}
            <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border)]">
              {visibleItems.length === 0 ? (
                <div className="px-5 py-10 text-center space-y-1.5">
                  <Bell className="h-6 w-6 mx-auto text-[var(--text-muted)] opacity-50" />
                  <p className="text-sm font-semibold">
                    {filter === 'unread' ? "You're all caught up" : 'No notifications yet'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Reminders for habits, water, tasks, mood, and budgets will appear here.
                  </p>
                </div>
              ) : (
                visibleItems.map((item) => {
                  const meta = TOPIC_META[item.topic] ?? TOPIC_META.system;
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'group relative px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[var(--surface-alt)]/55',
                        !item.read && 'bg-[color-mix(in_srgb,var(--primary)_6%,transparent)]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          markRead(item.id);
                          setOpen(false);
                          navigate(item.route);
                        }}
                        className="flex-1 flex items-start gap-3 text-left min-w-0 cursor-pointer"
                      >
                        <span
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${meta.color} 16%, transparent)`,
                            color: meta.color,
                          }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold truncate flex items-center gap-1.5">
                              {!item.read && (
                                <span
                                  className="h-1.5 w-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.color }}
                                />
                              )}
                              {item.title}
                            </p>
                            <span className="text-[10px] text-[var(--text-muted)] font-num shrink-0">
                              {formatRelative(item.createdAt)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                            {item.body}
                          </p>
                        </div>
                      </button>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => dismiss(item.id)}
                          aria-label="Dismiss notification"
                          className="p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            snoozeTopic(item.topic, 60);
                            dismiss(item.id);
                          }}
                          title="Snooze this topic for 1 hour"
                          aria-label="Snooze 1 hour"
                          className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Clock className="h-2.5 w-2.5" /> 1h
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--surface-alt)]/35 flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-muted)]">Quiet hours & schedule</span>
              <Link
                to="/settings?tab=notifications"
                onClick={() => setOpen(false)}
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                Manage →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
