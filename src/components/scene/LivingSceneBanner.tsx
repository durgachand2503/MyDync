import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Palette, Zap, Flame, Sun, Sunrise, Sunset, Moon } from 'lucide-react';
import { useUIStore } from '@/store';
import {
  THEMES,
  TIME_OF_DAY_LABEL,
  getTimeOfDay,
  type ThemeWorld,
  type TimeOfDay,
} from '@/themes/themes';
import { cn } from '@/lib/utils';
import { renderExtraWorldScene } from './WorldScenes';
import { ThemeCharacter } from './ThemeCharacter';

interface LivingSceneBannerProps {
  greeting: string;
  displayName: string;
  dateLabel: string;
  habitPct: number;
  streakDays: number;
  level: number;
  xp: number;
}

const TOD_ICON: Record<TimeOfDay, typeof Sun> = {
  morning: Sunrise,
  afternoon: Sun,
  sunset: Sunset,
  night: Moon,
};

function SanctuaryScene({ tod, tx, ty }: { tod: TimeOfDay; tx: number; ty: number }) {
  const palettes: Record<TimeOfDay, { sky1: string; sky2: string; orb: string; orbY: number; h1: string; h2: string; h3: string; water: string }> = {
    morning: {
      sky1: '#DCEADF',
      sky2: '#F8EFE0',
      orb: '#F6C97E',
      orbY: 78,
      h1: '#B5CBB4',
      h2: '#89A98D',
      h3: '#5B7B65',
      water: '#B4CEC8',
    },
    afternoon: {
      sky1: '#D5E5EA',
      sky2: '#F7F1E5',
      orb: '#F7D286',
      orbY: 56,
      h1: '#B3C7B3',
      h2: '#84A38A',
      h3: '#4E725B',
      water: '#A6C7CC',
    },
    sunset: {
      sky1: '#E6BFA9',
      sky2: '#F8E4CC',
      orb: '#E38A5C',
      orbY: 112,
      h1: '#C59A84',
      h2: '#9E7463',
      h3: '#6E554B',
      water: '#D3AE9A',
    },
    night: {
      sky1: '#C6CED4',
      sky2: '#E4E2DC',
      orb: '#F5F1E4',
      orbY: 62,
      h1: '#9BA9A4',
      h2: '#6F807B',
      h3: '#495854',
      water: '#8C9EA1',
    },
  };
  const p = palettes[tod];

  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sanc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.sky1} />
          <stop offset="100%" stopColor={p.sky2} />
        </linearGradient>
        <radialGradient id="sanc-orb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.orb} stopOpacity="0.85" />
          <stop offset="100%" stopColor={p.orb} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sanc-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.water} stopOpacity="0.72" />
          <stop offset="100%" stopColor={p.sky2} stopOpacity="0.92" />
        </linearGradient>
      </defs>

      <rect width="1200" height="260" fill="url(#sanc-sky)" />

      {/* Sun / Moon disc centered cleanly in the open canvas */}
      <g style={{ transform: `translate3d(${tx * -10}px, ${ty * -6}px, 0)`, transition: 'transform 280ms ease-out' }}>
        <circle cx="800" cy={p.orbY} r="108" fill="url(#sanc-orb-glow)" />
        <circle cx="800" cy={p.orbY} r={tod === 'night' ? 24 : 30} fill={p.orb} opacity="0.92" />
      </g>

      {/* Soft drifting clouds */}
      <g
        className="animate-cloud-drift"
        opacity="0.58"
        style={{ transform: `translate3d(${tx * -14}px, ${ty * -4}px, 0)` }}
      >
        <ellipse cx="260" cy="64" rx="88" ry="20" fill="#FFFDF8" />
        <ellipse cx="305" cy="54" rx="52" ry="18" fill="#FFFDF8" />
        <ellipse cx="700" cy="84" rx="74" ry="16" fill="#FFFDF8" />
      </g>

      {/* Distant hill ridge */}
      <path
        d="M-60 200 C180 128, 390 156, 610 132 C830 108, 1020 148, 1280 116 L1280 280 L-60 280 Z"
        fill={p.h1}
        opacity="0.6"
        style={{ transform: `translate3d(${tx * 6}px, ${ty * 2}px, 0)`, transition: 'transform 280ms ease-out' }}
      />

      {/* Mid meadow layer */}
      <path
        d="M-60 218 C160 156, 360 198, 600 176 C840 154, 1010 190, 1280 160 L1280 280 L-60 280 Z"
        fill={p.h2}
        opacity="0.52"
        style={{ transform: `translate3d(${tx * 12}px, ${ty * 4}px, 0)`, transition: 'transform 280ms ease-out' }}
      />

      {/* Reflective pond shimmer */}
      <ellipse cx="790" cy="232" rx="340" ry="44" fill="url(#sanc-water)" />
      <rect x="735" y="218" width="140" height="2" rx="1" fill="#FFFDF8" opacity="0.45" className="animate-water-shimmer" />
      <rect x="765" y="232" width="90" height="1.5" rx="0.75" fill="#FFFDF8" opacity="0.35" className="animate-water-shimmer" />

      {/* Foreground botanical contour */}
      <path
        d="M-60 248 C140 196, 320 228, 520 216 C690 206, 860 246, 1280 210 L1280 280 L-60 280 Z"
        fill={p.h3}
        opacity="0.28"
        style={{ transform: `translate3d(${tx * 18}px, ${ty * 6}px, 0)`, transition: 'transform 280ms ease-out' }}
      />
    </svg>
  );
}

