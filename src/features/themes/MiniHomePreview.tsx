import { memo, useEffect, useRef, useState } from 'react';
import type { ThemeDefinition } from '@/features/themes';
import { HeroCharacter } from './HeroCharacters';
import { ThemeSceneLayer } from './LivingSceneBanner';

/**
 * Prominent scene + character preview card for each MyDync theme.
 * Defers mounting heavy off-screen SVG scenes via IntersectionObserver so opening
 * Theme Studio stays snappy on mobile while keeping exact card geometry.
 */
function MiniHomePreviewBase({
  theme,
  animateCharacter = false,
  eager = false,
}: {
  theme: ThemeDefinition;
  animateCharacter?: boolean;
  eager?: boolean;
}) {
  const t = theme.tokens;
  const isLight = theme.mode === 'light';
  const inkStrong = isLight ? t.text : '#F8FAFC';
  const inkSubtle = isLight ? 'rgba(15, 23, 42, 0.68)' : 'rgba(248, 250, 252, 0.78)';
  const chipBg = isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(10, 12, 18, 0.62)';
  const chipBorder = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.18)';
  const trackBg = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.2)';

  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(eager);

  useEffect(() => {
    if (mounted) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: '240px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted]);

  return (
    <div
      ref={rootRef}
      className="relative w-full aspect-[16/10] overflow-hidden"
      style={{
        background: theme.previewBg,
        borderBottom: `1px solid ${isLight ? 'rgba(15,23,42,0.1)' : t.border}`,
      }}
      aria-hidden="true"
    >
      {/* Real layered background scene (deferred while far off-screen) */}
      {mounted && (
        <div className="absolute inset-0">
          <ThemeSceneLayer world={theme.id} tod="afternoon" />
        </div>
      )}

      {/* Mode-aware readability scrim on the left so foreground UI stays high contrast */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(95deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.62) 42%, rgba(255,255,255,0.08) 78%, transparent 100%)'
            : 'linear-gradient(95deg, rgba(8,10,16,0.82) 0%, rgba(8,10,16,0.48) 44%, rgba(8,10,16,0.06) 80%, transparent 100%)',
        }}
      />

      {/* Subtle bottom vignette to anchor the mini dock & character */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
        style={{
          background: isLight
            ? 'linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.42) 100%)'
            : 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.34) 100%)',
        }}
      />

      {/* Prominent character stage on the right (deferred while far off-screen) */}
      {mounted && (
        <div className="pointer-events-none absolute right-0.5 bottom-0 w-[56%] h-[84%] sm:w-[62%] sm:h-[86%] flex items-end justify-end">
          <HeroCharacter
            world={theme.id}
            size="preview"
            staticMode={!animateCharacter}
            className="w-full h-full drop-shadow-[0_8px_16px_rgba(0,0,0,0.22)]"
          />
        </div>
      )}

      {/* Compact, high-contrast mini Home UI anchor on the left */}
      <div className="relative z-10 h-full w-[48%] p-2 sm:p-2.5 flex flex-col justify-between">
        {/* Mini brand mark (hide wordmark on narrow 2-column mobile cards for breathing room) */}
        <div className="inline-flex items-center gap-1.5">
          <span
            className="h-4 w-4 rounded-[5px] shrink-0 shadow-xs flex items-center justify-center text-[8px] font-black"
            style={{
              background: `linear-gradient(135deg, ${t.primary}, ${t.primaryEnd})`,
              color: t.primaryForeground,
            }}
          >
            M
          </span>
          <span
            className="hidden sm:inline text-[10px] font-bold tracking-tight leading-none"
            style={{ color: inkStrong }}
          >
            MyDync
          </span>
        </div>

        {/* Mini greeting & progress bars */}
        <div className="space-y-1.5">
          <p
            className="text-[10.5px] font-extrabold leading-none tracking-tight"
            style={{ color: inkStrong }}
          >
            Today
          </p>
          <p
            className="text-[8.5px] font-semibold leading-none"
            style={{ color: inkSubtle }}
          >
            4 / 5 habits
          </p>
          <div
            className="h-1.5 w-14 rounded-full overflow-hidden"
            style={{ backgroundColor: trackBg }}
          >
            <div
              className="h-full w-4/5 rounded-full"
              style={{
                background: `linear-gradient(90deg, ${t.accentHabits}, ${t.primary})`,
              }}
            />
          </div>
        </div>

        {/* Mini dock pill with theme primary quick-add chip */}
        <div
          className="inline-flex self-start items-center gap-1.5 rounded-full border px-1.5 py-0.5 backdrop-blur-sm"
          style={{ backgroundColor: chipBg, borderColor: chipBorder }}
        >
          <div className="flex items-center gap-0.5">
            {t.charts.slice(0, 3).map((hex) => (
              <span
                key={`${theme.id}-dot-${hex}`}
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span
            className="h-3.5 w-3.5 rounded-full flex items-center justify-center text-[9px] font-bold leading-none"
            style={{
              background: `linear-gradient(135deg, ${t.primary}, ${t.primaryEnd})`,
              color: t.primaryForeground,
            }}
          >
            +
          </span>
        </div>
      </div>
    </div>
  );
}

export const MiniHomePreview = memo(MiniHomePreviewBase);
