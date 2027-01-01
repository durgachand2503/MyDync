import { motion } from 'framer-motion';
import { SleepyZzz, type AnimatedCharacterProps } from './charactersNature';

/** 9. FORMULA 1 — Crimson open-wheel race car & driver helmet */
export function F1CarCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const boost = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(225,6,0,0.34)]">
      <ellipse cx="132" cy="134" rx="96" ry="11" fill="rgba(0,0,0,0.46)" />
      {/* Speed lines */}
      {!sleepy && animate && (
        <g stroke="#FF453A" strokeWidth="2.2" strokeLinecap="round" opacity={boost ? 0.85 : 0.45}>
          {[68, 92, 114].map((y, i) => (
            <motion.line
              key={i}
              x1="12"
              y1={y}
              x2={boost ? 66 : 44}
              y2={y}
              animate={{ x: [-12, -36], opacity: [0.8, 0] }}
              transition={{ duration: boost ? 0.35 : 0.8, delay: i * 0.16, repeat: Infinity }}
            />
          ))}
        </g>
      )}
      <motion.g
        style={{ originX: '132px', originY: '112px' }}
        animate={animate ? (boost ? { x: [0, 12, -3, 0], y: [0, -5, 0] } : { y: [0, -2, 0] }) : undefined}
        transition={{ duration: boost ? 0.45 : 1.4, repeat: boost ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Rear wing */}
        <path d="M36 74 H56 V106 H42 Z" fill="#E10600" />
        {/* Chassis */}
        <path d="M46 106 L88 86 L156 84 L224 106 L228 118 H46 Z" fill="#DC2626" />
        <path d="M96 86 L132 76 L156 84 Z" fill="#18181B" />
        {/* Driver helmet */}
        <circle cx="122" cy="78" r="11" fill="#F8FAFC" />
        <rect x="122" y="74" width="10" height="5" rx="2" fill="#38BDF8" />
        {/* Front wing */}
        <path d="M214 108 H240 V118 H212 Z" fill="#111827" />
        {/* Blinking rear rain light */}
        <motion.rect
          x="36"
          y="102"
          width="6"
          height="10"
          rx="2"
          fill="#FF3B30"
          animate={animate && !sleepy ? { opacity: [0.25, 1, 0.25] } : undefined}
          transition={{ duration: boost ? 0.25 : 0.7, repeat: Infinity }}
        />
        {/* Wheels */}
        {[76, 196].map((cx, i) => (
          <g key={i}>
            <circle cx={cx} cy="118" r="20" fill="#111318" stroke="#27272A" strokeWidth="3" />
            <motion.circle
              cx={cx}
              cy="118"
              r="11"
              fill="#27272A"
              stroke="#EF4444"
              strokeWidth="2.5"
              strokeDasharray="8 6"
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              animate={animate && !sleepy ? { rotate: 360 } : undefined}
              transition={{ duration: boost ? 0.35 : 0.9, repeat: Infinity, ease: 'linear' }}
            />
          </g>
        ))}
      </motion.g>
      {sleepy && animate && <SleepyZzz x={144} y={50} color="#FF453A" />}
    </svg>
  );
}

/** 10. MOTO & BIKES — Neon-lime leaning sportbike & rider */
export function MotoBikeCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const boost = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(154,230,0,0.28)]">
      <ellipse cx="132" cy="138" rx="82" ry="10" fill="rgba(0,0,0,0.45)" />
      <motion.g
        style={{ originX: '104px', originY: '118px' }}
        animate={animate ? (boost ? { rotate: [-14, 0], y: [0, -6, 0] } : { y: [0, -3, 0], rotate: [-2, 0, -2] }) : undefined}
        transition={{ duration: boost ? 0.65 : 1.5, repeat: boost ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Wheels */}
        {[78, 188].map((cx, i) => (
          <g key={i}>
            <circle cx={cx} cy="116" r="22" fill="#0F172A" stroke="#334155" strokeWidth="3.5" />
            <motion.circle
              cx={cx}
              cy="116"
              r="12"
              fill="none"
              stroke="#9AE600"
              strokeWidth="2.8"
              strokeDasharray="9 7"
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              animate={animate && !sleepy ? { rotate: 360 } : undefined}
              transition={{ duration: boost ? 0.4 : 1.0, repeat: Infinity, ease: 'linear' }}
            />
          </g>
        ))}
        {/* Bike frame */}
        <path d="M78 116 L112 88 L168 82 L188 116 L142 114 Z" fill="#1E293B" stroke="#9AE600" strokeWidth="3" strokeLinejoin="round" />
        {/* Rider body */}
        <path d="M108 78 L138 56 L160 72 L134 94 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        {/* Helmet */}
        <circle cx="152" cy="48" r="14" fill="#9AE600" />
        <path d="M152 44 H166 L164 52 H152 Z" fill="#0F172A" />
        {/* Headlight glow */}
        <polygon points="184,84 238,76 238,104 184,96" fill="#BEF264" opacity={sleepy ? 0.1 : 0.3} />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={168} y={34} color="#9AE600" />}
    </svg>
  );
}

