import { motion } from 'framer-motion';

export type CharacterMood = 'idle' | 'tap' | 'celebrate';

export interface AnimatedCharacterProps {
  animate: boolean;
  mood: CharacterMood;
  sleepy: boolean;
}

export function SleepyZzz({ x, y, color }: { x: number; y: number; color: string }) {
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

/** 1. SANCTUARY — Graceful woodland deer with antlers & firefly glow */
export function SanctuaryDeerCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_24px_rgba(34,41,35,0.2)]">
      <defs>
        <linearGradient id="sn-coat" x1="80" y1="55" x2="170" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D79A66" />
          <stop offset="100%" stopColor="#A66539" />
        </linearGradient>
      </defs>
      <ellipse cx="132" cy="144" rx="66" ry="9" fill="rgba(63,99,76,0.2)" />
      {/* Floating botanical leaves / fireflies */}
      {[
        { cx: 64, cy: 52, c: '#3F634C', d: 0 },
        { cx: 196, cy: 48, c: '#B85D3B', d: 0.7 },
        { cx: 178, cy: 96, c: '#6B9976', d: 1.3 },
      ].map((m, i) => (
        <motion.circle
          key={i}
          cx={m.cx}
          cy={m.cy}
          r={excited ? 4.5 : 3.2}
          fill={m.c}
          opacity="0.7"
          animate={animate ? { y: [0, -10, 0], opacity: [0.35, 0.9, 0.35] } : undefined}
          transition={{ duration: excited ? 1.0 : 3.4, delay: m.d, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      <motion.g
        style={{ originX: '130px', originY: '136px' }}
        animate={
          animate
            ? excited
              ? { y: [0, -14, 0, -6, 0], rotate: [0, -3, 2, 0] }
              : sleepy
                ? { y: [0, 2, 0], scaleY: [1, 0.97, 1] }
                : { y: [0, -3, 0] }
            : undefined
        }
        transition={{ duration: excited ? 0.85 : 3.6, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Tail */}
        <motion.ellipse
          cx="86"
          cy="112"
          rx="10"
          ry="6"
          fill="#F6EDE1"
          style={{ originX: '94px', originY: '112px' }}
          animate={animate && !sleepy ? { rotate: excited ? [-24, 24, -24] : [-8, 10, -8] } : undefined}
          transition={{ duration: excited ? 0.35 : 2.2, repeat: Infinity }}
        />
        {/* Legs */}
        <rect x="100" y="118" width="9" height="26" rx="4.5" fill="#93542C" />
        <rect x="115" y="120" width="9" height="24" rx="4.5" fill="#A66539" />
        <rect x="138" y="120" width="9" height="24" rx="4.5" fill="#A66539" />
        <rect x="152" y="118" width="9" height="26" rx="4.5" fill="#93542C" />
        {/* Body */}
        <ellipse cx="128" cy="112" rx="38" ry="22" fill="url(#sn-coat)" />
        <circle cx="114" cy="108" r="3.2" fill="#FBF4EA" opacity="0.8" />
        <circle cx="126" cy="102" r="2.6" fill="#FBF4EA" opacity="0.7" />
        <circle cx="136" cy="110" r="3" fill="#FBF4EA" opacity="0.75" />
        {/* Neck & Head */}
        <motion.g
          style={{ originX: '154px', originY: '102px' }}
          animate={
            animate
              ? excited
                ? { rotate: [-4, 8, -4] }
                : sleepy
                  ? { rotate: 12 }
                  : { rotate: [-2, 3, -2] }
              : undefined
          }
          transition={{ duration: excited ? 0.5 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M144 106 L154 64 L172 68 L160 112 Z" fill="url(#sn-coat)" />
          {/* Antlers */}
          <path d="M158 58 L146 32 M152 44 L138 38 M168 58 L182 30 M174 44 L190 38" stroke="#5A422E" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Ears */}
          <ellipse cx="151" cy="59" rx="7" ry="11" transform="rotate(-28 151 59)" fill="#C68450" />
          <ellipse cx="176" cy="59" rx="7" ry="11" transform="rotate(28 176 59)" fill="#C68450" />
          {/* Head */}
          <ellipse cx="166" cy="68" rx="19" ry="14" fill="#DDA370" />
          <ellipse cx="182" cy="72" rx="9" ry="7" fill="#F7EDE0" />
          <circle cx="189" cy="70" r="3.6" fill="#2A211A" />
          {/* Eye */}
          {sleepy ? (
            <path d="M164 66 Q168 69 172 66" stroke="#2A211A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          ) : (
            <g>
              <circle cx="168" cy="65" r="3.1" fill="#1F2420" />
              <circle cx="169" cy="64" r="1.1" fill="#FFFFFF" />
            </g>
          )}
          {/* Sage scarf */}
          <path d="M146 92 Q158 98 168 92" stroke="#3F634C" strokeWidth="6" strokeLinecap="round" fill="none" />
        </motion.g>
      </motion.g>
      {sleepy && animate && <SleepyZzz x={182} y={40} color="#3F634C" />}
    </svg>
  );
}

/** 2. SOLSTICE — Serene sunlit sea turtle swimming with bubbles */
export function SolsticeTurtleCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_22px_rgba(14,116,144,0.25)]">
      <defs>
        <linearGradient id="sl-shell" x1="80" y1="55" x2="180" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="55%" stopColor="#0E7490" />
          <stop offset="100%" stopColor="#155E75" />
        </linearGradient>
      </defs>
      {/* Rising sunlit bubbles */}
      {[
        { cx: 74, cy: 110, r: 5, d: 0 },
        { cx: 192, cy: 102, r: 6.5, d: 0.5 },
        { cx: 184, cy: 126, r: 4, d: 1.1 },
      ].map((b, i) => (
        <motion.circle
          key={i}
          cx={b.cx}
          cy={b.cy}
          r={b.r}
          fill="rgba(255,255,255,0.45)"
          stroke="#0EA5E9"
          strokeWidth="1.2"
          animate={animate ? { y: [0, -34], opacity: [0.85, 0], scale: [0.9, 1.35] } : undefined}
          transition={{ duration: excited ? 1.2 : 2.8, delay: b.d, repeat: Infinity, ease: 'easeOut' }}
        />
      ))}
      <motion.g
        style={{ originX: '130px', originY: '88px' }}
        animate={
          animate
            ? excited
              ? { y: [0, -14, 0], rotate: [-6, 4, -6], x: [0, 8, 0] }
              : sleepy
                ? { y: [0, 3, 0] }
                : { y: [0, -7, 0], rotate: [-3, 2, -3] }
            : undefined
        }
        transition={{ duration: excited ? 0.9 : 3.8, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Back flipper */}
        <ellipse cx="92" cy="112" rx="14" ry="8" transform="rotate(28 92 112)" fill="#22A89B" />
        {/* Front swimming flipper */}
        <motion.ellipse
          cx="146"
          cy="112"
          rx="26"
          ry="10"
          fill="#2DD4BF"
          style={{ originX: '134px', originY: '104px' }}
          animate={animate ? { rotate: excited ? [-24, 30, -24] : [-14, 18, -14] } : undefined}
          transition={{ duration: excited ? 0.55 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Head */}
        <ellipse cx="186" cy="84" rx="18" ry="13" fill="#5EEAD4" />
        {sleepy ? (
          <path d="M186 81 Q190 84 194 81" stroke="#0F3B47" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        ) : (
          <g>
            <circle cx="190" cy="81" r="3" fill="#0F3B47" />
            <circle cx="191" cy="80" r="1.1" fill="#FFFFFF" />
          </g>
        )}
        <path d="M192 89 Q197 91 200 88" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        {/* Dome Shell */}
        <path d="M78 96 C78 52 174 52 174 96 Z" fill="url(#sl-shell)" />
        <path d="M98 70 L118 62 L138 62 L156 72 L144 88 L112 88 Z" fill="#F59E0B" opacity="0.28" stroke="#A7F3D0" strokeWidth="2" />
        <rect x="76" y="92" width="100" height="10" rx="5" fill="#FDE68A" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={190} y={54} color="#0E7490" />}
    </svg>
  );
}

/** 3. NORDIC — Cozy arctic fox with fluffy swishing tail & snowflakes */
export function NordicFoxCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_22px_rgba(30,58,76,0.16)]">
      <ellipse cx="130" cy="140" rx="70" ry="10" fill="rgba(59,130,150,0.16)" />
      {/* Drifting snowflakes */}
      {[
        { x: 64, y: 38, d: 0 },
        { x: 198, y: 32, d: 0.9 },
        { x: 146, y: 26, d: 1.6 },
      ].map((f, i) => (
        <motion.circle
          key={i}
          cx={f.x}
          cy={f.y}
          r={3.2}
          fill="#FFFFFF"
          stroke="#93C5FD"
          strokeWidth="1"
          animate={animate ? { y: [0, 32], x: [0, i % 2 ? 8 : -8], opacity: [0, 0.95, 0] } : undefined}
          transition={{ duration: 3.8, delay: f.d, repeat: Infinity }}
        />
      ))}
      <motion.g
        style={{ originX: '130px', originY: '130px' }}
        animate={animate ? (excited ? { y: [0, -16, 0] } : { y: [0, -3, 0] }) : undefined}
        transition={{ duration: excited ? 0.65 : 3.4, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Fluffy swishing tail */}
        <motion.path
          d="M100 120 C54 118 46 84 82 78 C98 76 112 96 114 116 Z"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1.8"
          style={{ originX: '104px', originY: '116px' }}
          animate={animate ? { rotate: excited ? [-16, 16, -16] : [-6, 6, -6] } : undefined}
          transition={{ duration: excited ? 0.35 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <path d="M58 92 C60 80 76 76 86 80 L76 98 Z" fill="#E2E8F0" />
        {/* Body */}
        <ellipse cx="132" cy="116" rx="34" ry="22" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.6" />
        {/* Cozy amber scarf */}
        <path d="M114 96 Q134 108 154 96" stroke="#C8553D" strokeWidth="9" strokeLinecap="round" fill="none" />
        {/* Head */}
        <polygon points="118,54 128,28 140,56" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <polygon points="146,54 160,28 168,58" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <polygon points="124,50 129,36 135,51" fill="#FBCFE8" opacity="0.65" />
        <polygon points="151,50 158,36 163,52" fill="#FBCFE8" opacity="0.65" />
        <ellipse cx="144" cy="76" rx="28" ry="22" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.6" />
        {/* Nose */}
        <ellipse cx="144" cy="84" rx="4.5" ry="3.2" fill="#1E293B" />
        {sleepy ? (
          <g stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d="M128 74 Q133 78 138 74" />
            <path d="M150 74 Q155 78 160 74" />
          </g>
        ) : (
          <g fill="#0F172A">
            <circle cx="133" cy="74" r="3.4" />
            <circle cx="155" cy="74" r="3.4" />
            <circle cx="134" cy="73" r="1.2" fill="#FFFFFF" />
            <circle cx="156" cy="73" r="1.2" fill="#FFFFFF" />
          </g>
        )}
      </motion.g>
      {sleepy && animate && <SleepyZzz x={170} y={48} color="#2B6777" />}
    </svg>
  );
}

/** 4. OBSERVATORY — Telemetry owl with orbital halo */
export function ObservatoryOwlCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_16px_26px_rgba(99,102,241,0.38)]">
      {/* Orbital telemetry ring */}
      <motion.g
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        animate={animate ? { rotate: 360 } : undefined}
        transition={{ duration: excited ? 4 : 18, repeat: Infinity, ease: 'linear' }}
      >
        <ellipse cx="130" cy="82" rx="74" ry="22" transform="rotate(-14 130 82)" fill="none" stroke="#818CF8" strokeWidth="2" strokeDasharray="10 8" opacity="0.55" />
        <circle cx="198" cy="66" r="4.5" fill="#38BDF8" />
      </motion.g>
      <motion.g
        style={{ originX: '130px', originY: '100px' }}
        animate={animate ? (excited ? { y: [0, -14, 0], scale: [1, 1.08, 1] } : { y: [0, -4, 0] }) : undefined}
        transition={{ duration: excited ? 0.7 : 3.2, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Ear tufts */}
        <polygon points="104,48 96,26 118,42" fill="#4F46E5" />
        <polygon points="156,48 164,26 142,42" fill="#4F46E5" />
        {/* Wings */}
        <motion.ellipse
          cx="92"
          cy="94"
          rx="14"
          ry="30"
          fill="#3730A3"
          style={{ originX: '100px', originY: '76px' }}
          animate={animate ? { rotate: excited ? [8, 36, 8] : [6, 14, 6] } : undefined}
          transition={{ duration: excited ? 0.35 : 2.8, repeat: Infinity }}
        />
        <motion.ellipse
          cx="168"
          cy="94"
          rx="14"
          ry="30"
          fill="#3730A3"
          style={{ originX: '160px', originY: '76px' }}
          animate={animate ? { rotate: excited ? [-8, -36, -8] : [-6, -14, -6] } : undefined}
          transition={{ duration: excited ? 0.35 : 2.8, repeat: Infinity }}
        />
        {/* Body */}
        <ellipse cx="130" cy="88" rx="34" ry="44" fill="#4338CA" />
        <ellipse cx="130" cy="102" rx="22" ry="26" fill="#C7D2FE" opacity="0.22" />
        {/* Face disc & glowing eyes */}
        <circle cx="116" cy="68" r="14" fill="#E0E7FF" opacity="0.16" stroke="#818CF8" strokeWidth="1.5" />
        <circle cx="144" cy="68" r="14" fill="#E0E7FF" opacity="0.16" stroke="#818CF8" strokeWidth="1.5" />
        {sleepy ? (
          <g stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M110 69 Q116 73 122 69" />
            <path d="M138 69 Q144 73 150 69" />
          </g>
        ) : (
          <g>
            <circle cx="116" cy="68" r="6" fill="#38BDF8" />
            <circle cx="144" cy="68" r="6" fill="#38BDF8" />
            <circle cx="118" cy="66" r="2.2" fill="#FFFFFF" />
            <circle cx="146" cy="66" r="2.2" fill="#FFFFFF" />
          </g>
        )}
        {/* Beak */}
        <polygon points="130,74 125,84 135,84" fill="#FBBF24" />
        {/* Perch feet */}
        <rect x="115" y="130" width="8" height="8" rx="3" fill="#FBBF24" />
        <rect x="137" y="130" width="8" height="8" rx="3" fill="#FBBF24" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={162} y={40} color="#818CF8" />}
    </svg>
  );
}

/** 5. ATELIER — Clockwork brass mechanical bird with spinning gear */
export function AtelierClockworkBirdCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_26px_rgba(212,163,94,0.28)]">
      <defs>
        <linearGradient id="at-brass" x1="80" y1="50" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D08A" />
          <stop offset="55%" stopColor="#D4A35E" />
          <stop offset="100%" stopColor="#8C6229" />
        </linearGradient>
      </defs>
      {/* Brass drafting pedestal arc */}
      <path d="M72 138 Q130 120 188 138" stroke="#D4A35E" strokeOpacity="0.45" strokeWidth="2.4" fill="none" />
      <motion.g
        style={{ originX: '130px', originY: '100px' }}
        animate={animate ? (excited ? { y: [0, -12, 0], rotate: [-4, 6, -4] } : { y: [0, -4, 0] }) : undefined}
        transition={{ duration: excited ? 0.65 : 3.1, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Tail feathers */}
        <polygon points="94,96 58,76 66,94 56,110" fill="#B5833E" />
        {/* Brass body */}
        <ellipse cx="128" cy="96" rx="38" ry="26" fill="url(#at-brass)" />
        {/* Spinning inner clockwork gear */}
        <motion.g
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          animate={animate ? { rotate: 360 } : undefined}
          transition={{ duration: excited ? 2 : 9, repeat: Infinity, ease: 'linear' }}
        >
          <circle cx="126" cy="98" r="14" fill="none" stroke="#2B2117" strokeWidth="3.5" strokeDasharray="5 4" />
          <circle cx="126" cy="98" r="7" fill="#FDE68A" stroke="#2B2117" strokeWidth="2" />
        </motion.g>
        {/* Head */}
        <circle cx="164" cy="68" r="21" fill="url(#at-brass)" />
        <polygon points="182,64 206,71 182,76" fill="#F59E0B" />
        {sleepy ? (
          <path d="M162 66 Q167 70 172 66" stroke="#2B2117" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        ) : (
          <g>
            <circle cx="168" cy="64" r="5" fill="#1C1917" />
            <circle cx="169" cy="63" r="2" fill="#FEF08A" />
          </g>
        )}
        {/* Crest key */}
        <line x1="158" y1="48" x2="152" y2="34" stroke="#D4A35E" strokeWidth="3" />
        <circle cx="150" cy="30" r="6" fill="none" stroke="#F5D08A" strokeWidth="2.8" />
        {/* Legs */}
        <line x1="120" y1="120" x2="120" y2="136" stroke="#A67432" strokeWidth="3.5" />
        <line x1="138" y1="120" x2="138" y2="136" stroke="#A67432" strokeWidth="3.5" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={182} y={40} color="#D4A35E" />}
    </svg>
  );
}