const STARS = [
  { x: 64, y: 38, r: 1.2, o: 0.7 },
  { x: 142, y: 84, r: 1, o: 0.5 },
  { x: 224, y: 28, r: 1.5, o: 0.8 },
  { x: 318, y: 66, r: 1, o: 0.55 },
  { x: 430, y: 40, r: 1.4, o: 0.65 },
  { x: 520, y: 92, r: 1.1, o: 0.5 },
  { x: 640, y: 34, r: 1.6, o: 0.75 },
  { x: 760, y: 74, r: 1, o: 0.6 },
  { x: 842, y: 26, r: 1.3, o: 0.85 },
  { x: 938, y: 58, r: 1.1, o: 0.5 },
  { x: 1020, y: 30, r: 1.5, o: 0.8 },
  { x: 1126, y: 76, r: 1.2, o: 0.6 },
  { x: 1084, y: 122, r: 1, o: 0.45 },
  { x: 912, y: 138, r: 1.3, o: 0.55 },
  { x: 586, y: 142, r: 1, o: 0.4 },
];

function ObservatoryScene({ tx, ty }: { tx: number; ty: number }) {
  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="obs-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#090A14" />
          <stop offset="55%" stopColor="#0E1124" />
          <stop offset="100%" stopColor="#07080E" />
        </linearGradient>
        <radialGradient id="obs-aurora-1" cx="76%" cy="18%" r="48%">
          <stop offset="0%" stopColor="#6366F1" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#4F46E5" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#090A14" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="obs-aurora-2" cx="92%" cy="82%" r="42%">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#090A14" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="260" fill="url(#obs-bg)" />
      <rect width="1200" height="260" fill="url(#obs-aurora-1)" />
      <rect width="1200" height="260" fill="url(#obs-aurora-2)" />

      {/* Subtle orbital telemetry arcs */}
      <g
        fill="none"
        stroke="#818CF8"
        strokeOpacity="0.2"
        style={{ transform: `translate3d(${tx * 8}px, ${ty * 5}px, 0)`, transition: 'transform 280ms ease-out' }}
      >
        <ellipse cx="980" cy="240" rx="340" ry="200" strokeWidth="1" />
        <ellipse cx="980" cy="240" rx="460" ry="270" strokeWidth="0.8" strokeDasharray="4 8" />
        <ellipse cx="980" cy="240" rx="220" ry="130" strokeWidth="0.8" stroke="#22D3EE" strokeOpacity="0.28" />
      </g>

      {/* Distant starfield */}
      <g style={{ transform: `translate3d(${tx * -10}px, ${ty * -6}px, 0)`, transition: 'transform 280ms ease-out' }}>
        {STARS.map((s, idx) => (
          <circle key={idx} cx={s.x} cy={s.y} r={s.r} fill="#E0E7FF" opacity={s.o} />
        ))}
        <circle cx="980" cy="40" r="3.5" fill="#22D3EE" opacity="0.9" className="animate-water-shimmer" />
      </g>
    </svg>
  );
}

