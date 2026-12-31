import { useState } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '@/components/ui/MotionPrimitives';

export interface BalanceRingItem {
  key: 'habits' | 'sleep' | 'hydration' | 'focus' | 'tasks';
  label: string;
  score: number | null; // 0-100 or null if not logged yet
  colorVar: string;
  detail: string;
}

interface BalanceRingsProps {
  items: BalanceRingItem[];
  totalScore: number;
  hasAnyData: boolean;
  size?: number;
}

export function BalanceRings({
  items,
  totalScore,
  hasAnyData,
  size = 188,
}: BalanceRingsProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const center = size / 2;
  const strokeWidth = 10;
  const gap = 3.5;

  const activeItem = items.find((i) => i.key === hoveredKey) ?? null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-7 w-full">
      {/* Concentric SVG Rings */}
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Life balance rings: overall score ${hasAnyData ? totalScore : 0}`}
        >
          {items.map((item, idx) => {
            const radius = center - strokeWidth / 2 - idx * (strokeWidth + gap) - 4;
            if (radius <= 20) return null;
            const circumference = 2 * Math.PI * radius;
            const pct = Math.min(100, Math.max(0, item.score ?? 0));
            const targetOffset = circumference * (1 - pct / 100);
            const isActive = hoveredKey === item.key;
            const dimmed = hoveredKey !== null && !isActive;

            return (
              <g
                key={item.key}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: dimmed ? 0.3 : 1 }}
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => setHoveredKey(isActive ? null : item.key)}
              >
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth={strokeWidth}
                />
                {pct > 0 && (
                  <motion.circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={item.colorVar}
                    strokeWidth={isActive ? strokeWidth + 1.5 : strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: targetOffset }}
                    transition={{
                      duration: 0.85,
                      delay: idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Center Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span
            className="font-display text-3xl font-bold font-num leading-none tracking-tight"
            style={activeItem ? { color: activeItem.colorVar } : undefined}
          >
            {activeItem ? (
              activeItem.score !== null ? (
                <AnimatedNumber value={activeItem.score} suffix="%" />
              ) : (
                '—'
              )
            ) : hasAnyData ? (
              <AnimatedNumber value={totalScore} />
            ) : (
              '—'
            )}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-1">
            {activeItem ? activeItem.label : 'Balance'}
          </span>
        </div>
      </div>

      {/* Interactive Ring Legend */}
      <div className="flex-1 min-w-0 w-full space-y-1.5">
        {items.map((item) => {
          const isActive = hoveredKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onMouseEnter={() => setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => setHoveredKey(isActive ? null : item.key)}
              className={`w-full flex items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-left transition-colors cursor-pointer ${
                isActive ? 'bg-[var(--surface-alt)]' : 'hover:bg-[var(--surface-alt)]/55'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.colorVar }}
                />
                <span className="text-xs font-semibold truncate">{item.label}</span>
                <span className="hidden sm:inline text-[11px] text-[var(--text-muted)] truncate">
                  {item.detail}
                </span>
              </span>
              <span className="text-xs font-semibold font-num text-[var(--text)] shrink-0">
                {item.score !== null ? `${item.score}%` : '—'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