/** 6. WILDFLOWERS — Painted meadow butterfly with flapping wings */
export function WildflowersButterflyCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_22px_rgba(219,39,119,0.22)]">
      <defs>
        <linearGradient id="wf-wing" x1="60" y1="30" x2="130" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="55%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
      </defs>
      {/* Pollen motes */}
      {[
        { cx: 70, cy: 120, d: 0 },
        { cx: 192, cy: 48, d: 0.8 },
        { cx: 178, cy: 124, d: 1.4 },
      ].map((p, i) => (
        <motion.circle
          key={i}
          cx={p.cx}
          cy={p.cy}
          r={3.5}
          fill="#FBBF24"
          animate={animate ? { y: [0, -14, 0], opacity: [0.3, 0.9, 0.3] } : undefined}
          transition={{ duration: 2.8, delay: p.d, repeat: Infinity }}
        />
      ))}
      <motion.g
        style={{ originX: '130px', originY: '84px' }}
        animate={animate ? (excited ? { y: [0, -18, 0], rotate: [-8, 8, -8] } : { y: [0, -8, 0], x: [0, 5, -5, 0] }) : undefined}
        transition={{ duration: excited ? 0.8 : 3.8, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Left wing */}
        <motion.g
          style={{ originX: '130px', originY: '84px' }}
          animate={animate ? { scaleX: sleepy ? 0.85 : excited ? [1, 0.3, 1] : [1, 0.55, 1] } : undefined}
          transition={{ duration: excited ? 0.3 : 1.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M128 80 C84 22 40 48 66 90 C44 126 88 142 128 96 Z" fill="url(#wf-wing)" />
          <circle cx="88" cy="68" r="8" fill="#FFFFFF" opacity="0.55" />
          <circle cx="94" cy="108" r="6" fill="#FEF08A" opacity="0.7" />
        </motion.g>
        {/* Right wing */}
        <motion.g
          style={{ originX: '130px', originY: '84px' }}
          animate={animate ? { scaleX: sleepy ? 0.85 : excited ? [1, 0.3, 1] : [1, 0.55, 1] } : undefined}
          transition={{ duration: excited ? 0.3 : 1.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M132 80 C176 22 220 48 194 90 C216 126 172 142 132 96 Z" fill="url(#wf-wing)" />
          <circle cx="172" cy="68" r="8" fill="#FFFFFF" opacity="0.55" />
          <circle cx="166" cy="108" r="6" fill="#FEF08A" opacity="0.7" />
        </motion.g>
        {/* Body & antennae */}
        <ellipse cx="130" cy="86" rx="7" ry="26" fill="#4C1D95" />
        <path d="M128 62 Q114 38 104 42 M132 62 Q146 38 156 42" stroke="#4C1D95" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <circle cx="104" cy="42" r="3" fill="#EC4899" />
        <circle cx="156" cy="42" r="3" fill="#EC4899" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={166} y={40} color="#DB2777" />}
    </svg>
  );
}

/** 7. BOTANICAL GARDEN — Plump golden garden bee */
export function GardenBeeCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_20px_rgba(43,110,76,0.22)]">
      <motion.g
        style={{ originX: '130px', originY: '88px' }}
        animate={animate ? (excited ? { y: [0, -16, 0], x: [0, 12, -8, 0] } : { y: [0, -8, 0] }) : undefined}
        transition={{ duration: excited ? 0.75 : 2.4, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Rapid fluttering wings */}
        <motion.ellipse
          cx="118"
          cy="56"
          rx="22"
          ry="13"
          fill="#FFFFFF"
          fillOpacity="0.82"
          stroke="#6AA87F"
          strokeWidth="1.5"
          style={{ originX: '124px', originY: '70px' }}
          animate={animate && !sleepy ? { rotate: excited ? [-26, 20, -26] : [-14, 14, -14] } : undefined}
          transition={{ duration: excited ? 0.14 : 0.25, repeat: Infinity }}
        />
        <motion.ellipse
          cx="144"
          cy="58"
          rx="20"
          ry="12"
          fill="#FFFFFF"
          fillOpacity="0.72"
          stroke="#6AA87F"
          strokeWidth="1.5"
          style={{ originX: '138px', originY: '70px' }}
          animate={animate && !sleepy ? { rotate: excited ? [24, -18, 24] : [12, -12, 12] } : undefined}
          transition={{ duration: excited ? 0.14 : 0.25, repeat: Infinity }}
        />
        {/* Body */}
        <ellipse cx="132" cy="94" rx="44" ry="29" fill="#FBBF24" />
        {/* Stripes */}
        <rect x="106" y="68" width="12" height="52" rx="6" fill="#222923" />
        <rect x="128" y="66" width="12" height="56" rx="6" fill="#222923" />
        <polygon points="88,94 74,94 88,88" fill="#222923" />
        {/* Face */}
        {sleepy ? (
          <path d="M154 88 Q159 92 164 88" stroke="#222923" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        ) : (
          <g>
            <circle cx="158" cy="86" r="4.5" fill="#222923" />
            <circle cx="159.5" cy="84.5" r="1.6" fill="#FFFFFF" />
          </g>
        )}
        <circle cx="164" cy="96" r="5" fill="#FB7185" opacity="0.45" />
        <path d="M158 68 Q166 50 176 52 M152 68 Q156 48 164 46" stroke="#222923" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={176} y={48} color="#2B6E4C" />}
    </svg>
  );
}

/** 8. BAMBOO PANDA — Adorable bamboo-munching giant panda */
export function BambooPandaCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_20px_rgba(30,41,34,0.16)]">
      <ellipse cx="130" cy="144" rx="58" ry="10" fill="rgba(62,143,96,0.18)" />
      <motion.g
        style={{ originX: '130px', originY: '136px' }}
        animate={animate ? (excited ? { y: [0, -14, 0] } : { y: [0, -2.5, 0] }) : undefined}
        transition={{ duration: excited ? 0.65 : 3.2, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Ears */}
        <circle cx="96" cy="48" r="15" fill="#1F2933" />
        <circle cx="164" cy="48" r="15" fill="#1F2933" />
        {/* Round body */}
        <ellipse cx="130" cy="112" rx="44" ry="34" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
        {/* Dark arms */}
        <ellipse cx="90" cy="108" rx="14" ry="22" transform="rotate(24 90 108)" fill="#1F2933" />
        <ellipse cx="166" cy="108" rx="14" ry="22" transform="rotate(-28 166 108)" fill="#1F2933" />
        {/* Feet */}
        <ellipse cx="106" cy="138" rx="15" ry="10" fill="#1F2933" />
        <ellipse cx="154" cy="138" rx="15" ry="10" fill="#1F2933" />
        {/* Head */}
        <ellipse cx="130" cy="70" rx="38" ry="32" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
        {/* Eye patches */}
        <ellipse cx="114" cy="70" rx="11" ry="9" transform="rotate(-14 114 70)" fill="#1F2933" />
        <ellipse cx="146" cy="70" rx="11" ry="9" transform="rotate(14 146 70)" fill="#1F2933" />
        {sleepy ? (
          <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M109 70 Q114 74 119 70" />
            <path d="M141 70 Q146 74 151 70" />
          </g>
        ) : (
          <g fill="#FFFFFF">
            <circle cx="115" cy="69" r="3" />
            <circle cx="145" cy="69" r="3" />
          </g>
        )}
        <ellipse cx="130" cy="80" rx="5.5" ry="3.8" fill="#1F2933" />
        <circle cx="102" cy="82" r="5" fill="#FDA4AF" opacity="0.45" />
        <circle cx="158" cy="82" r="5" fill="#FDA4AF" opacity="0.45" />
        {/* Swaying bamboo stalk */}
        <motion.g
          style={{ originX: '164px', originY: '120px' }}
          animate={animate && !sleepy ? { rotate: excited ? [-10, 10, -10] : [-3, 4, -3] } : undefined}
          transition={{ duration: excited ? 0.4 : 2.6, repeat: Infinity }}
        >
          <rect x="158" y="64" width="7" height="60" rx="3" transform="rotate(-22 158 64)" fill="#3E8F60" />
          <ellipse cx="182" cy="68" rx="12" ry="4.5" transform="rotate(-28 182 68)" fill="#59B27B" />
        </motion.g>
      </motion.g>
      {sleepy && animate && <SleepyZzz x={170} y={40} color="#3E8F60" />}
    </svg>
  );
}