function AtelierScene({ tx, ty }: { tx: number; ty: number }) {
  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="atl-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B1611" />
          <stop offset="52%" stopColor="#14100C" />
          <stop offset="100%" stopColor="#231911" />
        </linearGradient>
        <radialGradient id="atl-lamp" cx="80%" cy="0%" r="58%">
          <stop offset="0%" stopColor="#D9A05B" stopOpacity="0.34" />
          <stop offset="58%" stopColor="#C4843D" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#14100C" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="260" fill="url(#atl-bg)" />
      <rect width="1200" height="260" fill="url(#atl-lamp)" />

      {/* Architectural brass compass arcs & Swiss drafting marks */}
      <g
        fill="none"
        stroke="#D9A05B"
        style={{ transform: `translate3d(${tx * 9}px, ${ty * 5}px, 0)`, transition: 'transform 260ms ease-out' }}
      >
        <circle cx="990" cy="190" r="185" strokeWidth="1" strokeOpacity="0.22" />
        <circle cx="990" cy="190" r="120" strokeWidth="0.9" strokeOpacity="0.32" strokeDasharray="3 6" />
        <circle cx="990" cy="190" r="52" strokeWidth="1.2" strokeOpacity="0.35" />
        <line x1="760" y1="190" x2="1190" y2="190" strokeWidth="0.7" strokeOpacity="0.2" />
        <line x1="990" y1="16" x2="990" y2="256" strokeWidth="0.7" strokeOpacity="0.2" />
      </g>

      {/* Subtle registration crosshairs */}
      <g
        stroke="#F0C283"
        strokeOpacity="0.28"
        strokeWidth="1"
        style={{ transform: `translate3d(${tx * -6}px, ${ty * -4}px, 0)`, transition: 'transform 260ms ease-out' }}
      >
        <path d="M40 34 v12 M34 40 h12" />
        <path d="M1156 34 v12 M1150 40 h12" />
        <path d="M40 214 v12 M34 220 h12" />
      </g>
    </svg>
  );
}

function SolsticeScene({ tx, ty }: { tx: number; ty: number }) {
  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sol-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#CBE7F3" />
          <stop offset="52%" stopColor="#F2F8FC" />
          <stop offset="100%" stopColor="#FDE5D7" />
        </linearGradient>
        <radialGradient id="sol-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F7C28D" stopOpacity="0.88" />
          <stop offset="55%" stopColor="#F5D7AE" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F5D7AE" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sol-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B9DC0" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#167EA6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0D6E96" stopOpacity="0.42" />
        </linearGradient>
      </defs>

      <rect width="1200" height="260" fill="url(#sol-sky)" />

      {/* Sunlit Mediterranean disc centered cleanly in open horizon */}
      <g style={{ transform: `translate3d(${tx * -10}px, ${ty * -5}px, 0)`, transition: 'transform 280ms ease-out' }}>
        <circle cx="795" cy="96" r="122" fill="url(#sol-sun)" />
        <circle cx="795" cy="96" r="29" fill="#FBE6C2" opacity="0.95" />
      </g>

      {/* Soft drifting clouds */}
      <g className="animate-cloud-drift" opacity="0.7" style={{ transform: `translate3d(${tx * -12}px, ${ty * -3}px, 0)` }}>
        <ellipse cx="290" cy="56" rx="84" ry="16" fill="#FFFFFF" />
        <ellipse cx="340" cy="48" rx="46" ry="14" fill="#FFFFFF" />
        <ellipse cx="730" cy="70" rx="68" ry="13" fill="#FFFFFF" />
      </g>

      {/* Distant headland */}
      <path
        d="M-40 176 Q140 128 320 156 T680 166 L1240 170 L1240 260 L-40 260 Z"
        fill="#A4CBD9"
        opacity="0.38"
        style={{ transform: `translate3d(${tx * 6}px, ${ty * 2}px, 0)`, transition: 'transform 280ms ease-out' }}
      />

      {/* Coastal sea horizon */}
      <path
        d="M-40 182 Q240 168 540 182 T1240 176 L1240 260 L-40 260 Z"
        fill="url(#sol-sea)"
        style={{ transform: `translate3d(${tx * 11}px, ${ty * 4}px, 0)`, transition: 'transform 280ms ease-out' }}
      />

      {/* Sun glint path on water */}
      <g className="animate-sea-glint" style={{ transformOrigin: '795px 210px' }}>
        <rect x="730" y="192" width="130" height="2.5" rx="1.2" fill="#FFFFFF" opacity="0.72" />
        <rect x="752" y="206" width="88" height="2" rx="1" fill="#FFFFFF" opacity="0.6" />
        <rect x="772" y="220" width="52" height="2" rx="1" fill="#FFFFFF" opacity="0.48" />
      </g>
    </svg>
  );
}

