import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { resolveThemeWorld, type ThemeWorld } from './themes';
import { cn } from '@/lib/utils';

// Code-split character packs so only the active theme's SVG artwork downloads on boot
const LazyNature = lazy(() =>
  import('./charactersNature').then((m) => ({
    default: ({
      world,
      animate,
      mood,
      sleepy,
    }: {
      world: ThemeWorld;
      animate: boolean;
      mood: CharacterMood;
      sleepy: boolean;
    }) => {
      switch (world) {
        case 'sanctuary':
          return <m.SanctuaryDeerCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'solstice':
          return <m.SolsticeTurtleCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'nordic':
          return <m.NordicFoxCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'atelier':
          return <m.AtelierClockworkBirdCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'flowers':
          return <m.WildflowersButterflyCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'garden':
          return <m.GardenBeeCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'panda':
          return <m.BambooPandaCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'observatory':
        default:
          return <m.ObservatoryOwlCharacter animate={animate} mood={mood} sleepy={sleepy} />;
      }
    },
  })),
);

const LazyAction = lazy(() =>
  import('./charactersAction').then((m) => ({
    default: ({
      world,
      animate,
      mood,
      sleepy,
    }: {
      world: ThemeWorld;
      animate: boolean;
      mood: CharacterMood;
      sleepy: boolean;
    }) => {
      switch (world) {
        case 'f1':
          return <m.F1CarCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'bikes':
          return <m.MotoBikeCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'dogs':
          return <m.GoldenPuppyCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'cats':
          return <m.VelvetCatCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'animals':
          return <m.SavannaLionCubCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'farm':
          return <m.SunnyRoosterCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'vanguard':
          return <m.VanguardHeroCharacter animate={animate} mood={mood} sleepy={sleepy} />;
        case 'nocturne':
        default:
          return <m.NocturneSentinelCharacter animate={animate} mood={mood} sleepy={sleepy} />;
      }
    },
  })),
);

export type CharacterMood = 'idle' | 'tap' | 'celebrate';

interface HeroCharacterProps {
  world: ThemeWorld;
  mood?: CharacterMood;
  sleepy?: boolean;
  onTap?: () => void;
  className?: string;
  /** Render static inside dense grids */
  staticMode?: boolean;
  size?: 'banner' | 'preview';
}

function SleepyZzz({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.text
          key={i}
          x={x + i * 11}
          y={y - i * 11}
          fill={color}
          fontSize={11 + i * 3}
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 0.9, 0], y: -12 }}
          transition={{ duration: 2.8, delay: i * 0.7, repeat: Infinity, ease: 'easeInOut' }}
        >
          z
        </motion.text>
      ))}
    </g>
  );
}

/**
 * 1. SAKURA — Graceful articulated soaring crane
 *    - Idle: smooth wing flaps, flowing tail plume, subtle altitude drift
 *    - Tap / Celebrate: triumphant soaring arc, rose-petal burst halo
 *    - Night: calm perched/drowsy tucked wing glide + sleepy Zzz
 */
