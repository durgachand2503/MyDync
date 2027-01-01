import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Flame } from 'lucide-react';
import { useUIStore } from '@/app/store';
import {
  THEMES,
  getTimeOfDay,
  type ThemeWorld,
  type TimeOfDay,
} from '@/features/themes';
import { cn } from '@/lib/utils';
import { renderExtraWorldScene } from './WorldScenes';
import { HeroCharacter } from './HeroCharacters';

interface LivingSceneBannerProps {
  greeting: string;
  displayName: string;
  dateLabel: string;
  habitPct: number;
  streakDays: number;
  level: number;
  xp: number;
}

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

      {/* Subtle overhanging cherry blossom canopy & tranquil lake reflection */}
      <g style={{ transform: `translate3d(${tx * -14}px, ${ty * -4}px, 0)`, transition: 'transform 280ms ease-out' }}>
        <path d="M560 0 Q690 48 860 32" stroke="#2D1533" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="660" cy="32" r="24" fill="#EE7FB0" opacity="0.28" />
        <circle cx="708" cy="24" r="30" fill="#F7A7CB" opacity="0.26" />
        <circle cx="760" cy="34" r="22" fill="#D9BFFF" opacity="0.22" />
      </g>
      <rect y="224" width="1200" height="38" fill="#2A1633" opacity="0.45" />
      <rect x="752" y="234" width="108" height="2" rx="1" fill="#FCE7F1" opacity="0.45" className="animate-water-shimmer" />
      <rect x="774" y="246" width="64" height="1.5" rx="0.75" fill="#F7A7CB" opacity="0.35" className="animate-water-shimmer" />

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

function ThemeAmbientOverlay({ world }: { world: ThemeWorld }) {
  if (world === 'nordic') {
    return (
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none select-none" aria-hidden="true">
        {[120, 280, 440, 610, 770, 910, 1080].map((x, i) => (
          <circle key={x} cx={x} cy={-4} r={2.2 + (i % 3) * 0.8} fill="#FFFFFF" className="animate-snow-fall" style={{ animationDelay: `${i * 1.1}s`, animationDuration: `${8 + (i % 3) * 2}s` }} />
        ))}
      </svg>
    );
  }
  if (world === 'atelier' || world === 'nocturne') {
    const color = world === 'nocturne' ? '#93A8C8' : '#E7B572';
    return (
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none select-none" aria-hidden="true">
        {[140, 260, 390, 520, 650, 780, 920, 1060].map((x, i) => (
          <line key={x} x1={x} y1={-16} x2={x - 7} y2={14} stroke={color} strokeWidth="1.2" strokeLinecap="round" className="animate-rain-fall" style={{ animationDelay: `${i * 0.24}s`, animationDuration: `${1.5 + (i % 3) * 0.35}s` }} />
        ))}
      </svg>
    );
  }
  if (world === 'sanctuary' || world === 'garden' || world === 'panda') {
    const fill = world === 'garden' ? '#3B8E63' : world === 'panda' ? '#2C6E49' : '#6A9478';
    return (
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none select-none" aria-hidden="true">
        {[180, 420, 690, 880, 1040].map((x, i) => (
          <ellipse key={x} cx={x} cy={10} rx="7" ry="3.2" fill={fill} className="animate-leaf-float" style={{ animationDelay: `${i * 2.1}s` }} />
        ))}
      </svg>
    );
  }
  if (world === 'flowers' || world === 'sakura') {
    const fill = world === 'flowers' ? '#E28AA8' : '#F7A7CB';
    return (
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none select-none" aria-hidden="true">
        {[240, 510, 760, 940, 1110].map((x, i) => (
          <ellipse key={x} cx={x} cy={22 + (i % 2) * 18} rx="5.5" ry="3" fill={fill} className="animate-petal-drift" style={{ animationDelay: `${i * 2.2}s` }} />
        ))}
      </svg>
    );
  }
  if (world === 'space' || world === 'observatory' || world === 'cats') {
    return (
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none select-none" aria-hidden="true">
        {[[180, 42], [390, 76], [620, 34], [830, 58], [1040, 38], [960, 128]].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={1.8 + (i % 2)} fill="#E2E8F0" className="animate-star-twinkle" style={{ animationDelay: `${i * 0.65}s`, transformOrigin: `${x}px ${y}px` }} />
        ))}
      </svg>
    );
  }
  if (world === 'animals' || world === 'farm' || world === 'dogs') {
    return (
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none select-none" aria-hidden="true">
        {[220, 480, 710, 900, 1070].map((x, i) => (
          <circle key={x} cx={x} cy={195} r={2.2 + (i % 2)} fill="#E6A94C" className="animate-dust-rise" style={{ animationDelay: `${i * 1.9}s` }} />
        ))}
      </svg>
    );
  }
  return null;
}