const PETALS = [
  { x: 1020, y: 42, r: 6, delay: '0s' },
  { x: 920, y: 74, r: 4.5, delay: '2s' },
  { x: 1110, y: 92, r: 5, delay: '4.2s' },
  { x: 840, y: 50, r: 4, delay: '1.3s' },
  { x: 760, y: 118, r: 5.5, delay: '3.5s' },
  { x: 980, y: 146, r: 4.5, delay: '5.5s' },
];

function SakuraScene({ tx, ty }: { tx: number; ty: number }) {
  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sak-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B1024" />
          <stop offset="52%" stopColor="#140D1B" />
          <stop offset="100%" stopColor="#2A162D" />
        </linearGradient>
        <radialGradient id="sak-glow" cx="78%" cy="28%" r="48%">
          <stop offset="0%" stopColor="#EE7FB0" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#B592FF" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#140D1B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sak-moon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDEAF3" stopOpacity="0.95" />
          <stop offset="65%" stopColor="#F2A4C8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#EE7FB0" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="260" fill="url(#sak-sky)" />
      <rect width="1200" height="260" fill="url(#sak-glow)" />

      {/* Crescent moon framed in open sky */}
      <g style={{ transform: `translate3d(${tx * -10}px, ${ty * -5}px, 0)`, transition: 'transform 280ms ease-out' }}>
        <circle cx="805" cy="92" r="96" fill="url(#sak-moon)" />
        <circle cx="805" cy="92" r="26" fill="#FCE7F1" opacity="0.96" />
        <circle cx="816" cy="84" r="24" fill="#201329" />
      </g>

      {/* Twilight ridge layers */}
      <path
        d="M-60 212 C180 142, 420 184, 680 148 C900 118, 1080 162, 1280 132 L1280 280 L-60 280 Z"
        fill="#331E3E"
        opacity="0.58"
        style={{ transform: `translate3d(${tx * 7}px, ${ty * 2}px, 0)`, transition: 'transform 280ms ease-out' }}
      />
      <path
        d="M-60 238 C220 188, 460 226, 740 202 C960 184, 1120 220, 1280 198 L1280 280 L-60 280 Z"
        fill="#1E1326"
        opacity="0.72"
        style={{ transform: `translate3d(${tx * 13}px, ${ty * 5}px, 0)`, transition: 'transform 280ms ease-out' }}
      />

      {/* Drifting rose-quartz petals */}
      <g>
        {PETALS.map((p, idx) => (
          <ellipse
            key={idx}
            cx={p.x}
            cy={p.y}
            rx={p.r}
            ry={p.r * 0.56}
            fill={idx % 2 === 0 ? '#F7A7CB' : '#D9BFFF'}
            className="animate-petal-drift"
            style={{ animationDelay: p.delay }}
          />
        ))}
      </g>
    </svg>
  );
}