function SakuraCraneCharacter({
  animate,
  mood,
  sleepy,
}: {
  animate: boolean;
  mood: CharacterMood;
  sleepy: boolean;
}) {
  const excited = mood === 'celebrate' || mood === 'tap';
  return (
    <svg viewBox="0 0 240 175" className="w-full h-full overflow-visible drop-shadow-[0_14px_24px_rgba(20,8,30,0.45)]">
      <defs>
        <linearGradient id="cr-wing" x1="60" y1="30" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF5FA" />
          <stop offset="68%" stopColor="#FCD6E8" />
          <stop offset="100%" stopColor="#C4A3FF" />
        </linearGradient>
        <radialGradient id="cr-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#EE7FB0" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#EE7FB0" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="122" cy="86" r="76" fill="url(#cr-halo)" />

      {/* Swirling blossom petals burst on tap / celebrate */}
      {(excited || !sleepy) && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.ellipse
              key={i}
              cx={82 + i * 24}
              cy={124 - (i % 2) * 18}
              rx={excited ? 7 : 5}
              ry={excited ? 3.5 : 2.5}
              fill={i % 2 === 0 ? '#F7A7CB' : '#FCE7F1'}
              animate={
                animate
                  ? excited
                    ? { y: [0, -56 - i * 8], x: [0, (i - 2) * 20], rotate: [0, 160], opacity: [0.95, 0] }
                    : { y: [0, 26], x: [0, -24], rotate: [0, 65], opacity: [0.15, 0.85, 0] }
                  : undefined
              }
              transition={{ duration: excited ? 1.2 : 4.2, delay: i * (excited ? 0.08 : 0.7), repeat: excited ? 0 : Infinity }}
            />
          ))}
        </g>
      )}

      {/* Articulated crane body */}
      <motion.g
        animate={
          animate
            ? excited
              ? { y: [0, -16, 4, 0], rotate: [-4, -10, 2, 0] }
              : sleepy
                ? { y: [0, 4, 0] }
                : { y: [0, -9, 0], rotate: [-2, 2, -2] }
            : undefined
        }
        style={{ originX: '120px', originY: '90px' }}
        transition={{ duration: excited ? 0.95 : sleepy ? 4.4 : 3.2, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Back far wing */}
        <motion.path
          d="M114 88 C92 50 62 34 38 42 C56 64 76 80 108 92 Z"
          fill="#E8B8D0"
          style={{ originX: '112px', originY: '90px' }}
          animate={animate ? { rotate: sleepy ? -8 : excited ? [-22, 18, -22] : [-12, 14, -12] } : undefined}
          transition={{ duration: excited ? 0.45 : 2.1, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Long trailing legs */}
        <path d="M88 104 L42 126 M84 108 L48 134" stroke="#3B2138" strokeWidth="3.2" strokeLinecap="round" />

        {/* Graceful torso */}
        <path
          d="M84 102 C104 82 142 82 162 96 C140 112 104 114 84 102 Z"
          fill="#FFF7FB"
        />

        {/* Curved S-neck & crowned head */}
        <path
          d="M150 92 C164 82 168 62 182 58 C188 56 196 58 202 62"
          fill="none"
          stroke="#FFF7FB"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="192" cy="58" r="9.5" fill="#FFF7FB" />
        {/* Traditional rose-crimson crown */}
        <ellipse cx="190" cy="50" rx="5.5" ry="3.2" fill="#EE4B89" />
        {/* Golden beak */}
        <polygon points="200,56 220,62 200,64" fill="#F3B57E" />
        {/* Eye: calm line when sleepy, bright dot when awake */}
        {sleepy ? (
          <path d="M193 58 Q196 60 198 58" fill="none" stroke="#2D1933" strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <circle cx="195" cy="57" r="2" fill="#2D1933" />
        )}

        {/* Foreground primary feathered wing */}
        <motion.path
          d="M118 92 C98 40 124 14 146 22 C156 50 144 76 132 94 Z"
          fill="url(#cr-wing)"
          stroke="#E5B6D2"
          strokeWidth="1.5"
          style={{ originX: '124px', originY: '92px' }}
          animate={animate ? { rotate: sleepy ? 12 : excited ? [-28, 22, -28] : [-14, 16, -14] } : undefined}
          transition={{ duration: excited ? 0.45 : 2.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Plum wingtips */}
        <motion.path
          d="M134 32 L148 24 M138 42 L152 36 M138 52 L151 48"
          stroke="#4C264F"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ originX: '124px', originY: '92px' }}
          animate={animate ? { rotate: sleepy ? 12 : excited ? [-28, 22, -28] : [-14, 16, -14] } : undefined}
          transition={{ duration: excited ? 0.45 : 2.1, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.g>

      {sleepy && animate && <SleepyZzz x={198} y={40} color="#F7A7CB" />}
    </svg>
  );
}

/**
 * 3. DEEP SPACE — Zero-gravity articulated astronaut
 *    - Idle: smooth weightless float, gentle tether sway, helmet glint, twinkling stars
 *    - Tap / Celebrate: happy spin/wave + cyan jetpack thruster burst + gold star confetti
 *    - Night: sleepy closed-eye HUD visor + softly drifting Zzz
 */
function AstronautCharacter({
  animate,
  mood,
  sleepy,
}: {
  animate: boolean;
  mood: CharacterMood;
  sleepy: boolean;
}) {
  const excited = mood === 'celebrate' || mood === 'tap';
  return (
    <svg viewBox="0 0 220 180" className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]">
      <defs>
        <radialGradient id="as-visor" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#090D21" />
        </radialGradient>
        <radialGradient id="as-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="116" cy="88" r="78" fill="url(#as-aura)" />

      {/* Gently curving life-support tether */}
      <motion.path
        d="M214 148 Q186 154 176 118 Q166 86 142 96"
        fill="none"
        stroke="#38BDF8"
        strokeWidth="2.5"
        strokeDasharray="5 5"
        strokeOpacity="0.55"
        animate={animate ? { d: [
          'M214 148 Q186 154 176 118 Q166 86 142 96',
          'M214 148 Q192 140 174 124 Q160 98 142 96',
          'M214 148 Q186 154 176 118 Q166 86 142 96',
        ] } : undefined}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Twinkling star companions */}
      {[[42, 48, '#FCD34D'], [182, 42, '#38BDF8'], [56, 136, '#A78BFA']].map(([x, y, fill], i) => (
        <motion.circle
          key={i}
          cx={x as number}
          cy={y as number}
          r={excited ? 5 : 3.2}
          fill={fill as string}
          animate={animate ? { scale: excited ? [0.6, 1.5, 0.8] : [0.8, 1.35, 0.8], opacity: [0.4, 1, 0.4] } : undefined}
          transition={{ duration: excited ? 0.65 : 2.6, delay: i * 0.45, repeat: Infinity }}
        />
      ))}

      {/* Astronaut rig */}
      <motion.g
        style={{ originX: '112px', originY: '92px' }}
        animate={
          animate
            ? excited
              ? { y: [0, -14, 0], rotate: [0, -12, 12, 0], scale: [1, 1.06, 1] }
              : { y: [-6, 6, -6], rotate: [-4, 4, -4] }
            : undefined
        }
        transition={{ duration: excited ? 1.0 : 4.2, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Thruster flame burst */}
        {(excited || !sleepy) && animate && (
          <motion.polygon
            points="92,130 100,158 112,130"
            fill="#38BDF8"
            opacity={excited ? 0.9 : 0.45}
            animate={{ scaleY: excited ? [0.8, 1.7, 0.9] : [0.7, 1.15, 0.7] }}
            transition={{ duration: excited ? 0.25 : 1.1, repeat: Infinity }}
            style={{ originX: '102px', originY: '130px' }}
          />
        )}

        {/* Jetpack */}
        <rect x="76" y="76" width="72" height="52" rx="14" fill="#94A3B8" />
        <rect x="82" y="80" width="60" height="44" rx="10" fill="#64748B" />

        {/* Torso suit */}
        <rect x="84" y="80" width="56" height="52" rx="18" fill="#F8FAFC" />
        {/* Chest telemetry pack */}
        <rect x="96" y="94" width="32" height="18" rx="5" fill="#1E293B" />
        <circle cx="104" cy="103" r="3" fill="#38BDF8" />
        <circle cx="113" cy="103" r="3" fill="#34D399" />
        <rect x="120" y="100" width="5" height="6" rx="1.5" fill="#FCD34D" />

        {/* Left waving articulated arm */}
        <motion.g
          style={{ originX: '84px', originY: '88px' }}
          animate={animate ? (excited ? { rotate: [-28, 36, -28] } : { rotate: [-8, 14, -8] }) : undefined}
          transition={{ duration: excited ? 0.45 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="52" y="78" width="34" height="16" rx="8" fill="#F8FAFC" />
          <circle cx="52" cy="86" r="8" fill="#38BDF8" />
        </motion.g>

        {/* Right arm */}
        <g transform="rotate(24 140 88)">
          <rect x="138" y="80" width="32" height="16" rx="8" fill="#F8FAFC" />
          <circle cx="170" cy="88" r="8" fill="#A78BFA" />
        </g>

        {/* Legs / zero-G boots */}
        <g transform="rotate(10 96 130)">
          <rect x="88" y="124" width="18" height="28" rx="7" fill="#E2E8F0" />
          <rect x="85" y="144" width="24" height="11" rx="5" fill="#475569" />
        </g>
        <g transform="rotate(-12 126 130)">
          <rect x="116" y="124" width="18" height="28" rx="7" fill="#E2E8F0" />
          <rect x="113" y="144" width="24" height="11" rx="5" fill="#475569" />
        </g>

        {/* Oversized expressive helmet */}
        <circle cx="112" cy="54" r="32" fill="#F8FAFC" />
        <ellipse cx="112" cy="54" rx="23" ry="18" fill="url(#as-visor)" />
        {/* Visor reflection arc */}
        <path d="M96 46 Q108 38 126 44" fill="none" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" opacity="0.65" />

        {/* Friendly eyes / sleepy closed eyes */}
        {sleepy ? (
          <g stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M99 56 Q103 59 107 56" />
            <path d="M117 56 Q121 59 125 56" />
          </g>
        ) : (
          <g fill="#E0F2FE">
            <circle cx="103" cy="56" r={excited ? 3.4 : 2.8} />
            <circle cx="121" cy="56" r={excited ? 3.4 : 2.8} />
          </g>
        )}

        {/* Antenna beacon */}
        <line x1="138" y1="36" x2="146" y2="20" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="146" cy="18" r="4" fill="#FCD34D" />
      </motion.g>

      {sleepy && animate && <SleepyZzz x={144} y={32} color="#38BDF8" />}
    </svg>
  );
}

export function HeroCharacter({
  world,
  mood = 'idle',
  sleepy = false,
  onTap,
  className,
  staticMode = false,
  size = 'banner',
}: HeroCharacterProps) {
  const key = resolveThemeWorld(world) ?? 'observatory';
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [docVisible, setDocVisible] = useState(true);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (staticMode) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [staticMode]);

  useEffect(() => {
    if (staticMode || typeof document === 'undefined') return;
    const onVis = () => setDocVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [staticMode]);

  const animate = !staticMode && !prefersReduced && inView && docVisible;

  const renderCharacter = () => {
    if (key === 'sakura') {
      return <SakuraCraneCharacter animate={animate} mood={mood} sleepy={sleepy} />;
    }
    if (key === 'space') {
      return <AstronautCharacter animate={animate} mood={mood} sleepy={sleepy} />;
    }
    const isAction =
      key === 'f1' ||
      key === 'bikes' ||
      key === 'dogs' ||
      key === 'cats' ||
      key === 'animals' ||
      key === 'farm' ||
      key === 'vanguard' ||
      key === 'nocturne';
    return (
      <Suspense fallback={null}>
        {isAction ? (
          <LazyAction world={key} animate={animate} mood={mood} sleepy={sleepy} />
        ) : (
          <LazyNature world={key} animate={animate} mood={mood} sleepy={sleepy} />
        )}
      </Suspense>
    );
  };

  return (
    <motion.div
      ref={ref}
      role={onTap ? 'button' : undefined}
      tabIndex={onTap ? 0 : undefined}
      aria-label={onTap ? `Interact with ${key} character` : undefined}
      onClick={onTap}
      onKeyDown={onTap ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } } : undefined}
      whileTap={onTap ? { scale: 0.94 } : undefined}
      className={cn(
        'relative flex items-center justify-center shrink-0 select-none',
        onTap && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-[20px]',
        size === 'preview' && 'scale-[0.95]',
        className,
      )}
    >
      {renderCharacter()}
    </motion.div>
  );
}
