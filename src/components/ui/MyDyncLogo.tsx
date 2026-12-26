import { useId } from 'react';
import { useUIStore } from '@/store';
import { THEMES } from '@/themes/themes';
import { cn } from '@/lib/utils';

export function MyDyncLogo({
  size = 36,
  showGlow = true,
  className,
}: {
  size?: number;
  showGlow?: boolean;
  className?: string;
}) {
  const themeWorld = useUIStore((s) => s.themeWorld);
  const meta = THEMES[themeWorld] ?? THEMES.observatory;
  const p = meta.logo;

  const id = useId().replace(/:/g, '');
  const bgId = `md-bg-${id}`;
  const loopId = `md-loop-${id}`;
  const glowId = `md-glow-${id}`;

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
            meta.mode === 'light' ? 'opacity-40' : 'opacity-85',
          )}
          style={{ backgroundColor: p.glow }}
        />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative"
        aria-label="MyDync"
      >
        <defs>
          <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.bgStart} />
            <stop offset="100%" stopColor={p.bgEnd} />
          </linearGradient>
          <linearGradient id={loopId} x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.strokeStart} />
            <stop offset="55%" stopColor={p.strokeMid} />
            <stop offset="100%" stopColor={p.strokeEnd} />
          </linearGradient>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Rounded squircle badge */}
        <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${bgId})`} />
        <rect
          x="2.75"
          y="2.75"
          width="58.5"
          height="58.5"
          rx="17.25"
          stroke={p.border}
          strokeWidth="1.5"
        />

        {/* Interlocking D + C continuous sync-loop */}
        <g filter={`url(#${glowId})`}>
          <path
            d="M21 20 H25.5 C32.5 20 35.5 25 35.5 32 C35.5 39 32.5 44 25.5 44 H21 V20 Z"
            stroke={`url(#${loopId})`}
            strokeWidth="4.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M44.5 23.2 C42 20.6 38.2 19.8 34.8 21.4 C30.5 23.5 29.2 28.4 30.8 33.4 C32.2 38 35.5 42.2 40.2 42.8 C42.8 43.1 44.8 42.1 46.2 40.6"
            stroke={`url(#${loopId})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="35.6" cy="18.2" r="2.8" fill={p.dot} />
        </g>
      </svg>
    </span>
  );
}
