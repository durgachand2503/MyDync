import React, { useId } from 'react';
import { cn } from '@/lib/utils';

export function ProgressRing({
  value,
  max = 100,
  size = 96,
  strokeWidth = 9,
  color = 'var(--primary)',
  gradientTo,
  glow = false,
  label,
  sublabel,
  className,
  children,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  gradientTo?: string;
  glow?: boolean;
  label?: string;
  sublabel?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const rawId = useId().replace(/:/g, '');
  const gradId = `ring-g-${rawId}`;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);
  const strokeRef = gradientTo ? `url(#${gradId})` : color;

  return (
    <div
      className={cn('relative inline-flex items-center justify-center shrink-0', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(pct * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${Math.round(pct * 100)}% complete`}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        style={glow ? { filter: `drop-shadow(0 0 10px color-mix(in srgb, ${gradientTo ?? color} 42%, transparent))` } : undefined}
      >
        {gradientTo && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={color} />
              <stop offset="100%" stopColor={gradientTo} />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeRef}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children ?? (
          <>
            <span className="font-display text-lg font-bold tabular-nums leading-none">
              {Math.round(pct * 100)}%
            </span>
            {sublabel && (
              <span className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-none">
                {sublabel}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
