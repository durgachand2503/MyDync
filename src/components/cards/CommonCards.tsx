import React from 'react';
import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/primitives';
import { MoodFace } from '@/components/ui/MoodFace';

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'card-surface flex flex-col items-center justify-center text-center py-10 px-6 gap-3',
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-alt)] text-[var(--text-muted)]">
        {icon}
      </div>
      <div className="max-w-[320px]">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="text-sm text-[var(--text-muted)] mt-1">{description}</p>
      </div>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function StreakBadge({
  count,
  label = 'day',
  className,
}: {
  count: number;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums',
        count > 0
          ? 'bg-[color-mix(in_srgb,var(--accent-finance)_16%,transparent)] text-[var(--accent-finance)]'
          : 'bg-[var(--surface-alt)] text-[var(--text-muted)]',
        className,
      )}
    >
      <Flame className="h-3.5 w-3.5" />
      {count} {count === 1 ? label : `${label}s`}
    </span>
  );
}

export function RatingPicker({
  value,
  onChange,
  labels,
  color = 'var(--accent-wellness)',
  moodFaces = false,
}: {
  value: number;
  onChange: (v: 1 | 2 | 3 | 4 | 5) => void;
  labels?: string[];
  color?: string;
  moodFaces?: boolean;
}) {
  const items = [1, 2, 3, 4, 5] as const;
  return (
    <div className="flex items-center gap-2">
      {items.map((n) => {
        const selected = n === value;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={labels ? labels[n - 1] : `Rating ${n} of 5`}
            aria-pressed={selected}
            className={cn(
              'flex flex-1 flex-col items-center justify-center gap-1 rounded-[16px] border min-h-[50px] text-sm font-semibold tabular-nums transition-all active:scale-[0.96] cursor-pointer',
              selected
                ? 'border-transparent text-white shadow-sm'
                : 'border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:bg-[var(--surface-alt)]',
            )}
            style={selected ? { backgroundColor: color } : undefined}
          >
            {moodFaces ? (
              <MoodFace level={n} size={26} active={selected} />
            ) : (
              <span>{labels ? labels[n - 1] : n}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function HabitHeatmap({
  cells,
  color = 'var(--accent-habits)',
}: {
  cells: Array<{ date: string; ratio: number; status?: string }>;
  color?: string;
}) {
  return (
    <div
      className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1"
      aria-label="Habit completion heatmap"
    >
      {cells.map((cell) => {
        const opacity =
          cell.status === 'frozen'
            ? 0.45
            : cell.ratio >= 1
              ? 1
              : cell.ratio >= 0.5
                ? 0.65
                : cell.ratio > 0
                  ? 0.35
                  : 0;
        return (
          <div
            key={cell.date}
            title={`${cell.date}: ${cell.status === 'frozen' ? 'Frozen' : `${Math.round(cell.ratio * 100)}%`}`}
            className="h-3.5 w-3.5 rounded-[4px] bg-[var(--surface-alt)]"
            style={
              opacity > 0
                ? {
                    backgroundColor: cell.status === 'frozen' ? 'var(--accent-wellness)' : color,
                    opacity,
                  }
                : undefined
            }
          />
        );
      })}
    </div>
  );
}
