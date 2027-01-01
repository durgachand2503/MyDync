import { useUIStore } from '@/app/store';
import { buildThemeIconSvg } from '@/features/themes';
import { THEMES, resolveThemeWorld, type ThemeWorld } from '@/features/themes';
import { cn } from '@/lib/utils';

export function MyDyncLogo({
  size = 36,
  showGlow = true,
  worldOverride,
  className,
}: {
  size?: number;
  showGlow?: boolean;
  worldOverride?: ThemeWorld;
  className?: string;
}) {
  const activeWorld = useUIStore((s) => s.themeWorld);
  const key = resolveThemeWorld(worldOverride ?? activeWorld) ?? 'observatory';
  const meta = THEMES[key];
  const svgMarkup = buildThemeIconSvg(key);
  const dataUri = `data:image/svg+xml,${encodeURIComponent(svgMarkup)}`;

  return (
    <span
      className={cn('relative inline-flex items-center justify-center shrink-0', className)}
      style={{ width: size, height: size }}
    >
      {showGlow && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute inset-0 rounded-[28%] blur-md transition-all duration-300 pointer-events-none',
            meta.mode === 'light' ? 'opacity-35' : 'opacity-70',
          )}
          style={{ backgroundColor: meta.tokens.primary }}
        />
      )}
      <img
        src={dataUri}
        alt={`MyDync — ${meta.name} icon`}
        width={size}
        height={size}
        decoding="async"
        className="relative rounded-[28%] select-none pointer-events-none"
        draggable={false}
      />
    </span>
  );
}