/** 11. GOLDEN PAWS — Cheerful golden retriever puppy */
export function GoldenPuppyCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_20px_rgba(196,116,41,0.24)]">
      <ellipse cx="130" cy="142" rx="60" ry="10" fill="rgba(196,116,41,0.18)" />
      <motion.g
        style={{ originX: '130px', originY: '134px' }}
        animate={animate ? (excited ? { y: [0, -18, 0, -8, 0] } : { y: [0, -3, 0] }) : undefined}
        transition={{ duration: excited ? 0.75 : 2.2, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Wagging tail */}
        <motion.path
          d="M90 116 Q66 98 76 78"
          stroke="#D98B3A"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          style={{ originX: '92px', originY: '116px' }}
          animate={animate && !sleepy ? { rotate: excited ? [-30, 30, -30] : [-16, 16, -16] } : undefined}
          transition={{ duration: excited ? 0.22 : 0.55, repeat: Infinity }}
        />
        {/* Body */}
        <ellipse cx="128" cy="116" rx="38" ry="24" fill="#F2B866" />
        {/* Paws */}
        <rect x="102" y="128" width="14" height="14" rx="7" fill="#E39D42" />
        <rect x="142" y="128" width="14" height="14" rx="7" fill="#E39D42" />
        {/* Red collar */}
        <path d="M122 92 Q144 102 164 90" stroke="#C8553D" strokeWidth="8" strokeLinecap="round" fill="none" />
        {/* Head */}
        <ellipse cx="148" cy="68" rx="32" ry="26" fill="#F5C376" />
        {/* Floppy ears */}
        <motion.ellipse
          cx="114"
          cy="74"
          rx="10"
          ry="21"
          fill="#C97E2E"
          style={{ transformBox: 'fill-box', transformOrigin: 'top center' }}
          animate={animate && !sleepy ? { rotate: excited ? [-10, 6, -10] : [-4, 4, -4] } : undefined}
          transition={{ duration: excited ? 0.35 : 2.2, repeat: Infinity }}
        />
        <ellipse cx="182" cy="74" rx="10" ry="21" fill="#C97E2E" />
        {/* Happy snout & tongue */}
        <ellipse cx="152" cy="78" rx="14" ry="10" fill="#FCE7C8" />
        <ellipse cx="152" cy="74" rx="5.5" ry="4" fill="#2A1D13" />
        {!sleepy && (
          <path d="M148 82 Q152 92 156 82" fill="#F43F5E" />
        )}
        {sleepy ? (
          <g stroke="#2A1D13" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M136 62 Q141 66 146 62" />
            <path d="M158 62 Q163 66 168 62" />
          </g>
        ) : (
          <g fill="#2A1D13">
            <circle cx="140" cy="62" r="4" />
            <circle cx="164" cy="62" r="4" />
            <circle cx="141.5" cy="60.5" r="1.4" fill="#FFFFFF" />
            <circle cx="165.5" cy="60.5" r="1.4" fill="#FFFFFF" />
          </g>
        )}
      </motion.g>
      {sleepy && animate && <SleepyZzz x={178} y={40} color="#C47429" />}
    </svg>
  );
}