function NordicScene({ tx, ty }: { tx: number; ty: number }) {
  return (
    <svg
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nor-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DCE8E8" />
          <stop offset="56%" stopColor="#F4F6F6" />
          <stop offset="100%" stopColor="#EDE6DD" />
        </linearGradient>
        <radialGradient id="nor-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E6B383" stopOpacity="0.65" />
          <stop offset="60%" stopColor="#EFE1D2" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#EDE6DD" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="260" fill="url(#nor-sky)" />

      {/* Low winter amber sun centered in open sky */}
      <g style={{ transform: `translate3d(${tx * -8}px, ${ty * -4}px, 0)`, transition: 'transform 280ms ease-out' }}>
        <circle cx="790" cy="92" r="106" fill="url(#nor-sun)" />
        <circle cx="790" cy="92" r="25" fill="#F2D7B9" opacity="0.94" />
      </g>

      {/* Architectural alpine peaks */}
      <path
        d="M520 260 L720 122 L840 198 L985 88 L1150 202 L1260 148 L1260 260 Z"
        fill="#B6C9CA"
        opacity="0.45"
        style={{ transform: `translate3d(${tx * 6}px, ${ty * 2}px, 0)`, transition: 'transform 280ms ease-out' }}
      />
      <path
        d="M640 260 L820 148 L930 218 L1085 118 L1260 228 L1260 260 Z"
        fill="#53777A"
        opacity="0.24"
        style={{ transform: `translate3d(${tx * 12}px, ${ty * 4}px, 0)`, transition: 'transform 280ms ease-out' }}
      />
      {/* Crisp misty horizon band */}
      <rect y="218" width="1200" height="44" fill="#F4F6F6" opacity="0.42" />
    </svg>
  );
}

