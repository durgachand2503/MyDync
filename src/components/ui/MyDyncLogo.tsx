import { useId } from 'react';
import { useUIStore } from '@/store';
import type { ThemeWorld } from '@/themes/themes';
import { cn } from '@/lib/utils';

interface LogoPalette {
  bgStart: string;
  bgEnd: string;
  strokeStart: string;
  strokeMid: string;
  strokeEnd: string;
  dot: string;
  glow: string;
  glowOpacity: string;
  border: string;
}

const LOGO_PALETTES: Record<ThemeWorld, LogoPalette> = {
  sanctuary: {
    bgStart: '#2D4A3A',
    bgEnd: '#5B7F67',
    strokeStart: '#FFFDF8',
    strokeMid: '#F5EDE0',
    strokeEnd: '#E7BC98',
    dot: '#E09264',
    glow: 'rgba(78, 114, 91, 0.28)',
    glowOpacity: 'opacity-45',
    border: 'rgba(255,255,255,0.2)',
  },
  solstice: {
    bgStart: '#0B4D6B',
    bgEnd: '#1E8EB5',
    strokeStart: '#FFFFFF',
    strokeMid: '#E4F5FC',
    strokeEnd: '#F8D4BA',
    dot: '#F2A06E',
    glow: 'rgba(13, 110, 150, 0.26)',
    glowOpacity: 'opacity-45',
    border: 'rgba(255,255,255,0.24)',
  },
  nordic: {
    bgStart: '#152F33',
    bgEnd: '#2F6267',
    strokeStart: '#FFFFFF',
    strokeMid: '#E5EFEF',
    strokeEnd: '#E7C19E',
    dot: '#DE9157',
    glow: 'rgba(31, 75, 79, 0.22)',
    glowOpacity: 'opacity-35',
    border: 'rgba(255,255,255,0.18)',
  },
  observatory: {
    bgStart: '#1E1B4B',
    bgEnd: '#4F46E5',
    strokeStart: '#FFFFFF',
    strokeMid: '#E0F2FE',
    strokeEnd: '#22D3EE',
    dot: '#22D3EE',
    glow: 'rgba(79, 70, 229, 0.45)',
    glowOpacity: 'opacity-90',
    border: 'rgba(255,255,255,0.18)',
  },
  atelier: {
    bgStart: '#231A12',
    bgEnd: '#784E27',
    strokeStart: '#FAF3E8',
    strokeMid: '#F2D6B0',
    strokeEnd: '#E2A95F',
    dot: '#E8B36A',
    glow: 'rgba(217, 160, 91, 0.34)',
    glowOpacity: 'opacity-80',
    border: 'rgba(240,194,131,0.26)',
  },
  sakura: {
    bgStart: '#2A1633',
    bgEnd: '#854276',
    strokeStart: '#FFF5FA',
    strokeMid: '#FCD6E8',
    strokeEnd: '#C6A8FF',
    dot: '#F7A7CB',
    glow: 'rgba(238, 127, 176, 0.38)',
    glowOpacity: 'opacity-85',
    border: 'rgba(255,214,234,0.22)',
  },
};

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
  const p = LOGO_PALETTES[themeWorld] ?? LOGO_PALETTES.observatory;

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
            p.glowOpacity,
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
          {/* Left "D" loop */}
          <path
            d="M21 20 H25.5 C32.5 20 35.5 25 35.5 32 C35.5 39 32.5 44 25.5 44 H21 V20 Z"
            stroke={`url(#${loopId})`}
            strokeWidth="4.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Interlocking right "C" arc wrapping seamlessly around D */}
          <path
            d="M44.5 23.2 C42 20.6 38.2 19.8 34.8 21.4 C30.5 23.5 29.2 28.4 30.8 33.4 C32.2 38 35.5 42.2 40.2 42.8 C42.8 43.1 44.8 42.1 46.2 40.6"
            stroke={`url(#${loopId})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Theme-matched apex dot */}
          <circle cx="35.6" cy="18.2" r="2.8" fill={p.dot} />
        </g>
      </svg>
    </span>
  );
}