/** 12. VELVET CATS — Sleek twilight velvet cat with glowing amber eyes */
export function VelvetCatCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_16px_26px_rgba(240,155,106,0.28)]">
      <ellipse cx="132" cy="142" rx="58" ry="10" fill="rgba(0,0,0,0.42)" />
      <motion.g
        style={{ originX: '132px', originY: '132px' }}
        animate={animate ? (excited ? { y: [0, -14, 0] } : { y: [0, -2.5, 0] }) : undefined}
        transition={{ duration: excited ? 0.65 : 3.2, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Curving swishing tail */}
        <motion.path
          d="M96 124 C56 122 52 72 78 64"
          stroke="#2E2540"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          style={{ originX: '98px', originY: '124px' }}
          animate={animate ? { rotate: excited ? [-18, 18, -18] : [-8, 10, -8] } : undefined}
          transition={{ duration: excited ? 0.5 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Body */}
        <ellipse cx="134" cy="112" rx="34" ry="30" fill="#2A223B" />
        {/* Head & ears */}
        <polygon points="108,60 104,28 128,46" fill="#2A223B" />
        <polygon points="160,60 164,28 140,46" fill="#2A223B" />
        <polygon points="111,54 109,36 123,47" fill="#F09B6A" opacity="0.55" />
        <polygon points="157,54 159,36 145,47" fill="#F09B6A" opacity="0.55" />
        <ellipse cx="134" cy="68" rx="30" ry="25" fill="#322846" />
        {/* Golden bell collar */}
        <path d="M114 90 Q134 98 154 90" stroke="#F09B6A" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="134" cy="96" r="4.5" fill="#FBBF24" />
        {/* Eyes */}
        {sleepy ? (
          <g stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M118 68 Q123 72 128 68" />
            <path d="M140 68 Q145 72 150 68" />
          </g>
        ) : (
          <g>
            <ellipse cx="123" cy="67" rx="6" ry="5" fill="#FBBF24" />
            <ellipse cx="145" cy="67" rx="6" ry="5" fill="#FBBF24" />
            <ellipse cx="123" cy="67" rx="2" ry="4.5" fill="#14111D" />
            <ellipse cx="145" cy="67" rx="2" ry="4.5" fill="#14111D" />
          </g>
        )}
        {/* Nose & whiskers */}
        <polygon points="134,74 130,78 138,78" fill="#FDA4AF" />
        <g stroke="#E2E8F0" strokeWidth="1.2" opacity="0.55">
          <line x1="112" y1="76" x2="94" y2="73" />
          <line x1="112" y1="80" x2="94" y2="83" />
          <line x1="156" y1="76" x2="174" y2="73" />
          <line x1="156" y1="80" x2="174" y2="83" />
        </g>
      </motion.g>
      {sleepy && animate && <SleepyZzz x={170} y={40} color="#F09B6A" />}
    </svg>
  );
}

/** 13. SAVANNA WILD — Proud golden lion cub */
export function SavannaLionCubCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_22px_rgba(227,138,75,0.28)]">
      <ellipse cx="132" cy="142" rx="62" ry="10" fill="rgba(79,54,34,0.18)" />
      <motion.g
        style={{ originX: '132px', originY: '134px' }}
        animate={animate ? (excited ? { y: [0, -16, 0], rotate: [0, -3, 3, 0] } : { y: [0, -3, 0] }) : undefined}
        transition={{ duration: excited ? 0.7 : 2.8, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Tufted tail */}
        <motion.path
          d="M94 120 Q66 102 74 78"
          stroke="#D99B52"
          strokeWidth="6"
          fill="none"
          style={{ originX: '94px', originY: '120px' }}
          animate={animate && !sleepy ? { rotate: [-12, 16, -12] } : undefined}
          transition={{ duration: excited ? 0.35 : 1.6, repeat: Infinity }}
        />
        <circle cx="74" cy="78" r="7" fill="#854D0E" />
        {/* Body */}
        <ellipse cx="132" cy="116" rx="38" ry="24" fill="#E8AE60" />
        {/* Mane tuft halo */}
        <circle cx="144" cy="68" r="36" fill="#B45309" />
        <circle cx="122" cy="44" r="10" fill="#D97706" />
        <circle cx="166" cy="44" r="10" fill="#D97706" />
        {/* Face */}
        <ellipse cx="144" cy="70" rx="26" ry="22" fill="#F4C47C" />
        <ellipse cx="144" cy="78" rx="11" ry="8" fill="#FEF3C7" />
        <polygon points="144,74 139,79 149,79" fill="#451A03" />
        {sleepy ? (
          <g stroke="#451A03" strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d="M132 64 Q136 68 140 64" />
            <path d="M148 64 Q152 68 156 64" />
          </g>
        ) : (
          <g fill="#291507">
            <circle cx="135" cy="64" r="3.6" />
            <circle cx="153" cy="64" r="3.6" />
            <circle cx="136" cy="63" r="1.2" fill="#FFFFFF" />
            <circle cx="154" cy="63" r="1.2" fill="#FFFFFF" />
          </g>
        )}
      </motion.g>
      {sleepy && animate && <SleepyZzz x={182} y={40} color="#B45309" />}
    </svg>
  );
}

