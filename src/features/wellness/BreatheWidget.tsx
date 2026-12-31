import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

type PatternKey = 'box' | 'relax';

interface Phase {
  key: string;
  label: string;
  cue: string;
  seconds: number;
  scale: number;
}

const PATTERNS: Record<PatternKey, { name: string; ratio: string; phases: Phase[] }> = {
  box: {
    name: 'Box',
    ratio: '4-4-4-4',
    phases: [
      { key: 'inhale', label: 'Inhale', cue: 'Breathe in slowly through your nose', seconds: 4, scale: 1.15 },
      { key: 'hold1', label: 'Hold', cue: 'Soften your jaw and gently hold', seconds: 4, scale: 1.15 },
      { key: 'exhale', label: 'Exhale', cue: 'Release steadily through your mouth', seconds: 4, scale: 0.86 },
      { key: 'hold2', label: 'Rest', cue: 'Rest quietly before the next breath', seconds: 4, scale: 0.86 },
    ],
  },
  relax: {
    name: 'Calm',
    ratio: '4-7-8',
    phases: [
      { key: 'inhale', label: 'Inhale', cue: 'Draw a deep, quiet breath in', seconds: 4, scale: 1.15 },
      { key: 'hold', label: 'Hold', cue: 'Let stillness settle in your chest', seconds: 7, scale: 1.15 },
      { key: 'exhale', label: 'Exhale', cue: 'Long, slow exhale — let tension go', seconds: 8, scale: 0.85 },
    ],
  },
};

