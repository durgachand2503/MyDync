import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Smooth GPU-friendly animated numeric counter (interruptible spring).
 * Honors prefers-reduced-motion automatically via Framer Motion's MotionConfig.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const mv = useMotionValue(value);
  const spring = useSpring(mv, { stiffness: 180, damping: 28, mass: 0.6 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    mv.set(value);
  }, [value, mv]);

  useEffect(() => {
    const unsub = spring.on('change', (v) => {
      setDisplay(Number.isFinite(v) ? v : value);
    });
    return unsub;
  }, [spring, value]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();

  return (
    <span className={cn('tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Subtle mouse-tracking radial spotlight card (desktop pointer devices only).
 * Uses GPU-composited radial overlay without shifting layout or reducing contrast.
 */
export function SpotlightCard({
  children,
  className,
  spotColor = 'var(--primary)',
}: {
  children: React.ReactNode;
  className?: string;
  spotColor?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={cn('card-surface relative overflow-hidden group', className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: pos.active
            ? `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, color-mix(in srgb, ${spotColor} 10%, transparent), transparent 72%)`
            : undefined,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Delicate magnetic button wrapper (subtle spring pull on desktop mouse hover).
 * Immediately snaps back smoothly when pointer leaves or button is pressed.
 */
export function MagneticButton({
  children,
  className,
  strength = 0.22,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });
  const scale = useTransform(x, [-8, 0, 8], [1.01, 1, 1.01]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(Math.max(-6, Math.min(6, dx * strength)));
    rawY.set(Math.max(-5, Math.min(5, dy * strength)));
  };

  const onLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y, scale }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn('inline-flex', className)}
    >
      {children}
    </motion.div>
  );
}
