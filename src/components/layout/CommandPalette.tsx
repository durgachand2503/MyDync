import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  CheckSquare,
  Flame,
  Wallet,
  Droplets,
  BookOpen,
  CalendarClock,
  CalendarDays,
  BarChart3,
  Trophy,
  Settings,
  Plus,
  Palette,
  Volume2,
  VolumeX,
  Timer,
  Bell,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUIStore, useTimerStore } from '@/app/store';
import { useUserData } from '@/app/useUserData';
import { logWater } from '@/db/actions';
import { formatMoney } from '@/lib/utils';
import { Modal } from '@/components/ui/primitives';

export function CommandPalette() {
  const { userId } = useAuth();
  const {
    commandOpen,
    setCommandOpen,
    openQuickAdd,
    ambiencePlaying,
    setAmbiencePlaying,
    pushToast,
  } = useUIStore();
  const { profile, habits, tasks, diaryEntries, transactions, categories } = useUserData();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const currency = profile?.currency ?? 'INR';

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const actions = [
      {
        id: 'a-water',
        label: 'Log +250 ml water',
        hint: 'Action',
        icon: Droplets,
        run: () => {
          if (!userId) return;
          void logWater(userId, 250).then(() =>
            pushToast({ title: '+250 ml logged', variant: 'success' }),
          );
        },
      },
      {
        id: 'a-focus',
        label: 'Start 25m focus session',
        hint: 'Action',
        icon: Timer,
        run: () => {
          const t = useTimerStore.getState();
          t.setConfig({ mode: 'pomodoro', focusMinutes: 25 });
          t.setPhase('focus');
          t.start();
          navigate('/tasks?tab=focus');
        },
      },
      {
        id: 'a-audio',
        label: ambiencePlaying ? 'Mute ambient sound' : 'Play ambient sound',
        hint: 'Action',
        icon: ambiencePlaying ? VolumeX : Volume2,
        run: () => setAmbiencePlaying(!ambiencePlaying),
      },
      {
        id: 'a-theme',
        label: 'Switch theme world (18 themes)',
        hint: 'Action',
        icon: Palette,
        run: () => navigate('/settings/themes'),
      },
      { id: 'a-quick', label: 'Quick add...', hint: 'Action', icon: Plus, run: () => openQuickAdd('menu') },
    ];

    const pages = [
      { id: 'p-home', label: 'Dashboard', hint: 'Page', icon: LayoutDashboard, run: () => navigate('/') },
      { id: 'p-tasks', label: 'Tasks & Focus', hint: 'Page', icon: CheckSquare, run: () => navigate('/tasks') },
      { id: 'p-sched', label: 'Daily Scheduler', hint: 'Page', icon: CalendarClock, run: () => navigate('/schedule') },
      { id: 'p-cal', label: 'Calendar', hint: 'Page', icon: CalendarDays, run: () => navigate('/calendar') },
      { id: 'p-habits', label: 'Habits', hint: 'Page', icon: Flame, run: () => navigate('/habits') },
      { id: 'p-finance', label: 'Finance', hint: 'Page', icon: Wallet, run: () => navigate('/finance') },
      { id: 'p-wellness', label: 'Wellness', hint: 'Page', icon: Droplets, run: () => navigate('/wellness') },
      { id: 'p-diary', label: 'Diary', hint: 'Page', icon: BookOpen, run: () => navigate('/diary') },
      { id: 'p-insights', label: 'Insights & Weekly Review', hint: 'Page', icon: BarChart3, run: () => navigate('/insights') },
      { id: 'p-ach', label: 'Achievements', hint: 'Page', icon: Trophy, run: () => navigate('/achievements') },
      { id: 'p-settings', label: 'Settings', hint: 'Page', icon: Settings, run: () => navigate('/settings') },
      { id: 'p-st-themes', label: 'Settings: Themes', hint: 'Settings', icon: Palette, run: () => navigate('/settings/themes') },
      { id: 'p-st-sounds', label: 'Settings: Sounds', hint: 'Settings', icon: Volume2, run: () => navigate('/settings/sounds') },
      { id: 'p-st-notif', label: 'Settings: Notifications', hint: 'Settings', icon: Bell, run: () => navigate('/settings/notifications') },
      { id: 'p-st-goals', label: 'Settings: Goals & Timer', hint: 'Settings', icon: Settings, run: () => navigate('/settings/goals') },
      { id: 'p-st-data', label: 'Settings: Data & Backup', hint: 'Settings', icon: Settings, run: () => navigate('/settings/data') },
    ];

    const habitItems = habits.map((h) => ({
      id: `h-${h.id}`,
      label: h.name,
      hint: `Habit · ${h.current_streak}d`,
      icon: Flame,
      run: () => navigate(`/habits/${h.id}`),
    }));

    const taskItems = tasks.slice(0, 40).map((t) => ({
      id: `t-${t.id}`,
      label: t.title,
      hint: t.status === 'done' ? 'Task (done)' : 'Task',
      icon: CheckSquare,
      run: () => navigate('/tasks'),
    }));

    const diaryItems = diaryEntries.slice(0, 30).map((d) => ({
      id: `d-${d.id}`,
      label: d.title || d.entry_date,
      hint: `Diary · ${d.entry_date}`,
      icon: BookOpen,
      run: () => navigate(`/diary/${d.entry_date}`),
    }));

    const txItems = transactions.slice(0, 40).map((tx) => {
      const catName = categories.find((c) => c.id === tx.category_id)?.name ?? tx.type;
      return {
        id: `tx-${tx.id}`,
        label: tx.note ? `${tx.note} (${formatMoney(tx.amount_minor, currency)})` : `${catName} · ${formatMoney(tx.amount_minor, currency)}`,
        hint: `Finance · ${tx.occurred_on}`,
        icon: Wallet,
        run: () => navigate('/finance'),
      };
    });

    if (!q) return [...actions, ...pages.slice(0, 9)];
    const all = [...actions, ...pages, ...habitItems, ...taskItems, ...diaryItems, ...txItems];
    return all
      .filter((i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q))
      .slice(0, 20);
  }, [
    query,
    habits,
    tasks,
    diaryEntries,
    transactions,
    categories,
    currency,
    ambiencePlaying,
    userId,
    navigate,
    openQuickAdd,
    setAmbiencePlaying,
    pushToast,
  ]);

  return (
    <Modal open={commandOpen} onOpenChange={setCommandOpen} title="Global search & commands">
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] px-3">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            autoFocus
            autoComplete="on"
            autoCorrect="on"
            autoCapitalize="sentences"
            spellCheck
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, habits, diary, transactions, or run an action..."
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </div>
        <div className="max-h-[340px] overflow-y-auto space-y-1">
          {items.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] text-center py-6">No matching results.</p>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    setQuery('');
                    item.run();
                  }}
                  className="w-full flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm hover:bg-[var(--surface-alt)] text-left cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  <span className="flex-1 truncate font-medium">{item.label}</span>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">{item.hint}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