const RING_SIZE = 152;
const STROKE = 4;
const RADIUS = (RING_SIZE - STROKE * 2) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BreatheWidget() {
  const [patternKey, setPatternKey] = useState<PatternKey>('box');
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState<number>(PATTERNS.box.phases[0].seconds);
  const [cycles, setCycles] = useState(0);

  const pattern = PATTERNS[patternKey];
  const phases = pattern.phases;
  const phase = phases[phaseIdx % phases.length];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = (phaseIdx + 1) % phases.length;
        setPhaseIdx(nextIdx);
        if (nextIdx === 0) setCycles((c) => c + 1);
        return phases[nextIdx].seconds;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phaseIdx, phases]);

  const switchPattern = (next: PatternKey) => {
    setPatternKey(next);
    setRunning(false);
    setPhaseIdx(0);
    setSecLeft(PATTERNS[next].phases[0].seconds);
    setCycles(0);
  };

  const handleReset = () => {
    setRunning(false);
    setPhaseIdx(0);
    setSecLeft(phases[0].seconds);
    setCycles(0);
  };

  const progress = running ? (phase.seconds - secLeft + 1) / phase.seconds : 0;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const hasProgress = running || cycles > 0 || phaseIdx > 0;

  return (
    <Card className="relative overflow-hidden p-5 sm:p-6 h-full flex flex-col sm:flex-row items-center gap-6 sm:gap-7">
      {/* Subtle atmospheric aura behind the breathing orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 top-1/2 -translate-y-1/2 h-56 w-56 rounded-full opacity-22 blur-3xl"
        style={{ backgroundImage: 'var(--grad-wellness)' }}
      />

      {/* LEFT: Sculpted concentric Mindfulness Orb */}
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: RING_SIZE, height: RING_SIZE }}
      >
        {/* Outer translucent wave ring */}
        <motion.div
          aria-hidden="true"
          animate={{
            scale: running ? phase.scale : 0.96,
            opacity: running ? 0.2 : 0.08,
          }}
          transition={{ duration: running ? Math.min(phase.seconds, 4) : 1.2, ease: 'easeInOut' }}
          className="absolute inset-2 rounded-full"
          style={{ backgroundImage: 'var(--grad-wellness)' }}
        />

        {/* Middle delicate aura ring */}
        <motion.div
          aria-hidden="true"
          animate={{
            scale: running ? (phase.scale + 1) / 2 : 0.98,
            opacity: running ? 0.28 : 0.14,
          }}
          transition={{ duration: running ? Math.min(phase.seconds, 4) : 1.2, ease: 'easeInOut' }}
          className="absolute inset-5 rounded-full border border-[var(--accent-wellness)]/35"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--accent-wellness) 22%, transparent), transparent 72%)',
          }}
        />

        {/* Precision SVG countdown track */}
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="breatheArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-wellness)" />
              <stop offset="100%" stopColor="var(--primary)" />
            </linearGradient>
          </defs>
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={STROKE}
          />
          <motion.circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="url(#breatheArcGrad)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            animate={{ strokeDashoffset: running ? dashOffset : CIRCUMFERENCE }}
            transition={{ duration: 0.9, ease: 'linear' }}
          />
        </svg>

        {/* Airy inner core sphere */}
        <motion.div
          animate={{ scale: running ? 0.95 + (phase.scale - 0.85) * 0.35 : 1 }}
          transition={{ duration: running ? Math.min(phase.seconds, 4) : 1.2, ease: 'easeInOut' }}
          className="relative flex h-[104px] w-[104px] flex-col items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--glass-strong)] px-3 backdrop-blur-xl"
          style={{
            boxShadow: running
              ? '0 0 28px -8px color-mix(in srgb, var(--accent-wellness) 55%, transparent), inset 0 1px 0 rgba(255,255,255,0.12)'
              : 'inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          {running ? (
            <>
              <span className="font-display text-4xl font-bold font-num leading-none text-[var(--text)]">
                {secLeft}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-wellness)] mt-1">
                {phase.label}
              </span>
            </>
          ) : (
            <>
              <Wind className="h-5 w-5 text-[var(--accent-wellness)] mb-1.5" />
              <span className="text-[10px] font-semibold font-sans tabular-nums tracking-[0.12em] text-[var(--text-muted)] whitespace-nowrap">
                {pattern.ratio}
              </span>
            </>
          )}
        </motion.div>
      </div>

      {/* RIGHT: Serene Typography, Connected Rhythm Track & Balanced Controls */}
      <div className="relative z-10 flex-1 min-w-0 w-full flex flex-col justify-between gap-4 text-center sm:text-left">
        {/* Top metadata row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-wellness)]">
              Breathwork
            </span>
            <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" />
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {pattern.name} breathing
            </span>
          </div>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 px-2.5 py-0.5 text-[11px] font-semibold font-num text-[var(--text-muted)] shrink-0">
            {cycles} {cycles === 1 ? 'cycle' : 'cycles'}
          </span>
        </div>

        {/* Editorial cue */}
        <p className="font-display text-lg sm:text-[1.18rem] font-semibold leading-snug text-[var(--text)] max-w-md mx-auto sm:mx-0">
          {running
            ? phase.cue
            : 'Take one quiet minute to slow your pulse and restore clear focus.'}
        </p>

        {/* Connected Phase Track (sleeker than boxy pills) */}
        <div
          className={cn(
            'isolate grid gap-1.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/55 p-1',
            phases.length === 4 ? 'grid-cols-4' : 'grid-cols-3',
          )}
        >
          {phases.map((p, idx) => {
            const active = running && phaseIdx === idx;
            return (
              <div
                key={p.key}
                className={cn(
                  'relative flex flex-col items-center justify-center rounded-[10px] py-1.5 px-1 transition-colors',
                  active ? 'text-[var(--text)]' : 'text-[var(--text-muted)]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="breathe-active-phase"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-[10px] bg-[var(--surface)] border border-[var(--accent-wellness)]/45 shadow-xs"
                  />
                )}
                <span className="text-[11px] font-semibold leading-none">{p.label}</span>
                <span className="text-[10px] font-num opacity-75 mt-1">{p.seconds}s</span>
              </div>
            );
          })}
        </div>

        {/* Controls + Rhythm Switcher */}
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2.5 pt-0.5">
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[image:var(--grad-primary)] px-5 py-2.5 text-xs font-semibold text-[var(--primary-foreground)] min-h-[40px] shadow-[0_6px_18px_-6px_color-mix(in_srgb,var(--primary)_60%,transparent)] hover:brightness-105 transition-all cursor-pointer"
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? 'Pause' : hasProgress ? 'Resume' : 'Start session'}
            </motion.button>
            {hasProgress && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleReset}
                aria-label="Reset breathing session"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 px-3.5 py-2.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] min-h-[40px] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </motion.button>
            )}
          </div>

          {/* Subtle rhythm preset switcher */}
          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/55 p-0.5 text-[11px]">
            {(['box', 'relax'] as const).map((key) => {
              const selected = patternKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => switchPattern(key)}
                  className={cn(
                    'rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer',
                    selected
                      ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs border border-[var(--border)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]',
                  )}
                >
                  {PATTERNS[key].name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
