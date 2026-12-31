import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { resolveThemeWorld, type ThemeWorld } from '@/features/themes';
import { ThemeCharacter } from './ThemeCharacter';
import { cn } from '@/lib/utils';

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
 * 1. SUPERCARS — Articulated drifting metallic sports car
 *    - Idle: smooth drift bounce, spinning alloys, glowing headlight beam, drifting tire smoke
 *    - Tap / Celebrate: turbo flame burst, dramatic drift tilt, extra smoke plume & sparks
 *    - Night: sleepy dimmed lights + gentle Zzz
 */
function SupercarCharacter({
  animate,
  mood,
  sleepy,
}: {
  animate: boolean;
  mood: CharacterMood;
  sleepy: boolean;
}) {
  const boost = mood === 'celebrate' || mood === 'tap';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]">
      <defs>
        <linearGradient id="sc-body" x1="25" y1="60" x2="225" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A4C" />
          <stop offset="52%" stopColor="#FF5F1F" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="sc-glass" x1="80" y1="62" x2="170" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="sc-beam" x1="218" y1="92" x2="262" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity={sleepy ? 0.16 : 0.65} />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Asphalt shadow beneath drifting coupe */}
      <ellipse cx="132" cy="134" rx="92" ry="12" fill="rgba(0,0,0,0.42)" />

      {/* Rear drift tire smoke plumes */}
      {!sleepy && (
        <g>
          {[0, 1, 2].map((i) => (
            <motion.circle
              key={i}
              cx={54 - i * 16}
              cy={124 - i * 6}
              r={10 + i * 5}
              fill={boost ? 'rgba(255,237,213,0.48)' : 'rgba(226,232,240,0.28)'}
              animate={
                animate
                  ? {
                      x: boost ? [-2, -26 - i * 10] : [0, -14 - i * 6],
                      y: [0, -10 - i * 4],
                      scale: boost ? [0.9, 1.85] : [0.85, 1.45],
                      opacity: boost ? [0.65, 0] : [0.38, 0],
                    }
                  : undefined
              }
              transition={{ duration: boost ? 0.75 : 1.5, delay: i * 0.25, repeat: Infinity, ease: 'easeOut' }}
            />
          ))}
        </g>
      )}

      {/* Drifting car body group */}
      <motion.g
        style={{ originX: '132px', originY: '110px' }}
        animate={
          animate
            ? boost
              ? { rotate: [-4, -7, -2, -4], y: [0, -8, -1, 0], x: [0, 8, -2, 0] }
              : sleepy
                ? { y: [0, 1.5, 0], rotate: 0 }
                : { y: [0, -2.5, 0], rotate: [-2.5, -1, -2.5] }
            : { rotate: -2 }
        }
        transition={{
          duration: boost ? 0.65 : sleepy ? 3.8 : 1.6,
          repeat: boost ? 1 : Infinity,
          ease: 'easeInOut',
        }}
      >
        {/* Turbo exhaust flame on tap/celebrate */}
        {boost && animate && (
          <motion.polygon
            points="32,102 4,96 14,106 2,112 34,114"
            fill="#38BDF8"
            initial={{ scaleX: 0.4, opacity: 0 }}
            animate={{ scaleX: [0.6, 1.4, 0.85, 1.25], opacity: [0.4, 1, 0.7, 0] }}
            transition={{ duration: 0.7, repeat: mood === 'celebrate' ? 2 : 0 }}
            style={{ originX: '34px', originY: '108px' }}
          />
        )}

        {/* Headlight glow cone */}
        <polygon points="218,92 260,84 260,126 218,108" fill="url(#sc-beam)" />

        {/* Carbon rear wing */}
        <path d="M36 74 L58 74 L54 90 L38 90 Z" fill="#1E293B" />
        <rect x="26" y="70" width="38" height="5" rx="2.5" fill="#F8FAFC" />

        {/* Sculpted widebody chassis */}
        <path
          d="M32 108 L42 88 C62 82 78 62 114 60 L152 60 C176 62 190 78 214 86 C224 90 228 100 222 112 L198 118 L52 118 Z"
          fill="url(#sc-body)"
        />
        {/* Metallic highlight crease */}
        <path d="M52 94 Q130 82 212 96" stroke="#FED7AA" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />

        {/* Aerodynamic tinted canopy */}
        <path
          d="M84 82 C98 66 122 63 148 64 C166 65 178 74 188 83 Z"
          fill="url(#sc-glass)"
        />
        <path d="M104 68 L138 66" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" opacity="0.7" />

        {/* Glowing side intake & rear LED tail strip */}
        <path d="M112 100 L142 98 L138 108 L108 108 Z" fill="#0F172A" opacity="0.75" />
        <rect x="31" y="92" width="12" height="5" rx="2.5" fill="#FF3B30" />
        <ellipse cx="218" cy="96" rx="6" ry="3.5" fill={sleepy ? '#FDE68A' : '#FFFFFF'} />

        {/* Rear & Front multi-spoke spinning wheels */}
        {[72, 186].map((cx) => (
          <g key={cx} transform={`translate(${cx} 118)`}>
            <circle r="21" fill="#0F172A" stroke="#334155" strokeWidth="3.5" />
            <circle r="13" fill="#1E293B" />
            {/* Glowing orange brake caliper */}
            <path d="M-8 -8 A12 12 0 0 1 8 -8" stroke="#FB923C" strokeWidth="3" fill="none" />
            <motion.g
              animate={animate && !sleepy ? { rotate: 360 } : undefined}
              transition={{ duration: boost ? 0.25 : 0.75, repeat: Infinity, ease: 'linear' }}
            >
              {[0, 60, 120].map((deg) => (
                <line
                  key={deg}
                  x1="-11"
                  y1="0"
                  x2="11"
                  y2="0"
                  stroke="#E2E8F0"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle r="4" fill="#FF7A3D" />
            </motion.g>
          </g>
        ))}
      </motion.g>

      {/* Celebration sparks */}
      {mood === 'celebrate' && animate && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.circle
              key={i}
              cx={95 + i * 26}
              cy={58}
              r="3.8"
              fill={i % 2 === 0 ? '#FACC15' : '#38BDF8'}
              initial={{ scale: 0, opacity: 1, y: 0 }}
              animate={{ scale: [0, 1.3, 0], opacity: [1, 1, 0], y: -28 - (i % 3) * 14 }}
              transition={{ duration: 0.9, delay: i * 0.08 }}
            />
          ))}
        </g>
      )}

      {sleepy && animate && <SleepyZzz x={182} y={56} color="#FED7AA" />}
    </svg>
  );
}

/**
 * 2. SAKURA — Graceful articulated soaring crane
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
  const isShowcase = key === 'cars' || key === 'sakura' || key === 'space';

  if (!isShowcase) {
    return (
      <div ref={ref} className={cn('inline-flex items-center justify-center', className)} onClick={onTap}>
        <ThemeCharacter world={key} size={size === 'preview' ? 120 : 128} staticMode={!animate} />
      </div>
    );
  }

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
        className,
      )}
    >
      {key === 'cars' && <SupercarCharacter animate={animate} mood={mood} sleepy={sleepy} />}
      {key === 'sakura' && <SakuraCraneCharacter animate={animate} mood={mood} sleepy={sleepy} />}
      {key === 'space' && <AstronautCharacter animate={animate} mood={mood} sleepy={sleepy} />}
    </motion.div>
  );
}
