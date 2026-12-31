import type { ThemeDefinition } from '@/themes/themes';
import { ThemeCharacter } from '@/components/scene/ThemeCharacter';

/**
 * Miniature faithful Home screen preview for a given MyDync theme.
 * Renders the theme's exact tokens: status bar, header, hero banner, stats bar,
 * Balance Rings card, and bottom navigation dock with centered Quick-Add button.
 */
export function MiniHomePreview({ theme }: { theme: ThemeDefinition }) {
  const t = theme.tokens;
  const isLight = theme.mode === 'light';
  const mutedLine = isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.16)';
  const strongLine = isLight ? 'rgba(15,23,42,0.56)' : 'rgba(255,255,255,0.72)';

  return (
    <div
      className="relative w-full aspect-[16/13] overflow-hidden flex flex-col justify-between p-2"
      style={{ backgroundColor: t.bg, borderBottom: `1px solid ${t.border}` }}
      aria-hidden="true"
    >
      {/* Mini Top Header */}
      <div className="flex items-center justify-between gap-1 px-0.5 pb-1.5">
        <div className="flex items-center gap-1">
          <span
            className="h-3 w-3 rounded-[4px] shrink-0"
            style={{ background: 'linear-gradient(135deg, #1E1B4B, #4F46E5)' }}
          />
          <span className="h-1.5 w-8 rounded-full" style={{ backgroundColor: strongLine }} />
        </div>
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: mutedLine }} />
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: mutedLine }} />
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.primaryEnd})` }}
          />
        </div>
      </div>

      {/* Mini Hero Living Banner */}
      <div
        className="rounded-[10px] px-2 py-1.5 flex items-center justify-between gap-1.5 border"
        style={{
          background: theme.previewBg,
          borderColor: t.border,
        }}
      >
        <div className="flex-1 min-w-0 space-y-1">
          <div className="h-2 w-14 rounded-full" style={{ backgroundColor: strongLine }} />
          <div className="h-1.5 w-10 rounded-full" style={{ backgroundColor: mutedLine }} />
          {/* Unified mini stats strip */}
          <div
            className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 border"
            style={{
              backgroundColor: isLight ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.28)',
              borderColor: t.border,
            }}
          >
            <span className="h-1 w-1 rounded-full" style={{ backgroundColor: t.accentHabits }} />
            <span className="h-1 w-3 rounded-full" style={{ backgroundColor: mutedLine }} />
            <span className="h-1.5 w-px" style={{ backgroundColor: t.border }} />
            <span className="h-1 w-1 rounded-full" style={{ backgroundColor: t.accentFinance }} />
            <span className="h-1 w-3 rounded-full" style={{ backgroundColor: mutedLine }} />
          </div>
        </div>
        <ThemeCharacter world={theme.id} size={32} staticMode />
      </div>

      {/* Mini Balance Rings + Bento Card */}
      <div className="grid grid-cols-[1fr_1.1fr] gap-1.5 my-1.5 flex-1 min-h-0">
        <div
          className="rounded-[9px] border p-1.5 flex items-center justify-center"
          style={{ backgroundColor: t.surface, borderColor: t.border }}
        >
          <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
            <circle cx="18" cy="18" r="14" fill="none" stroke={mutedLine} strokeWidth="2.6" />
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke={t.accentHabits}
              strokeWidth="2.6"
              strokeDasharray="62 88"
              strokeLinecap="round"
            />
            <circle cx="18" cy="18" r="9.5" fill="none" stroke={mutedLine} strokeWidth="2.4" />
            <circle
              cx="18"
              cy="18"
              r="9.5"
              fill="none"
              stroke={t.primary}
              strokeWidth="2.4"
              strokeDasharray="36 60"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div
          className="rounded-[9px] border p-1.5 flex flex-col justify-center gap-1"
          style={{ backgroundColor: t.surface, borderColor: t.border }}
        >
          {t.charts.slice(0, 3).map((hex, i) => (
            <div key={`${theme.id}-bar-${i}`} className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: hex }} />
              <span
                className="h-1.5 rounded-full flex-1"
                style={{ backgroundColor: mutedLine }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Mini Bottom Navigation Dock with centered Quick-Add */}
      <div
        className="rounded-full border px-2 py-1 flex items-center justify-between"
        style={{ backgroundColor: t.navBg, borderColor: t.border }}
      >
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.primary }} />
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: mutedLine }} />
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: mutedLine }} />
        <span
          className="h-3.5 w-3.5 rounded-full flex items-center justify-center text-[8px] font-bold leading-none"
          style={{
            background: `linear-gradient(135deg, ${t.primary}, ${t.primaryEnd})`,
            color: t.primaryForeground,
          }}
        >
          +
        </span>
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: mutedLine }} />
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: mutedLine }} />
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: mutedLine }} />
      </div>
    </div>
  );
}
