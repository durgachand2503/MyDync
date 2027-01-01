import type { ThemeWorld } from '@/features/themes';

/**
 * Custom original geometric SVG parallax backgrounds for the 12 lifestyle & fandom themes.
 * IMPORTANT: Never put CSS `style={{ transform }}` on the same `<g>` that has an SVG
 * `transform="translate(...)"` attribute — CSS overrides the SVG transform and moves it to (0,0)!
 * Every positioned layer uses an outer `<g style={shift(...)}>` wrapping an inner `<g transform="...">`.
 */
export function renderExtraWorldScene(world: ThemeWorld, tx: number, ty: number) {
  const shift = (x: number, y: number) => ({
    transform: `translate3d(${tx * x}px, ${ty * y}px, 0)`,
    transition: 'transform 280ms ease-out',
  });

  switch (world) {
    case 'f1':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="f1-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#121418" />
              <stop offset="55%" stopColor="#0A0B0D" />
              <stop offset="100%" stopColor="#3B0807" />
            </linearGradient>
            <linearGradient id="f1-red" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E10600" stopOpacity="0" />
              <stop offset="65%" stopColor="#E10600" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FF453A" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#f1-bg)" />
          <g style={shift(10, 3)}>
            <path d="M480 220 L1220 90 L1220 106 L480 236 Z" fill="url(#f1-red)" />
            <path d="M580 245 L1220 132 L1220 140 L580 253 Z" fill="url(#f1-red)" opacity="0.55" />
            <path d="M440 190 L1180 56" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="18 14" />
          </g>
          <g style={shift(-8, -3)}>
            <g transform="translate(960 156) skewX(-24)" opacity="0.18">
              {Array.from({ length: 8 }).map((_, c) =>
                Array.from({ length: 3 }).map((__, r) =>
                  (c + r) % 2 === 0 ? (
                    <rect key={`${c}-${r}`} x={c * 18} y={r * 18} width="18" height="18" fill="#FFFFFF" />
                  ) : null,
                ),
              )}
            </g>
          </g>
        </svg>
      );

    case 'bikes':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="bike-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#121A1B" />
              <stop offset="56%" stopColor="#0A0E0F" />
              <stop offset="100%" stopColor="#1E2F0A" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#bike-bg)" />
          <g fill="none" style={shift(10, 4)}>
            <path d="M560 250 Q800 100 1220 68" stroke="#9AE600" strokeWidth="2.4" strokeOpacity="0.55" />
            <path d="M600 262 Q825 130 1220 110" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.4" strokeDasharray="10 10" />
            <circle cx="805" cy="145" r="96" stroke="#9AE600" strokeOpacity="0.14" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'flowers':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="fl-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDEAF1" />
              <stop offset="52%" stopColor="#FCF7F2" />
              <stop offset="100%" stopColor="#EFE6FA" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#fl-bg)" />
          <g style={shift(-8, -4)} opacity="0.45">
            <circle cx="670" cy="70" r="18" fill="#F29DBB" />
            <circle cx="688" cy="88" r="18" fill="#F7B7CD" />
            <circle cx="652" cy="88" r="18" fill="#F7B7CD" />
            <circle cx="670" cy="106" r="18" fill="#F29DBB" />
            <circle cx="670" cy="88" r="10" fill="#FFD166" />
          </g>
          <g style={shift(10, 4)} opacity="0.38">
            <circle cx="1010" cy="168" r="18" fill="#BFA4EC" />
            <circle cx="1028" cy="186" r="18" fill="#D4C2F5" />
            <circle cx="992" cy="186" r="18" fill="#D4C2F5" />
            <circle cx="1010" cy="204" r="18" fill="#BFA4EC" />
            <circle cx="1010" cy="186" r="9" fill="#FFE082" />
          </g>
        </svg>
      );

    case 'garden':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="grd-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D7ECDA" />
              <stop offset="56%" stopColor="#F2F8F0" />
              <stop offset="100%" stopColor="#F9ECC7" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#grd-bg)" />
          <g style={shift(-8, -4)}>
            <circle cx="790" cy="86" r="72" fill="#F8DF95" opacity="0.45" />
          </g>
          <path d="M460 260 C640 160, 780 185, 920 140 C1050 98, 1150 150, 1260 120 L1260 260 Z" fill="#6AA87F" opacity="0.34" style={shift(7, 3)} />
          <path d="M580 260 C760 190, 910 218, 1080 182 L1260 164 L1260 260 Z" fill="#2B6E4C" opacity="0.22" style={shift(12, 5)} />
        </svg>
      );

    case 'panda':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="pan-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E1ECE2" />
              <stop offset="58%" stopColor="#F6F8F5" />
              <stop offset="100%" stopColor="#E8ECE7" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#pan-bg)" />
          <g fill="#3E8F60" opacity="0.22" style={shift(8, 2)}>
            <rect x="690" y="0" width="12" height="260" rx="6" />
            <rect x="890" y="0" width="16" height="260" rx="8" />
            <rect x="960" y="0" width="10" height="260" rx="5" />
            <rect x="1060" y="0" width="14" height="260" rx="7" />
          </g>
        </svg>
      );

    case 'dogs':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="dog-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBE8CA" />
              <stop offset="56%" stopColor="#FAF4EB" />
              <stop offset="100%" stopColor="#E4EFE0" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#dog-bg)" />
          <path d="M-40 220 C240 165, 560 205, 860 160 C1020 135, 1140 170, 1260 150 L1260 260 L-40 260 Z" fill="#C9D8B8" opacity="0.38" style={shift(8, 3)} />
          <g style={shift(10, 4)}>
            <g fill="#C47429" opacity="0.22" transform="translate(970 172) rotate(14) scale(0.75)">
              <ellipse cx="0" cy="16" rx="22" ry="18" />
              <circle cx="-24" cy="-10" r="9" />
              <circle cx="-8" cy="-22" r="9" />
              <circle cx="10" cy="-22" r="9" />
              <circle cx="24" cy="-10" r="9" />
            </g>
          </g>
          <g style={shift(-8, -3)}>
            <g fill="#C47429" opacity="0.16" transform="translate(650 112) rotate(-18) scale(0.55)">
              <ellipse cx="0" cy="16" rx="22" ry="18" />
              <circle cx="-24" cy="-10" r="9" />
              <circle cx="-8" cy="-22" r="9" />
              <circle cx="10" cy="-22" r="9" />
              <circle cx="24" cy="-10" r="9" />
            </g>
          </g>
        </svg>
      );

    case 'cats':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="cat-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#261F38" />
              <stop offset="56%" stopColor="#14111D" />
              <stop offset="100%" stopColor="#352126" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#cat-bg)" />
          <g style={shift(-8, -4)}>
            <circle cx="790" cy="96" r="102" fill="#F09B6A" opacity="0.15" />
            <circle cx="790" cy="96" r="28" fill="#FCE0CC" opacity="0.8" />
          </g>
          <g fill="#FFFFFF" opacity="0.55">
            <circle cx="660" cy="48" r="1.4" />
            <circle cx="940" cy="64" r="1.6" />
            <circle cx="1040" cy="42" r="1.2" />
          </g>
          <path d="M580 260 L750 198 L940 198 L1080 260 Z" fill="#1F192E" opacity="0.72" />
        </svg>
      );

    case 'animals':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="ani-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F6D8B8" />
              <stop offset="55%" stopColor="#FAF1E3" />
              <stop offset="100%" stopColor="#DCE6D0" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#ani-bg)" />
          <g style={shift(-8, -4)}>
            <circle cx="785" cy="112" r="68" fill="#E38A4B" opacity="0.42" />
          </g>
          <path d="M-40 220 Q420 188 860 198 T1260 186 L1260 260 L-40 260 Z" fill="#4A6E48" opacity="0.22" style={shift(6, 2)} />
          <g style={shift(10, 3)}>
            <g fill="#4F3622" opacity="0.34" transform="translate(990 198)">
              <rect x="-5" y="-58" width="10" height="60" rx="3" />
              <ellipse cx="0" cy="-64" rx="76" ry="16" />
            </g>
          </g>
        </svg>
      );

    case 'farm':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="frm-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FAEDC4" />
              <stop offset="54%" stopColor="#FBF7EC" />
              <stop offset="100%" stopColor="#DAEBD2" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#frm-bg)" />
          <g style={shift(-8, -3)}>
            <circle cx="785" cy="86" r="66" fill="#F2C96B" opacity="0.45" />
          </g>
          <path d="M-40 226 C260 176, 560 218, 920 174 C1080 154, 1180 180, 1260 166 L1260 260 L-40 260 Z" fill="#477C46" opacity="0.26" style={shift(8, 3)} />
          <g style={shift(10, 2)}>
            <g transform="translate(960 152)" opacity="0.52">
              <polygon points="0,24 44,0 88,24" fill="#9E3426" />
              <rect x="8" y="24" width="72" height="46" fill="#B84232" />
              <rect x="30" y="40" width="28" height="30" fill="#FBF7EC" opacity="0.7" />
            </g>
          </g>
        </svg>
      );

    case 'space':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="spc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#060A1E" />
              <stop offset="48%" stopColor="#04050B" />
              <stop offset="100%" stopColor="#1E1042" />
            </linearGradient>
            <radialGradient id="spc-neb1" cx="74%" cy="38%" r="46%">
              <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#04050B" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="spc-neb2" cx="22%" cy="80%" r="40%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#04050B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="spc-planet" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="55%" stopColor="#3730A3" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#spc-bg)" />
          <rect width="1200" height="260" fill="url(#spc-neb1)" />
          <rect width="1200" height="260" fill="url(#spc-neb2)" />
          {/* Distant parallax ringed gas giant */}
          <g style={shift(6, 3)}>
            <g transform="translate(860 154)">
              <ellipse cx="0" cy="0" rx="136" ry="30" transform="rotate(-14)" fill="none" stroke="#FCD34D" strokeOpacity="0.42" strokeWidth="9" />
              <circle cx="0" cy="0" r="64" fill="url(#spc-planet)" />
              <path d="M-54 -14 Q0 8 56 -12" stroke="#93C5FD" strokeOpacity="0.35" strokeWidth="4" fill="none" />
              <ellipse cx="0" cy="0" rx="136" ry="30" transform="rotate(-14)" fill="none" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="3" strokeDasharray="160 220" />
            </g>
          </g>
          {/* Multi-depth starfield */}
          <g fill="#FFFFFF" opacity="0.82" style={shift(-8, -4)}>
            <circle cx="140" cy="48" r="1.4" />
            <circle cx="310" cy="88" r="1.1" />
            <circle cx="520" cy="40" r="1.6" />
            <circle cx="630" cy="86" r="1.2" />
            <circle cx="710" cy="34" r="1.8" />
            <circle cx="980" cy="52" r="2.0" />
            <circle cx="1090" cy="96" r="1.4" />
            <circle cx="1140" cy="42" r="1.5" />
            <circle cx="670" cy="182" r="1.3" />
            <circle cx="1020" cy="202" r="1.6" />
            <circle cx="440" cy="212" r="1.2" />
          </g>
        </svg>
      );

    case 'vanguard':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="vg-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2B0E14" />
              <stop offset="52%" stopColor="#0C1018" />
              <stop offset="100%" stopColor="#0B243A" />
            </linearGradient>
            <radialGradient id="vg-pulse" cx="72%" cy="50%" r="42%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
              <stop offset="65%" stopColor="#F2555A" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0C1018" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#vg-bg)" />
          <rect width="1200" height="260" fill="url(#vg-pulse)" />
          <g fill="none" stroke="#38BDF8" strokeOpacity="0.16" strokeWidth="1.5" style={shift(8, 3)}>
            <path d="M560 40 L680 130 L560 220" />
            <path d="M620 40 L740 130 L620 220" />
          </g>
        </svg>
      );

    case 'nocturne':
      return (
        <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id="nc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#141A26" />
              <stop offset="52%" stopColor="#080B10" />
              <stop offset="100%" stopColor="#261F0B" />
            </linearGradient>
            <radialGradient id="nc-spot" cx="78%" cy="38%" r="42%">
              <stop offset="0%" stopColor="#F5C518" stopOpacity="0.3" />
              <stop offset="55%" stopColor="#F5C518" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#080B10" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="nc-beam" x1="0.5" y1="1" x2="0.5" y2="0">
              <stop offset="0%" stopColor="#F5C518" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#F5C518" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="1200" height="260" fill="url(#nc-bg)" />
          <rect width="1200" height="260" fill="url(#nc-spot)" />
          {/* Diagonal rooftop beacon beam */}
          <polygon points="940,260 1010,260 1120,-10 780,-10" fill="url(#nc-beam)" opacity="0.72" style={shift(-6, -2)} />
          {/* Distant hazy spires */}
          <path
            d="M420 260 V192 H472 V148 H482 V112 L494 148 H520 V184 H568 V138 H618 V176 H666 V122 H692 V102 H704 V122 H724 V168 H782 V144 H828 V192 H874 V118 H906 V92 L916 118 H938 V172 H990 V132 H1040 V184 H1088 V142 H1140 V198 H1200 V260 Z"
            fill="#0F141E"
            opacity="0.78"
            style={shift(5, 1)}
          />
          {/* Foreground skyline */}
          <path
            d="M520 260 V212 H578 V178 H624 V216 H668 V158 H716 V206 H760 V184 H804 V218 H848 V164 H894 V200 H946 V152 H992 V198 H1040 V176 H1084 V212 H1132 V168 H1176 V222 H1200 V260 Z"
            fill="#141B27"
            opacity="0.96"
            style={shift(11, 2)}
          />
          {/* Subtle glowing apartment/office windows */}
          <g fill="#F5C518" opacity="0.28" style={shift(11, 2)}>
            <rect x="680" y="172" width="5" height="6" rx="1" />
            <rect x="692" y="172" width="5" height="6" rx="1" />
            <rect x="680" y="186" width="5" height="6" rx="1" />
            <rect x="702" y="198" width="5" height="6" rx="1" />
            <rect x="862" y="178" width="5" height="6" rx="1" />
            <rect x="876" y="190" width="5" height="6" rx="1" />
            <rect x="958" y="166" width="6" height="6" rx="1" />
            <rect x="972" y="166" width="6" height="6" rx="1" />
            <rect x="958" y="182" width="6" height="6" rx="1" />
            <rect x="972" y="198" width="6" height="6" rx="1" />
            <rect x="1144" y="182" width="5" height="6" rx="1" />
            <rect x="1156" y="194" width="5" height="6" rx="1" />
          </g>
        </svg>
      );

    default:
      return null;
  }
}