export function ThemeSceneLayer({
  world,
  tod = 'afternoon',
  tx = 0,
  ty = 0,
}: {
  world: ThemeWorld;
  tod?: TimeOfDay;
  tx?: number;
  ty?: number;
}) {
  if (world === 'sanctuary') return <SanctuaryScene tod={tod} tx={tx} ty={ty} />;
  if (world === 'solstice') return <SolsticeScene tx={tx} ty={ty} />;
  if (world === 'nordic') return <NordicScene tx={tx} ty={ty} />;
  if (world === 'sakura') return <SakuraScene tx={tx} ty={ty} />;
  if (world === 'atelier') return <AtelierScene tx={tx} ty={ty} />;
  if (world === 'observatory') return <ObservatoryScene tx={tx} ty={ty} />;
  return renderExtraWorldScene(world, tx, ty);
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
  const characterAction = useUIStore((s) => s.characterAction);
  const triggerCharacter = useUIStore((s) => s.triggerCharacter);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [now, setNow] = useState(() => new Date());
  const tod: TimeOfDay = getTimeOfDay(now);
  const isSleepy = tod === 'night';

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

  const statusLine =
    tod === 'night'
      ? habitPct >= 100
        ? 'Every habit complete — wind down peacefully tonight.'
        : 'Quiet hours ahead. Wrap up one gentle priority.'
      : habitPct >= 100
        ? streakDays >= 7
          ? `All habits done · ${streakDays}-day streak going strong.`
          : 'All habits done today — protect the momentum.'
        : habitPct >= 60
          ? 'Strong rhythm today — finish the last stretch.'
          : habitPct > 0
            ? 'You are underway. One more win keeps the pace.'
            : 'Fresh canvas — start with your easiest win.';

  return (
    <motion.section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'relative overflow-hidden border border-[var(--border)] px-5 py-5 sm:px-8 sm:py-7',
        themeWorld === 'atelier' ? 'rounded-[18px]' : 'rounded-[28px]',
      )}
      style={{ boxShadow: 'var(--card-inset), var(--shadow-card)' }}
    >
      {/* Living layered parallax scene + subtle theme ambient motion */}
      <ThemeSceneLayer world={themeWorld} tod={tod} tx={tilt.x} ty={tilt.y} />
      <ThemeAmbientOverlay world={themeWorld} />

      {/* Subtle readability veil — top-to-bottom on phones, left-to-right on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:hidden"
        style={{
          background: isLightWorld
            ? 'linear-gradient(180deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.34) 58%, rgba(255,255,255,0.14) 100%)'
            : 'linear-gradient(180deg, rgba(8,10,15,0.62) 0%, rgba(8,10,15,0.34) 60%, rgba(8,10,15,0.18) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-0"
        style={{
          background: isLightWorld
            ? 'linear-gradient(90deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.28) 54%, transparent 100%)'
            : 'linear-gradient(90deg, rgba(8,10,15,0.64) 0%, rgba(8,10,15,0.24) 54%, transparent 100%)',
        }}
      />

      <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 sm:gap-x-6 sm:gap-y-0">
        {/* Balanced Left Column: live time/date eyebrow + greeting + momentum line */}
        <div className="min-w-0 max-w-xl space-y-1.5 sm:space-y-2.5 sm:py-1">
          {/* Live Time & Date eyebrow */}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="inline-flex items-baseline gap-1 font-display text-[15px] sm:text-[18px] font-bold font-num tracking-tight leading-none text-[var(--primary)]">
              {timeMain}
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-85">
                {dayPeriod}
              </span>
            </span>
            <span
              className={cn(
                'text-xs font-semibold',
                isLightWorld ? 'text-[var(--text)]/35' : 'text-white/35',
              )}
              aria-hidden="true"
            >
              ·
            </span>
            <span
              className={cn(
                'text-xs sm:text-[13px] font-medium tracking-tight',
                isLightWorld ? 'text-[var(--text)]/80' : 'text-white/80',
              )}
            >
              {dateLabel}
            </span>
          </div>

          <h1
            className={cn(
              'font-display text-[1.48rem] min-[390px]:text-[1.68rem] sm:text-[2.6rem] font-bold tracking-[-0.025em] leading-[1.06]',
              isLightWorld ? 'text-[var(--text)]' : 'text-white',
            )}
          >
            {greeting}, {displayName || 'friend'}
          </h1>

          <p
            className={cn(
              'hidden sm:block text-[13.5px] font-medium leading-snug max-w-[440px]',
              isLightWorld ? 'text-[var(--text)]/72' : 'text-white/70',
            )}
          >
            {statusLine}
          </p>

          {/* Desktop stats pill tucked directly underneath so zero dead gap exists */}
          <div className="hidden sm:block pt-2">
            <div
              className={cn(
                'inline-flex items-center gap-3.5 rounded-full border px-4 py-2 text-xs font-semibold font-num backdrop-blur-md flex-nowrap',
                isLightWorld
                  ? 'border-[var(--border)] bg-white/82 text-[var(--text)] shadow-sm'
                  : 'border-white/10 bg-white/[0.06] text-white/95',
              )}
            >
              <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--primary)' }}
                />
                {habitPct}% habits
              </span>
              <span
                aria-hidden="true"
                className={cn('h-3 w-px shrink-0', isLightWorld ? 'bg-black/12' : 'bg-white/16')}
              />
              <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-finance)] shrink-0" />
                {streakDays}d streak
              </span>
              <span
                aria-hidden="true"
                className={cn('h-3 w-px shrink-0', isLightWorld ? 'bg-black/12' : 'bg-white/16')}
              />
              <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
                Lvl {level} · {xp} XP
              </span>
            </div>
          </div>
        </div>

        {/* Single mounted interactive animated character (prevents duplicate SVG IDs across breakpoints) */}
        <div className="flex items-center justify-center sm:pr-2 lg:pr-6 shrink-0">
          <HeroCharacter
            world={themeWorld}
            mood={characterAction}
            sleepy={isSleepy}
            onTap={() => triggerCharacter('tap')}
            className="w-[120px] h-[94px] min-[390px]:w-[138px] min-[390px]:h-[108px] sm:w-[260px] sm:h-[182px] lg:w-[290px] lg:h-[196px]"
          />
        </div>

        {/* Mobile status line + full-width stats strip */}
        <div className="col-span-2 sm:hidden space-y-2.5">
          <p
            className={cn(
              'text-xs font-medium leading-snug',
              isLightWorld ? 'text-[var(--text)]/72' : 'text-white/70',
            )}
          >
            {statusLine}
          </p>
          <div
            className={cn(
              'inline-flex w-full items-center justify-between gap-1.5 min-[390px]:gap-2 rounded-full border px-2.5 min-[390px]:px-3 py-2 text-[10px] min-[390px]:text-[11px] font-semibold font-num tracking-tight backdrop-blur-md flex-nowrap',
              isLightWorld
                ? 'border-[var(--border)] bg-white/82 text-[var(--text)]'
                : 'border-white/10 bg-white/[0.06] text-white/95',
            )}
          >
            <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 min-[390px]:gap-1.5">
              <span
                className="h-1.5 w-1.5 min-[390px]:h-2 min-[390px]:w-2 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--primary)' }}
              />
              {habitPct}% habits
            </span>
            <span
              aria-hidden="true"
              className={cn('h-3 w-px shrink-0', isLightWorld ? 'bg-black/12' : 'bg-white/16')}
            />
            <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1">
              <Flame className="h-3 w-3 min-[390px]:h-3.5 min-[390px]:w-3.5 text-[var(--accent-finance)] shrink-0" />
              {streakDays}d streak
            </span>
            <span
              aria-hidden="true"
              className={cn('h-3 w-px shrink-0', isLightWorld ? 'bg-black/12' : 'bg-white/16')}
            />
            <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1">
              <Zap className="h-3 w-3 min-[390px]:h-3.5 min-[390px]:w-3.5 text-[var(--primary)] shrink-0" />
              Lvl {level} · {xp} XP
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
