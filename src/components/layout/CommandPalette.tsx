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
  CalendarDays,
  BarChart3,
  Trophy,
  Settings,
  Plus,
} from 'lucide-react';
import { useUIStore } from '@/store';
import { useUserData } from '@/app/useUserData';
import { Modal } from '@/components/ui/primitives';

export function CommandPalette() {
  const { commandOpen, setCommandOpen, openQuickAdd } = useUIStore();
  const { habits, tasks, diaryEntries } = useUserData();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = [
      { id: 'p-home', label: 'Dashboard', hint: 'Page', icon: LayoutDashboard, run: () => navigate('/') },
      { id: 'p-tasks', label: 'Tasks & Focus', hint: 'Page', icon: CheckSquare, run: () => navigate('/tasks') },
      { id: 'p-cal', label: 'Calendar', hint: 'Page', icon: CalendarDays, run: () => navigate('/calendar') },
      { id: 'p-habits', label: 'Habits', hint: 'Page', icon: Flame, run: () => navigate('/habits') },
      { id: 'p-finance', label: 'Finance', hint: 'Page', icon: Wallet, run: () => navigate('/finance') },
      { id: 'p-wellness', label: 'Wellness', hint: 'Page', icon: Droplets, run: () => navigate('/wellness') },
      { id: 'p-diary', label: 'Diary', hint: 'Page', icon: BookOpen, run: () => navigate('/diary') },
      { id: 'p-insights', label: 'Insights', hint: 'Page', icon: BarChart3, run: () => navigate('/insights') },
      { id: 'p-ach', label: 'Achievements', hint: 'Page', icon: Trophy, run: () => navigate('/achievements') },
      { id: 'p-settings', label: 'Settings', hint: 'Page', icon: Settings, run: () => navigate('/settings') },
      { id: 'a-quick', label: 'Quick add...', hint: 'Action', icon: Plus, run: () => openQuickAdd('menu') },
    ];

    const habitItems = habits.map((h) => ({
      id: `h-${h.id}`,
      label: h.name,
      hint: 'Habit',
      icon: Flame,
      run: () => navigate(`/habits/${h.id}`),
    }));

    const taskItems = tasks.slice(0, 20).map((t) => ({
      id: `t-${t.id}`,
      label: t.title,
      hint: 'Task',
      icon: CheckSquare,
      run: () => navigate('/tasks'),
    }));

    const diaryItems = diaryEntries.slice(0, 15).map((d) => ({
      id: `d-${d.id}`,
      label: d.title || d.entry_date,
      hint: 'Diary',
      icon: BookOpen,
      run: () => navigate(`/diary/${d.entry_date}`),
    }));

    const all = [...pages, ...habitItems, ...taskItems, ...diaryItems];
    if (!q) return pages;
    return all.filter((i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)).slice(0, 16);
  }, [query, habits, tasks, diaryEntries, navigate, openQuickAdd]);

  return (
    <Modal open={commandOpen} onOpenChange={setCommandOpen} title="Search & commands">
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] px-3">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, habit, task, or diary entry..."
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </div>
        <div className="max-h-[300px] overflow-y-auto space-y-1">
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
                  <span className="text-xs text-[var(--text-muted)]">{item.hint}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
