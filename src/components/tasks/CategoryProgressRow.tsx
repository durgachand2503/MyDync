import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Dumbbell, Heart, Layers, Plus } from 'lucide-react';
import type { Subject, Task } from '@/types';
import { toLocalDateStr } from '@/lib/dates';
import { cn } from '@/lib/utils';

interface CategoryProgressRowProps {
  selectedDate: string;
  tasks: Task[];
  subjects: Subject[];
  selectedSubjectId: string; // '' means All
  onSelectSubject: (id: string) => void;
  onQuickCreateArea: (name: string, color: string) => void;
  onOpenNewSubject: () => void;
}

const SUGGESTED_AREAS = [
  { name: 'Work', color: '#6366F1', icon: Briefcase },
  { name: 'Fitness', color: '#10B981', icon: Dumbbell },
  { name: 'Self-care', color: '#F43F5E', icon: Heart },
];

export function CategoryProgressRow({
  selectedDate,
  tasks,
  subjects,
  selectedSubjectId,
  onSelectSubject,
  onQuickCreateArea,
  onOpenNewSubject,
}: CategoryProgressRowProps) {
  const { dayTasks, statsBySubject, totalDone, totalAll, missingSuggestions } = useMemo(() => {
    const forDay = tasks.filter((t) => {
      if (t.deleted_at) return false;
      if (!t.due_at) return false;
      return toLocalDateStr(new Date(t.due_at)) === selectedDate;
    });

    const map = new Map<string, { total: number; done: number }>();
    let doneCount = 0;
    for (const t of forDay) {
      if (t.status === 'done') doneCount += 1;
      if (!t.subject_id) continue;
      const cur = map.get(t.subject_id) ?? { total: 0, done: 0 };
      cur.total += 1;
      if (t.status === 'done') cur.done += 1;
      map.set(t.subject_id, cur);
    }

    const existingNames = new Set(subjects.map((s) => s.name.trim().toLowerCase()));
    const missing = SUGGESTED_AREAS.filter((a) => !existingNames.has(a.name.toLowerCase()));

    return {
      dayTasks: forDay,
      statsBySubject: map,
      totalDone: doneCount,
      totalAll: forDay.length,
      missingSuggestions: missing,
    };
  }, [tasks, subjects, selectedDate]);

  const allPct = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0;

  return (
    <div className="space-y-2.5">
      <div className="flex gap-3 overflow-x-auto pb-1">
        {/* All areas summary card */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelectSubject('')}
          className={cn(
            'card-surface shrink-0 min-w-[152px] p-3.5 text-left space-y-2.5 cursor-pointer transition-all',
            selectedSubjectId === '' && 'border-[var(--primary)] ring-1 ring-[var(--primary)]/40',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Layers className="h-3.5 w-3.5 text-[var(--primary)]" />
              All areas
            </span>
            <span className="text-[11px] font-semibold font-num text-[var(--text-muted)]">
              {allPct}%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--ring-track)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[image:var(--grad-primary)] transition-all duration-300"
              style={{ width: `${allPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--text-muted)] font-num">
            {totalDone} of {totalAll} done
          </p>
        </motion.button>

        {/* User subjects / life areas */}
        {subjects.map((sub) => {
          const st = statsBySubject.get(sub.id) ?? { total: 0, done: 0 };
          const pct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;
          const active = selectedSubjectId === sub.id;
          return (
            <motion.button
              key={sub.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectSubject(active ? '' : sub.id)}
              className={cn(
                'card-surface shrink-0 min-w-[152px] p-3.5 text-left space-y-2.5 cursor-pointer transition-all',
                active && 'ring-1',
              )}
              style={active ? { borderColor: sub.color, boxShadow: `0 0 0 1px ${sub.color}` } : undefined}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold truncate">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: sub.color }}
                  />
                  <span className="truncate">{sub.name}</span>
                </span>
                <span className="text-[11px] font-semibold font-num text-[var(--text-muted)]">
                  {pct}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: sub.color }}
                />
              </div>
              <p className="text-[11px] text-[var(--text-muted)] font-num">
                {st.done} of {st.total} done
              </p>
            </motion.button>
          );
        })}

        {/* Quick add new area card */}
        <button
          type="button"
          onClick={onOpenNewSubject}
          className="shrink-0 min-w-[116px] rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-alt)]/30 hover:bg-[var(--surface-alt)]/65 p-3.5 flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New area</span>
        </button>
      </div>

      {/* Optional 1-click suggestions for Work / Fitness / Self-care */}
      {missingSuggestions.length > 0 && dayTasks.length >= 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mr-1">
            Quick add areas:
          </span>
          {missingSuggestions.map(({ name, color, icon: Icon }) => (
            <button
              key={name}
              type="button"
              onClick={() => onQuickCreateArea(name, color)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer transition-colors"
            >
              <Icon className="h-3 w-3" style={{ color }} />
              + {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
