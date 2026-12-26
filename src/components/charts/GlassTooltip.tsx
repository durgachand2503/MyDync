export interface GlassTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    fill?: string;
  }>;
  valueFormatter?: (value: number | string, name?: string) => string;
}

export function GlassTooltip({ active, label, payload, valueFormatter }: GlassTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-[14px] border border-[var(--border)] bg-[var(--glass-strong)] backdrop-blur-xl px-3.5 py-2.5 shadow-[var(--shadow-popover)] text-xs space-y-1.5">
      {label !== undefined && (
        <p className="font-semibold text-[var(--text)] tabular-nums">{label}</p>
      )}
      {payload.map((entry, idx) => (
        <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || entry.fill || 'var(--primary)' }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-[var(--text)] tabular-nums">
            {valueFormatter && entry.value !== undefined
              ? valueFormatter(entry.value, entry.name)
              : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}
