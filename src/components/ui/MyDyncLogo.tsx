import { useId } from 'react';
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
          className="absolute inset-0 rounded-[28%] bg-[#4F46E5]/35 blur-md opacity-0 dark:opacity-100 transition-opacity pointer-events-none"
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
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id={loopId} x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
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
          stroke="rgba(255,255,255,0.16)"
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
          {/* Glowing apex dot */}
          <circle cx="35.6" cy="18.2" r="2.8" fill="#22D3EE" />
        </g>
      </svg>
    </span>
  );
}
