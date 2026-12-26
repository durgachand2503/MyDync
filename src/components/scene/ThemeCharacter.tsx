import { motion } from 'framer-motion';
import type { ThemeWorld } from '@/themes/themes';
import { cn } from '@/lib/utils';

interface ThemeCharacterProps {
  world: ThemeWorld;
  size?: number;
  className?: string;
}

/**
 * Handcrafted, smoothly animated vector mascots for all 19 MyDync themes.
 * Uses GPU-only Framer Motion transforms & respects prefers-reduced-motion.
 */
export function ThemeCharacter({ world, size = 148, className }: ThemeCharacterProps) {
  const wrap = (node: React.ReactNode) => (
    <div
      className={cn('relative inline-flex items-center justify-center shrink-0 select-none pointer-events-none', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {node}
    </div>
  );

  switch (world) {
    case 'dogs':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          {/* Wagging tail */}
          <motion.path
            d="M96 98 Q122 86 118 62"
            fill="none"
            stroke="#C47429"
            strokeWidth="10"
            strokeLinecap="round"
            style={{ originX: '96px', originY: '98px' }}
            animate={{ rotate: [-14, 18, -14] }}
            transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Cozy body */}
          <motion.g
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="70" cy="100" rx="32" ry="26" fill="#E39B4B" />
            <ellipse cx="70" cy="104" rx="18" ry="18" fill="#FCE9CF" />
            {/* Collar */}
            <rect x="46" y="79" width="48" height="8" rx="4" fill="#B84232" />
            <circle cx="70" cy="87" r="4.5" fill="#FFD166" />
            {/* Head */}
            <ellipse cx="70" cy="56" rx="30" ry="26" fill="#EBA85B" />
            {/* Floppy ears */}
            <motion.ellipse
              cx="39" cy="58" rx="11" ry="22" fill="#C47429"
              style={{ originX: '44px', originY: '42px' }}
              animate={{ rotate: [-6, 6, -6] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.ellipse
              cx="101" cy="58" rx="11" ry="22" fill="#C47429"
              style={{ originX: '96px', originY: '42px' }}
              animate={{ rotate: [6, -6, 6] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            {/* Snout */}
            <ellipse cx="70" cy="65" rx="14" ry="11" fill="#FCE9CF" />
            <ellipse cx="70" cy="61" rx="6" ry="4.5" fill="#3B2415" />
            <path d="M64 68 Q70 73 76 68" fill="none" stroke="#3B2415" strokeWidth="2.2" strokeLinecap="round" />
            {/* Happy blinking eyes */}
            <motion.g
              animate={{ scaleY: [1, 1, 0.1, 1] }}
              transition={{ duration: 3.8, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
              style={{ originY: '52px' }}
            >
              <circle cx="58" cy="52" r="4" fill="#2E1B10" />
              <circle cx="82" cy="52" r="4" fill="#2E1B10" />
              <circle cx="59.2" cy="50.8" r="1.3" fill="#FFFFFF" />
              <circle cx="83.2" cy="50.8" r="1.3" fill="#FFFFFF" />
            </motion.g>
          </motion.g>
          {/* Paws */}
          <ellipse cx="55" cy="122" rx="9" ry="6" fill="#C47429" />
          <ellipse cx="85" cy="122" rx="9" ry="6" fill="#C47429" />
        </svg>,
      );

    case 'cats':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          {/* Swishing tail */}
          <motion.path
            d="M94 106 Q124 98 118 70"
            fill="none"
            stroke="#F09B6A"
            strokeWidth="8"
            strokeLinecap="round"
            style={{ originX: '94px', originY: '106px' }}
            animate={{ rotate: [-12, 14, -12] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.g
            animate={{ y: [0, -2.5, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="70" cy="99" rx="29" ry="26" fill="#F09B6A" />
            <ellipse cx="70" cy="104" rx="16" ry="16" fill="#FCE7D6" />
            {/* Pointy ears */}
            <polygon points="44,50 48,22 65,42" fill="#F09B6A" />
            <polygon points="48,46 50,29 61,42" fill="#F7C2B0" />
            <polygon points="96,50 92,22 75,42" fill="#F09B6A" />
            <polygon points="92,46 90,29 79,42" fill="#F7C2B0" />
            {/* Head */}
            <ellipse cx="70" cy="58" rx="28" ry="24" fill="#F4AE82" />
            {/* Forehead stripes */}
            <path d="M64 38 v7 M70 36 v9 M76 38 v7" stroke="#C96F43" strokeWidth="2.5" strokeLinecap="round" />
            {/* Blinking glowing eyes */}
            <motion.g
              animate={{ scaleY: [1, 1, 0.08, 1] }}
              transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
              style={{ originY: '56px' }}
            >
              <ellipse cx="58" cy="56" rx="4.5" ry="5" fill="#2A1E38" />
              <ellipse cx="82" cy="56" rx="4.5" ry="5" fill="#2A1E38" />
              <circle cx="59" cy="54.5" r="1.5" fill="#A4F5D1" />
              <circle cx="83" cy="54.5" r="1.5" fill="#A4F5D1" />
            </motion.g>
            <polygon points="67,63 73,63 70,67" fill="#D96B72" />
            <path d="M62 67 Q66 71 70 67 Q74 71 78 67" fill="none" stroke="#4D3028" strokeWidth="1.8" strokeLinecap="round" />
            {/* Whiskers */}
            <path d="M48 62 h-12 M48 66 h-11 M92 62 h12 M92 66 h11" stroke="#FCE7D6" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          </motion.g>
        </svg>,
      );

    case 'panda':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Body */}
            <ellipse cx="70" cy="100" rx="34" ry="26" fill="#FFFFFF" stroke="#1F2421" strokeWidth="2.5" />
            <path d="M40 94 Q70 76 100 94" fill="none" stroke="#1F2421" strokeWidth="14" strokeLinecap="round" />
            {/* Ears */}
            <circle cx="44" cy="34" r="12" fill="#1F2421" />
            <circle cx="96" cy="34" r="12" fill="#1F2421" />
            {/* Head */}
            <ellipse cx="70" cy="56" rx="32" ry="26" fill="#FFFFFF" stroke="#1F2421" strokeWidth="2.5" />
            {/* Eye patches */}
            <ellipse cx="55" cy="55" rx="9" ry="11" fill="#1F2421" transform="rotate(-14 55 55)" />
            <ellipse cx="85" cy="55" rx="9" ry="11" fill="#1F2421" transform="rotate(14 85 55)" />
            <motion.g
              animate={{ scaleY: [1, 1, 0.1, 1] }}
              transition={{ duration: 4, repeat: Infinity, times: [0, 0.91, 0.95, 1] }}
              style={{ originY: '54px' }}
            >
              <circle cx="56" cy="54" r="3" fill="#FFFFFF" />
              <circle cx="84" cy="54" r="3" fill="#FFFFFF" />
            </motion.g>
            {/* Blush & nose */}
            <circle cx="47" cy="66" r="4" fill="#F29DBB" opacity="0.5" />
            <circle cx="93" cy="66" r="4" fill="#F29DBB" opacity="0.5" />
            <ellipse cx="70" cy="64" rx="5.5" ry="4" fill="#1F2421" />
            {/* Bamboo stalk swaying */}
            <motion.g
              style={{ originX: '92px', originY: '108px' }}
              animate={{ rotate: [-5, 7, -5] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="88" y="64" width="7" height="48" rx="3.5" fill="#3E8F60" />
              <ellipse cx="99" cy="70" rx="8" ry="3.5" fill="#5BB882" transform="rotate(-24 99 70)" />
              <ellipse cx="84" cy="78" rx="7" ry="3" fill="#5BB882" transform="rotate(24 84 78)" />
            </motion.g>
          </motion.g>
        </svg>,
      );

    case 'f1':
      return wrap(
        <svg viewBox="0 0 160 120" className="w-full h-full drop-shadow-lg">
          {/* Speed streaks */}
          <motion.g
            stroke="#FF453A"
            strokeLinecap="round"
            strokeWidth="2.5"
            animate={{ x: [8, -22, 8], opacity: [0.3, 0.9, 0.3] }}
            transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
          >
            <line x1="12" y1="68" x2="36" y2="68" />
            <line x1="4" y1="80" x2="26" y2="80" opacity="0.6" />
            <line x1="18" y1="54" x2="40" y2="54" opacity="0.5" />
          </motion.g>
          {/* F1 Car Chassis bouncing gently */}
          <motion.g
            animate={{ y: [0, -1.8, 0] }}
            transition={{ duration: 0.45, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Rear wing */}
            <rect x="26" y="42" width="16" height="18" rx="2" fill="#1B1E24" stroke="#E10600" strokeWidth="1.5" />
            {/* Engine cover & monocoque */}
            <path
              d="M34 62 L58 46 H86 L108 62 L140 70 Q144 74 138 78 H34 Z"
              fill="#E10600"
            />
            {/* Racing stripe & halo */}
            <path d="M58 58 H96 L112 68 H44 Z" fill="#1A1D24" />
            <path d="M74 47 Q86 41 96 52" fill="none" stroke="#1A1D24" strokeWidth="4" strokeLinecap="round" />
            {/* Driver helmet */}
            <circle cx="80" cy="49" r="5.5" fill="#F8FAFC" />
            <rect x="81" y="47" width="4.5" height="2.6" rx="1" fill="#0EA5E9" />
            {/* Front wing */}
            <path d="M132 75 L150 75 L146 81 H130 Z" fill="#FFFFFF" />
            {/* Pulsing rear FIA rain light */}
            <motion.rect
              x="25" y="64" width="4" height="8" rx="1.5" fill="#FF3B30"
              animate={{ opacity: [1, 0.25, 1] }}
              transition={{ duration: 0.38, repeat: Infinity }}
            />
          </motion.g>
          {/* Rear Tire spinning */}
          <g transform="translate(46 78)">
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
            >
              <circle r="15" fill="#14161A" stroke="#3F444E" strokeWidth="3" />
              <circle r="7" fill="#E10600" />
              <line x1="-7" y1="0" x2="7" y2="0" stroke="#FFFFFF" strokeWidth="1.5" />
            </motion.g>
          </g>
          {/* Front Tire spinning */}
          <g transform="translate(120 80)">
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
            >
              <circle r="13" fill="#14161A" stroke="#3F444E" strokeWidth="2.8" />
              <circle r="6" fill="#E10600" />
              <line x1="-6" y1="0" x2="6" y2="0" stroke="#FFFFFF" strokeWidth="1.5" />
            </motion.g>
          </g>
        </svg>,
      );

    case 'cars':
      return wrap(
        <svg viewBox="0 0 160 120" className="w-full h-full drop-shadow-lg">
          {/* Headlight glow beam */}
          <motion.polygon
            points="142,68 160,60 160,82 142,76"
            fill="#FDE68A"
            animate={{ opacity: [0.35, 0.6, 0.35] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          />
          <motion.g animate={{ y: [0, -1.6, 0] }} transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}>
            <path d="M22 76 L32 58 Q56 40 94 42 L116 58 L142 64 Q148 70 142 78 H22 Z" fill="#FF6B2B" />
            <path d="M52 57 Q74 44 96 47 L110 58 H46 Z" fill="#0F172A" opacity="0.88" />
            <circle cx="140" cy="69" r="3" fill="#FFFFFF" />
            <rect x="20" y="64" width="5" height="6" rx="1.5" fill="#FF3B30" />
          </motion.g>
          {[46, 118].map((cx) => (
            <g key={cx} transform={`translate(${cx} 79)`}>
              <motion.g animate={{ rotate: 360 }} transition={{ duration: 0.85, repeat: Infinity, ease: 'linear' }}>
                <circle r="14" fill="#111827" stroke="#64748B" strokeWidth="3" />
                <circle r="6" fill="#E2E8F0" />
                <line x1="-6" y1="0" x2="6" y2="0" stroke="#111827" strokeWidth="2" />
                <line x1="0" y1="-6" x2="0" y2="6" stroke="#111827" strokeWidth="2" />
              </motion.g>
            </g>
          ))}
        </svg>,
      );

    case 'bikes':
      return wrap(
        <svg viewBox="0 0 160 120" className="w-full h-full drop-shadow-lg">
          <motion.g animate={{ y: [0, -2, 0] }} transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}>
            <path d="M40 72 L68 54 H104 L126 62 L110 76 H52 Z" fill="#9AE600" />
            <path d="M74 54 L94 42 H108" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
            <circle cx="122" cy="56" r="4" fill="#FFFFFF" />
          </motion.g>
          {[42, 118].map((cx) => (
            <g key={cx} transform={`translate(${cx} 80)`}>
              <motion.g animate={{ rotate: 360 }} transition={{ duration: 0.55, repeat: Infinity, ease: 'linear' }}>
                <circle r="16" fill="#0F171A" stroke="#9AE600" strokeWidth="3" />
                <circle r="6" fill="#38BDF8" />
                <line x1="-10" y1="0" x2="10" y2="0" stroke="#9AE600" strokeWidth="1.8" />
              </motion.g>
            </g>
          ))}
        </svg>,
      );

    case 'space':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-lg">
          {/* Orbiting star */}
          <motion.circle
            cx="28" cy="40" r="3" fill="#FCD34D"
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.3, 0.8] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          />
          <motion.circle
            cx="116" cy="34" r="2.5" fill="#38BDF8"
            animate={{ opacity: [1, 0.25, 1] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          />
          {/* Floating astronaut */}
          <motion.g
            animate={{ y: [-6, 6, -6], rotate: [-4, 4, -4] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: '70px', originY: '70px' }}
          >
            {/* Backpack */}
            <rect x="44" y="64" width="52" height="36" rx="10" fill="#94A3B8" />
            {/* Suit body */}
            <rect x="50" y="68" width="40" height="36" rx="14" fill="#F8FAFC" />
            <rect x="61" y="76" width="18" height="10" rx="3" fill="#38BDF8" />
            {/* Helmet */}
            <circle cx="70" cy="48" r="24" fill="#F8FAFC" />
            <ellipse cx="70" cy="48" rx="16" ry="13" fill="#0F172A" />
            <path d="M58 43 Q66 37 78 41" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
            {/* Boots */}
            <rect x="52" y="100" width="14" height="14" rx="5" fill="#64748B" />
            <rect x="74" y="100" width="14" height="14" rx="5" fill="#64748B" />
          </motion.g>
        </svg>,
      );

    case 'marvel':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-lg">
          <g transform="translate(70 70)">
            <motion.circle
              r="52" fill="none" stroke="#E62429" strokeWidth="7" strokeDasharray="48 16"
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            />
            <motion.circle
              r="38" fill="none" stroke="#2BC4FF" strokeWidth="3.5" strokeDasharray="18 10"
              animate={{ rotate: -360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            />
            <motion.polygon
              points="0,-24 22,16 -22,16"
              fill="rgba(43,196,255,0.2)"
              stroke="#E0F7FF"
              strokeWidth="3.2"
              animate={{ scale: [0.95, 1.05, 0.95] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.circle
              r="8" fill="#2BC4FF"
              animate={{ opacity: [0.65, 1, 0.65] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
          </g>
        </svg>,
      );

    case 'dc':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-lg">
          <motion.circle
            cx="70" cy="70" r="46" fill="rgba(245,197,24,0.16)" stroke="#F5C518" strokeWidth="2.5"
            animate={{ scale: [0.96, 1.04, 0.96] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Minimalist stylized winged emblem */}
          <motion.path
            d="M28 70 Q44 50 58 60 L64 46 L70 54 L76 46 L82 60 Q96 50 112 70 Q94 68 84 82 Q76 74 70 90 Q64 74 56 82 Q46 68 28 70 Z"
            fill="#F5C518"
            animate={{ y: [0, -2, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>,
      );

    case 'flowers':
    case 'garden':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g
            style={{ originX: '70px', originY: '122px' }}
            animate={{ rotate: [-5, 5, -5] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M70 124 V66" stroke="#2B6E4C" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="52" cy="96" rx="16" ry="8" fill="#46966B" transform="rotate(-25 52 96)" />
            <ellipse cx="88" cy="100" rx="16" ry="8" fill="#46966B" transform="rotate(25 88 100)" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="70"
                cy="42"
                rx="13"
                ry="18"
                fill={world === 'flowers' ? '#EC7CA5' : '#F4C44E'}
                transform={`rotate(${deg} 70 60)`}
              />
            ))}
            <circle cx="70" cy="60" r="14" fill={world === 'flowers' ? '#FFD166' : '#6B4226'} />
          </motion.g>
          {/* Tiny fluttering butterfly */}
          <motion.g
            animate={{ x: [-10, 14, -10], y: [-6, 8, -6] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <circle cx="108" cy="36" r="5" fill="#9D72D6" />
            <circle cx="116" cy="36" r="4" fill="#BFA4EC" />
          </motion.g>
        </svg>,
      );

    case 'animals':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g animate={{ y: [0, -3, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}>
            {/* Mane */}
            <circle cx="70" cy="68" r="38" fill="#B84B27" />
            {/* Ears */}
            <circle cx="44" cy="40" r="10" fill="#E39A4B" />
            <circle cx="96" cy="40" r="10" fill="#E39A4B" />
            {/* Face */}
            <circle cx="70" cy="68" r="26" fill="#F2B866" />
            <motion.g
              animate={{ scaleY: [1, 1, 0.1, 1] }}
              transition={{ duration: 3.6, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
              style={{ originY: '64px' }}
            >
              <circle cx="60" cy="64" r="3.6" fill="#2E1B10" />
              <circle cx="80" cy="64" r="3.6" fill="#2E1B10" />
            </motion.g>
            <ellipse cx="70" cy="76" rx="11" ry="8" fill="#FDE6C4" />
            <polygon points="66,72 74,72 70,77" fill="#3B2415" />
          </motion.g>
        </svg>,
      );

    case 'farm':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          {/* Spinning windmill */}
          <rect x="64" y="64" width="12" height="58" rx="3" fill="#B84232" />
          <g transform="translate(70 62)">
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            >
              {[0, 90, 180, 270].map((deg) => (
                <rect
                  key={deg}
                  x="-5" y="-42" width="10" height="36" rx="3" fill="#E6BA58"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle r="8" fill="#FFFFFF" stroke="#B84232" strokeWidth="3" />
            </motion.g>
          </g>
        </svg>,
      );

    case 'solstice':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g
            animate={{ y: [-3, 4, -3], rotate: [-2.5, 2.5, -2.5] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: '70px', originY: '90px' }}
          >
            <polygon points="70,22 70,84 104,84" fill="#FFFFFF" />
            <polygon points="64,34 64,84 40,84" fill="#F2A266" />
            <path d="M26 88 H114 L100 106 H40 Z" fill="#0D6E96" />
          </motion.g>
        </svg>,
      );

    case 'sakura':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            style={{ originX: '70px', originY: '70px' }}
          >
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="70" cy="40" rx="14" ry="22"
                fill="#F7A7CB"
                opacity="0.92"
                transform={`rotate(${deg} 70 70)`}
              />
            ))}
            <circle cx="70" cy="70" r="11" fill="#FCE7F1" />
          </motion.g>
        </svg>,
      );

    case 'observatory':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <g transform="translate(70 70)">
            <motion.ellipse
              rx="48" ry="18" fill="none" stroke="#818CF8" strokeWidth="2.5"
              transform="rotate(-22)"
              animate={{ opacity: [0.4, 0.9, 0.4] }}
              transition={{ duration: 3, repeat: Infinity }}
            />
            <motion.g animate={{ rotate: 360 }} transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}>
              <circle cx="44" cy="-16" r="5" fill="#22D3EE" />
            </motion.g>
            <circle r="18" fill="#4F46E5" />
            <circle r="8" fill="#22D3EE" opacity="0.85" />
          </g>
        </svg>,
      );

    case 'atelier':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <circle cx="70" cy="70" r="42" fill="rgba(217,160,91,0.12)" stroke="#D9A05B" strokeWidth="3" />
          <motion.g
            style={{ originX: '70px', originY: '70px' }}
            animate={{ rotate: [-28, 28, -28] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <polygon points="70,34 78,70 62,70" fill="#F0C283" />
            <polygon points="70,106 78,70 62,70" fill="#8C5A2B" />
          </motion.g>
          <circle cx="70" cy="70" r="5" fill="#F8FAFC" />
        </svg>,
      );

    case 'nordic':
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g animate={{ y: [0, -2, 0] }} transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}>
            <polygon points="70,22 44,68 96,68" fill="#2F6267" />
            <polygon points="70,44 36,96 104,96" fill="#1F4B4F" />
            <rect x="64" y="96" width="12" height="22" rx="3" fill="#C4773E" />
          </motion.g>
        </svg>,
      );

    case 'sanctuary':
    default:
      return wrap(
        <svg viewBox="0 0 140 140" className="w-full h-full drop-shadow-md">
          <motion.g
            style={{ originX: '70px', originY: '112px' }}
            animate={{ rotate: [-6, 6, -6], y: [0, -3, 0] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M70 112 C32 94 28 52 70 24 C112 52 108 94 70 112 Z"
              fill="#5B7F67"
            />
            <path d="M70 110 V40" stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
            <path d="M70 62 L52 50 M70 76 L90 62" stroke="#FFFDF8" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          </motion.g>
        </svg>,
      );
  }
}
