import { motion } from 'framer-motion';
import { THEMES, resolveThemeWorld, type ThemeWorld } from '@/features/themes';
import { cn } from '@/lib/utils';

interface ThemeCharacterProps {
  world: ThemeWorld;
  size?: number;
  className?: string;
  /** Disable idle animation when rendered inside dense preview grids */
  staticMode?: boolean;
}

/**
 * Single cohesive illustration system across all 19 MyDync themes:
 * Minimalist duotone geometric emblems framed in a uniform 120×120 grid,
 * using consistent stroke weights (2.5–3.5), balanced negative space, and
 * original symbols derived from each theme's shared color tokens.
 */
export function ThemeCharacter({
  world,
  size = 128,
  className,
  staticMode = false,
}: ThemeCharacterProps) {
  const key = resolveThemeWorld(world) ?? 'observatory';
  const t = THEMES[key].tokens;
  const isLight = THEMES[key].mode === 'light';
  const frameBg = isLight ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.06)';
  const frameStroke = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)';

  const renderMark = () => {
    switch (key) {
      case 'sanctuary':
        // Botanical leaf crest
        return (
          <g>
            <path d="M60 92 C34 80 30 48 60 26 C90 48 86 80 60 92 Z" fill={t.primary} opacity="0.22" />
            <path d="M60 92 C34 80 30 48 60 26 C90 48 86 80 60 92 Z" fill="none" stroke={t.primary} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M60 92 V38" stroke={t.primary} strokeWidth="3" strokeLinecap="round" />
            <path d="M60 56 L45 46 M60 68 L75 58" stroke={t.accentFinance} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );

      case 'solstice':
        // Sun & twin horizon wave
        return (
          <g>
            <circle cx="60" cy="48" r="18" fill={t.accentFinance} opacity="0.24" />
            <circle cx="60" cy="48" r="12" fill="none" stroke={t.accentFinance} strokeWidth="3.2" />
            <path d="M26 70 Q43 58 60 70 T94 70" fill="none" stroke={t.primary} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M32 82 Q46 73 60 82 T88 82" fill="none" stroke={t.accentWellness} strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          </g>
        );

      case 'nordic':
        // Twin alpine peaks
        return (
          <g>
            <path d="M24 84 L48 40 L72 84 Z" fill={t.primary} opacity="0.22" stroke={t.primary} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M52 84 L74 48 L96 84 Z" fill={t.accentFinance} opacity="0.18" stroke={t.accentWellness} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="80" cy="34" r="6" fill={t.accentFinance} />
          </g>
        );

      case 'observatory':
        // Orbital telemetry rings
        return (
          <g>
            <ellipse cx="60" cy="60" rx="34" ry="14" transform="rotate(-24 60 60)" fill="none" stroke={t.primary} strokeWidth="3" />
            <ellipse cx="60" cy="60" rx="34" ry="14" transform="rotate(24 60 60)" fill="none" stroke={t.primaryEnd} strokeWidth="2.4" opacity="0.7" />
            <circle cx="60" cy="60" r="12" fill={t.primary} opacity="0.24" stroke={t.primary} strokeWidth="3" />
            <circle cx="86" cy="42" r="4.5" fill={t.primaryEnd} />
          </g>
        );

      case 'atelier':
        // Architectural drafting compass diamond
        return (
          <g>
            <rect x="34" y="34" width="52" height="52" rx="8" fill={t.primary} opacity="0.14" stroke={t.primary} strokeWidth="2.8" />
            <path d="M60 24 L80 60 L60 96 L40 60 Z" fill="none" stroke={t.primaryEnd} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="60" cy="60" r="6" fill={t.primary} />
          </g>
        );

      case 'sakura':
        // Minimal five-petal geometric rosette
        return (
          <g>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="60"
                cy="39"
                rx="10"
                ry="15"
                fill={t.primary}
                opacity="0.24"
                stroke={t.primary}
                strokeWidth="2.4"
                transform={`rotate(${deg} 60 60)`}
              />
            ))}
            <circle cx="60" cy="60" r="7" fill={t.primaryEnd} />
          </g>
        );

      case 'f1':
        // Twin apex speed chevrons
        return (
          <g>
            <path d="M28 80 L54 34 H72 L46 80 Z" fill={t.primary} opacity="0.88" />
            <path d="M58 80 L84 34 H96 L70 80 Z" fill={t.accentHabits} opacity="0.85" />
            <rect x="26" y="88" width="68" height="4" rx="2" fill={t.textMuted} opacity="0.45" />
          </g>
        );

      case 'cars':
        // Streamlined coupe silhouette arc
        return (
          <g>
            <path d="M24 72 C34 50 54 40 78 44 L96 66" fill="none" stroke={t.primary} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M28 78 H92" stroke={t.primaryEnd} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
            <circle cx="40" cy="76" r="8" fill={t.bg} stroke={t.primary} strokeWidth="3.2" />
            <circle cx="82" cy="76" r="8" fill={t.bg} stroke={t.accentWellness} strokeWidth="3.2" />
          </g>
        );

      case 'bikes':
        // Twin gyro wheel vectors
        return (
          <g>
            <circle cx="38" cy="72" r="15" fill={t.primary} opacity="0.16" stroke={t.primary} strokeWidth="3.2" />
            <circle cx="82" cy="72" r="15" fill={t.accentTasks} opacity="0.16" stroke={t.accentTasks} strokeWidth="3.2" />
            <path d="M38 72 L58 46 H74 L82 72 M58 46 L50 72" fill="none" stroke={t.primaryEnd} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      case 'flowers':
        // Layered geometric tulip bloom
        return (
          <g>
            <path d="M60 90 V58" stroke={t.accentHabits} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M60 76 C44 74 38 64 46 58" fill="none" stroke={t.accentHabits} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M42 46 C42 62 50 66 60 66 C70 66 78 62 78 46 L68 52 L60 36 L52 52 Z" fill={t.primary} opacity="0.24" stroke={t.primary} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="60" cy="30" r="3.5" fill={t.primaryEnd} />
          </g>
        );

      case 'garden':
        // Geometric greenhouse arch & sprout
        return (
          <g>
            <path d="M30 86 V58 A30 30 0 0 1 90 58 V86 Z" fill={t.primary} opacity="0.16" stroke={t.primary} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M60 84 V50 M60 66 L47 56 M60 62 L73 52" stroke={t.primaryEnd} strokeWidth="3" strokeLinecap="round" />
            <circle cx="60" cy="44" r="5" fill={t.accentFinance} />
          </g>
        );

      case 'panda':
        // Minimal zen bamboo nodes & ring
        return (
          <g>
            <circle cx="60" cy="60" r="32" fill="none" stroke={t.primary} strokeWidth="3" opacity="0.82" />
            <path d="M52 34 V86" stroke={t.accentHabits} strokeWidth="4" strokeLinecap="round" />
            <path d="M68 42 V86" stroke={t.accentHabits} strokeWidth="3.2" strokeLinecap="round" opacity="0.65" />
            <ellipse cx="44" cy="48" rx="8" ry="3.8" transform="rotate(-24 44 48)" fill={t.accentHabits} />
            <ellipse cx="76" cy="56" rx="8" ry="3.8" transform="rotate(24 76 56)" fill={t.accentHabits} />
          </g>
        );

      case 'dogs':
        // Minimal geometric paw mark (4 pads + arch)
        return (
          <g>
            <circle cx="40" cy="48" r="7" fill={t.primary} opacity="0.26" stroke={t.primary} strokeWidth="2.8" />
            <circle cx="54" cy="36" r="7" fill={t.primary} opacity="0.26" stroke={t.primary} strokeWidth="2.8" />
            <circle cx="68" cy="36" r="7" fill={t.primary} opacity="0.26" stroke={t.primary} strokeWidth="2.8" />
            <circle cx="82" cy="48" r="7" fill={t.primary} opacity="0.26" stroke={t.primary} strokeWidth="2.8" />
            <path d="M40 74 C40 58 80 58 80 74 C80 86 68 88 60 83 C52 88 40 86 40 74 Z" fill={t.accentHabits} opacity="0.25" stroke={t.primary} strokeWidth="3" strokeLinejoin="round" />
          </g>
        );

      case 'cats':
        // Minimal geometric crescent & feline silhouette arc
        return (
          <g>
            <path d="M36 82 V48 L50 58 L60 44 L70 58 L84 48 V82 A24 24 0 0 1 36 82 Z" fill={t.primary} opacity="0.2" stroke={t.primary} strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="50" cy="68" r="3" fill={t.accentHabits} />
            <circle cx="70" cy="68" r="3" fill={t.accentHabits} />
          </g>
        );

      case 'animals':
        // Minimal savanna sun & acacia canopy
        return (
          <g>
            <circle cx="60" cy="52" r="24" fill={t.primary} opacity="0.2" stroke={t.primary} strokeWidth="3" />
            <path d="M28 76 H92" stroke={t.accentHabits} strokeWidth="3" strokeLinecap="round" />
            <path d="M60 76 V56 M42 56 H78" stroke={t.primary} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M38 56 Q60 42 82 56" fill={t.accentHabits} opacity="0.32" stroke={t.accentHabits} strokeWidth="2.8" strokeLinejoin="round" />
          </g>
        );

      case 'farm':
        // Minimal geometric windmill blades
        return (
          <g>
            <circle cx="60" cy="54" r="26" fill={t.accentFinance} opacity="0.14" />
            <path d="M60 54 L60 28 M60 54 L84 54 M60 54 L60 80 M60 54 L36 54" stroke={t.primary} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M52 92 L60 58 L68 92" fill="none" stroke={t.accentHabits} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="60" cy="54" r="5" fill={t.accentFinance} stroke={t.primary} strokeWidth="2.5" />
          </g>
        );

      case 'space':
        // Ringed planet geometric mark
        return (
          <g>
            <circle cx="60" cy="60" r="20" fill={t.primary} opacity="0.22" stroke={t.primary} strokeWidth="3" />
            <ellipse cx="60" cy="60" rx="38" ry="12" transform="rotate(-18 60 60)" fill="none" stroke={t.primaryEnd} strokeWidth="3" />
            <circle cx="88" cy="34" r="4" fill={t.accentFinance} />
            <circle cx="32" cy="84" r="2.5" fill={t.primary} />
          </g>
        );

      case 'vanguard':
        // Original kinetic twin-chevron crest emblem
        return (
          <g>
            <polygon points="60,24 90,42 84,82 60,96 36,82 30,42" fill={t.primary} opacity="0.18" stroke={t.primary} strokeWidth="3" strokeLinejoin="round" />
            <path d="M44 50 L60 68 L76 50" fill="none" stroke={t.primaryEnd} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M48 64 L60 78 L72 64" fill="none" stroke={t.accentFinance} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      case 'nocturne':
      default:
        // Original midnight beacon & geometric skyline prism
        return (
          <g>
            <circle cx="60" cy="52" r="28" fill={t.primary} opacity="0.15" stroke={t.primary} strokeWidth="2.8" />
            <path d="M36 86 V62 H48 V52 H60 V42 H72 V58 H84 V86 Z" fill={t.accentHabits} opacity="0.26" stroke={t.accentHabits} strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M60 28 V40 M50 32 L54 38 M70 32 L66 38" stroke={t.primary} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        'relative inline-flex items-center justify-center shrink-0 select-none pointer-events-none',
        className,
      )}
      style={{ width: size, height: size }}
      animate={staticMode ? undefined : { y: [0, -3, 0] }}
      transition={staticMode ? undefined : { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <rect
          x="6"
          y="6"
          width="108"
          height="108"
          rx="32"
          fill={frameBg}
          stroke={frameStroke}
          strokeWidth="2"
        />
        {renderMark()}
      </svg>
    </motion.div>
  );
}