/** 14. SUNNY FARM — Spirited countryside rooster */
export function SunnyRoosterCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_14px_20px_rgba(158,52,38,0.22)]">
      <ellipse cx="130" cy="142" rx="54" ry="9" fill="rgba(71,124,70,0.2)" />
      <motion.g
        style={{ originX: '130px', originY: '136px' }}
        animate={animate ? (excited ? { y: [0, -14, 0] } : { y: [0, -3, 0] }) : undefined}
        transition={{ duration: excited ? 0.65 : 2.6, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Tail plume */}
        <path d="M96 98 C56 60 54 94 74 114 Z" fill="#1E3A2F" />
        <path d="M98 92 C68 54 66 84 82 108 Z" fill="#B84232" />
        {/* Legs */}
        <line x1="120" y1="122" x2="120" y2="140" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
        <line x1="140" y1="122" x2="140" y2="140" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
        {/* Body */}
        <ellipse cx="128" cy="102" rx="34" ry="26" fill="#FBF7EC" stroke="#E5DEC9" strokeWidth="1.5" />
        {/* Flapping wing */}
        <motion.ellipse
          cx="124"
          cy="102"
          rx="18"
          ry="12"
          fill="#E6B87A"
          style={{ originX: '136px', originY: '96px' }}
          animate={animate && !sleepy ? { rotate: excited ? [-28, 22, -28] : [-8, 8, -8] } : undefined}
          transition={{ duration: excited ? 0.25 : 2.0, repeat: Infinity }}
        />
        {/* Neck & head */}
        <circle cx="158" cy="64" r="20" fill="#FBF7EC" stroke="#E5DEC9" strokeWidth="1.5" />
        {/* Red comb */}
        <path d="M144 46 C144 34 156 34 156 44 C158 32 170 32 168 46 Z" fill="#DC2626" />
        {/* Beak */}
        <polygon points="176,62 194,68 176,74" fill="#F59E0B" />
        <circle cx="176" cy="79" r="5" fill="#DC2626" />
        {sleepy ? (
          <path d="M158 62 Q163 66 168 62" stroke="#1F2937" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        ) : (
          <circle cx="163" cy="62" r="3.4" fill="#111827" />
        )}
      </motion.g>
      {sleepy && animate && <SleepyZzz x={182} y={40} color="#B84232" />}
    </svg>
  );
}

/** 15. VANGUARD — Original crimson-and-cyan kinetic shield guardian */
export function VanguardHeroCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_18px_28px_rgba(56,189,248,0.34)]">
      {/* Spinning kinetic aura rings */}
      <motion.g
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        animate={animate ? { rotate: 360 } : undefined}
        transition={{ duration: excited ? 3.2 : 12, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="132" cy="82" r="58" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeDasharray="16 12" opacity="0.6" />
        <circle cx="132" cy="82" r="46" fill="none" stroke="#F2555A" strokeWidth="2" strokeDasharray="8 14" opacity="0.65" />
      </motion.g>
      <motion.g
        style={{ originX: '132px', originY: '84px' }}
        animate={animate ? (excited ? { y: [0, -14, 0], scale: [1, 1.08, 1] } : { y: [0, -5, 0] }) : undefined}
        transition={{ duration: excited ? 0.6 : 2.8, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Original geometric hex-shield crest */}
        <polygon points="132,34 172,56 164,106 132,128 100,106 92,56" fill="#0F172A" stroke="#F2555A" strokeWidth="4" />
        <polygon points="132,48 158,63 152,98 132,114 112,98 106,63" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.5" />
        {/* Inner glowing kinetic core */}
        <motion.polygon
          points="132,64 148,82 132,100 116,82"
          fill="#38BDF8"
          animate={animate && !sleepy ? { opacity: excited ? [0.7, 1, 0.7] : [0.55, 0.9, 0.55], scale: excited ? [1, 1.18, 1] : [1, 1.04, 1] } : undefined}
          transition={{ duration: excited ? 0.3 : 1.8, repeat: Infinity }}
          style={{ originX: '132px', originY: '82px' }}
        />
        <circle cx="132" cy="82" r="5" fill="#FFFFFF" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={166} y={40} color="#38BDF8" />}
    </svg>
  );
}

