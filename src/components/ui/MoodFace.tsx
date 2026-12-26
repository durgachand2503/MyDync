import { cn } from '@/lib/utils';

export const MOOD_META: Record<1 | 2 | 3 | 4 | 5, { label: string; color: string; bg: string }> = {
  1: { label: 'Low', color: '#F43F5E', bg: 'rgba(244, 63, 94, 0.14)' },
  2: { label: 'Down', color: '#F97316', bg: 'rgba(249, 115, 22, 0.14)' },
  3: { label: 'Okay', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' },
  4: { label: 'Good', color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.14)' },
  5: { label: 'Great', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
};

/**
 * Custom minimalist duotone SVG mood faces (1–5) replacing generic system emojis.
 */
export function MoodFace({
  level,
  size = 28,
  active = false,
  className,
}: {
  level: 1 | 2 | 3 | 4 | 5;
  size?: number;
  active?: boolean;
  className?: string;
}) {
  const safeLevel = (Math.max(1, Math.min(5, Math.round(level))) as 1 | 2 | 3 | 4 | 5);
  const meta = MOOD_META[safeLevel];
  const stroke = active ? '#FFFFFF' : meta.color;
  const fill = active ? 'rgba(255,255,255,0.2)' : meta.bg;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={cn('shrink-0', className)}
      aria-label={meta.label}
    >
      <circle cx="16" cy="16" r="13" fill={fill} stroke={stroke} strokeWidth="1.9" />
      {/* Eyes */}
      {safeLevel === 5 ? (
        <>
          <path d="M10.2 13.4 C11 11.8 12.6 11.8 13.4 13.4" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M18.6 13.4 C19.4 11.8 21 11.8 21.8 13.4" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="11.8" cy="13" r="1.4" fill={stroke} />
          <circle cx="20.2" cy="13" r="1.4" fill={stroke} />
        </>
      )}
      {/* Mouth */}
      {safeLevel === 1 && (
        <path d="M10.8 21.8 C12.4 18.6 19.6 18.6 21.2 21.8" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
      )}
      {safeLevel === 2 && (
        <path d="M11.6 20.8 C13.2 19.2 18.8 19.2 20.4 20.8" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
      )}
      {safeLevel === 3 && (
        <line x1="11.6" y1="20" x2="20.4" y2="20" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
      )}
      {safeLevel === 4 && (
        <path d="M11.2 19.2 C13 21.8 19 21.8 20.8 19.2" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
      )}
      {safeLevel === 5 && (
        <path d="M10.4 18.6 C12 22.8 20 22.8 21.6 18.6" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
      )}
    </svg>
  );
}