export function LivingSceneBanner({
  greeting,
  displayName,
  dateLabel,
  habitPct,
  streakDays,
  level,
  xp,
}: LivingSceneBannerProps) {
  const themeWorld = useUIStore((s) => s.themeWorld);
  const setThemeShowcaseOpen = useUIStore((s) => s.setThemeShowcaseOpen);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [now, setNow] = useState(() => new Date());
  const tod: TimeOfDay = getTimeOfDay(now);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours24 = now.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutesStr = String(now.getMinutes()).padStart(2, '0');
  const dayPeriod = hours24 >= 12 ? 'PM' : 'AM';
  const timeMain = `${String(hours12).padStart(2, '0')}:${minutesStr}`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  };

  const worldMeta = THEMES[themeWorld];
  const isLightWorld = worldMeta.mode === 'light';
  const TodIcon = TOD_ICON[tod];

  const renderScene = (w: ThemeWorld) => {
    if (w === 'sanctuary') return <SanctuaryScene tod={tod} tx={tilt.x} ty={tilt.y} />;
    if (w === 'solstice') return <SolsticeScene tx={tilt.x} ty={tilt.y} />;
    if (w === 'nordic') return <NordicScene tx={tilt.x} ty={tilt.y} />;
    if (w === 'sakura') return <SakuraScene tx={tilt.x} ty={tilt.y} />;
    if (w === 'atelier') return <AtelierScene tx={tilt.x} ty={tilt.y} />;
    if (w === 'observatory') return <ObservatoryScene tx={tilt.x} ty={tilt.y} />;
    return renderExtraWorldScene(w, tilt.x, tilt.y);
  };

  return (
    <motion.section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'relative overflow-hidden border border-[var(--border)] px-5 py-6 sm:px-8 sm:py-8',
        themeWorld === 'atelier' ? 'rounded-[18px]' : 'rounded-[28px]',
      )}
      style={{ boxShadow: 'var(--card-inset), var(--shadow-card)' }}
    >
      {/* Living layered parallax scene */}
      {renderScene(themeWorld)}

      {/* Subtle readability veil — top-to-bottom on phones, left-to-right on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:hidden"
        style={{
          background: isLightWorld
            ? 'linear-gradient(180deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.34) 55%, rgba(255,255,255,0.16) 100%)'
            : 'linear-gradient(180deg, rgba(10,10,14,0.54) 0%, rgba(10,10,14,0.3) 60%, rgba(10,10,14,0.2) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-0"
        style={{
          background: isLightWorld
            ? 'linear-gradient(90deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.2) 58%, transparent 100%)'
            : 'linear-gradient(90deg, rgba(10,10,14,0.5) 0%, rgba(10,10,14,0.16) 60%, transparent 100%)',
        }}
      />

      <div className="relative z-10 flex flex-col gap-3.5 sm:gap-5">
        {/* Top bar: Time-of-day badge + Theme Switcher */}
        <div className="flex items-center justify-between gap-2">
          <div
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] font-semibold backdrop-blur-md whitespace-nowrap',
              isLightWorld
                ? 'border-[var(--border)] bg-white/75 text-[var(--text)]'
                : 'border-white/14 bg-black/28 text-white/90',
            )}
          >
            <TodIcon className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
            <span>{TIME_OF_DAY_LABEL[tod]}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setThemeShowcaseOpen(true)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer min-h-[34px] whitespace-nowrap',
                isLightWorld
                  ? 'border-[var(--border)] bg-white/80 text-[var(--text)] hover:bg-white'
                  : 'border-white/16 bg-black/30 text-white hover:bg-black/50',
              )}
            >
              <Palette className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
              <span aria-hidden="true">{worldMeta.emoji}</span>
              <span>{worldMeta.name}</span>
            </motion.button>
          </div>
        </div>

        {/* Main Hero Content: Clean left column + lively animated ThemeCharacter on ALL devices */}
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          <div className="max-w-xl space-y-2 sm:space-y-2.5 flex-1 min-w-0">
            <h1
              className={cn(
                'font-display text-[1.6rem] sm:text-[2.45rem] font-bold tracking-tight leading-[1.08]',
                isLightWorld ? 'text-[var(--text)]' : 'text-white',
              )}
            >
              {greeting}, {displayName || 'friend'}
            </h1>

            {/* Crisp, boxless Live Time & Date — legible on every screen width */}
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span
                className={cn(
                  'font-display text-lg sm:text-2xl font-bold font-num tracking-tight leading-none',
                  isLightWorld ? 'text-[var(--primary)]' : 'text-white',
                )}
              >
                {timeMain}
                <span
                  className={cn(
                    'text-[11px] sm:text-xs font-bold uppercase tracking-wider ml-1',
                    isLightWorld ? 'text-[var(--primary)]/80' : 'text-white/75',
                  )}
                >
                  {dayPeriod}
                </span>
              </span>
              <span
                className={cn(
                  'text-sm font-semibold',
                  isLightWorld ? 'text-[var(--text)]/40' : 'text-white/40',
                )}
                aria-hidden="true"
              >
                ·
              </span>
              <span
                className={cn(
                  'text-xs sm:text-[15px] font-semibold tracking-tight',
                  isLightWorld ? 'text-[var(--text)]/88' : 'text-white/90',
                )}
              >
                {dateLabel}
              </span>
            </div>

            <p
              className={cn(
                'text-xs sm:text-sm leading-relaxed max-w-md line-clamp-2 sm:line-clamp-none',
                isLightWorld ? 'text-[var(--text-muted)]' : 'text-white/72',
              )}
            >
              {worldMeta.tagline} — your daily habits, focus, wellness, and reflections in one calm rhythm.
            </p>
          </div>

          {/* Animated themed mascot visible on phone (compact) AND desktop (large) */}
          <div className="flex items-center justify-center sm:pr-2 lg:pr-8 shrink-0">
            <ThemeCharacter world={themeWorld} size={84} className="sm:hidden" />
            <ThemeCharacter world={themeWorld} size={146} className="hidden sm:inline-flex" />
          </div>
        </div>

        {/* Compact Status Pills — clean single row on phones with horizontal scroll safety */}
        <div className="flex items-center gap-1.5 sm:gap-2 pt-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span
            className={cn(
              'shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold font-num backdrop-blur-md',
              isLightWorld
                ? 'border-[var(--border)] bg-white/80 text-[var(--text)]'
                : 'border-white/12 bg-black/30 text-white',
            )}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-habits)' }} />
            {habitPct}% habits
          </span>
          <span
            className={cn(
              'shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold font-num backdrop-blur-md',
              isLightWorld
                ? 'border-[var(--border)] bg-white/80 text-[var(--text)]'
                : 'border-white/12 bg-black/30 text-white',
            )}
          >
            <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[var(--accent-finance)]" />
            {streakDays}d streak
          </span>
          <span
            className={cn(
              'shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold font-num backdrop-blur-md',
              isLightWorld
                ? 'border-[var(--border)] bg-white/80 text-[var(--text)]'
                : 'border-white/12 bg-black/30 text-white',
            )}
          >
            <Zap className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[var(--primary)]" />
            Lvl {level} · {xp} XP
          </span>
        </div>
      </div>
    </motion.section>
  );
}