/** 16. NOCTURNE — Original obsidian-and-gold rooftop sentinel silhouette */
export function NocturneSentinelCharacter({ animate, mood, sleepy }: AnimatedCharacterProps) {
  const excited = mood === 'tap' || mood === 'celebrate';
  return (
    <svg viewBox="0 0 260 165" className="w-full h-full overflow-visible drop-shadow-[0_18px_32px_rgba(245,197,24,0.3)]">
      <defs>
        <radialGradient id="nc-char-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5C518" stopOpacity={sleepy ? '0.1' : '0.32'} />
          <stop offset="65%" stopColor="#F5C518" stopOpacity={sleepy ? '0.02' : '0.08'} />
          <stop offset="100%" stopColor="#F5C518" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nc-cape" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B2230" />
          <stop offset="100%" stopColor="#0C1018" />
        </linearGradient>
      </defs>
      {/* Soft radial lunar/beacon halo */}
      <motion.circle
        cx="132"
        cy="78"
        r="70"
        fill="url(#nc-char-halo)"
        animate={animate && !sleepy ? { scale: excited ? [1, 1.18, 1] : [0.96, 1.05, 0.96] } : undefined}
        transition={{ duration: excited ? 0.5 : 3.4, repeat: Infinity }}
        style={{ originX: '132px', originY: '78px' }}
      />
      <motion.g
        style={{ originX: '132px', originY: '104px' }}
        animate={animate ? (excited ? { y: [0, -14, 0] } : { y: [0, -3, 0] }) : undefined}
        transition={{ duration: excited ? 0.65 : 3.8, repeat: excited ? 1 : Infinity, ease: 'easeInOut' }}
      >
        {/* Sculpted sweeping scalloped cape */}
        <path
          d="M132 54 C96 58, 66 76, 48 106 C68 100, 82 112, 86 130 C100 116, 114 116, 122 132 C127 124, 137 124, 142 132 C150 116, 164 116, 178 130 C182 112, 196 100, 216 106 C198 76, 168 58, 132 54 Z"
          fill="url(#nc-cape)"
          stroke="#F5C518"
          strokeOpacity="0.48"
          strokeWidth="1.6"
        />
        {/* Armored torso & shoulder mantle */}
        <path d="M108 62 L132 54 L156 62 L150 108 L132 118 L114 108 Z" fill="#18202E" stroke="#F5C518" strokeOpacity="0.22" strokeWidth="1" />
        {/* Cowl silhouette */}
        <path d="M114 48 L119 20 L127 40 H137 L145 20 L150 48 C150 60, 142 66, 132 66 C122 66, 114 60, 114 48 Z" fill="#20293A" stroke="#F5C518" strokeOpacity="0.32" strokeWidth="1" />
        {/* Glowing amber visor slits */}
        {sleepy ? (
          <g stroke="#F5C518" strokeWidth="2.2" strokeLinecap="round" opacity="0.45">
            <line x1="120" y1="51" x2="128" y2="51" />
            <line x1="136" y1="51" x2="144" y2="51" />
          </g>
        ) : (
          <g fill="#F5C518">
            <polygon points="118,47 129,51.5 119,53.5" />
            <polygon points="146,47 135,51.5 145,53.5" />
          </g>
        )}
        {/* Chamfered gold crest emblem */}
        <polygon points="132,76 146,85 132,98 118,85" fill="#F5C518" />
        <polygon points="132,80 140,85 132,93 124,85" fill="#18202E" opacity="0.3" />
      </motion.g>
      {sleepy && animate && <SleepyZzz x={168} y={40} color="#F5C518" />}
    </svg>
  );
}
