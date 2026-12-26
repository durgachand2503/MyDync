import type { AmbientKind } from '@/lib/ambientAudio';

export type ThemeWorld =
  | 'sanctuary'
  | 'solstice'
  | 'nordic'
  | 'observatory'
  | 'atelier'
  | 'sakura'
  | 'f1'
  | 'cars'
  | 'bikes'
  | 'flowers'
  | 'garden'
  | 'panda'
  | 'dogs'
  | 'cats'
  | 'animals'
  | 'farm'
  | 'space'
  | 'marvel'
  | 'dc';

export type ThemeCategory = 'all' | 'aesthetic' | 'machines' | 'nature' | 'animals' | 'cosmos';
export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export interface ThemeDefinition {
  id: ThemeWorld;
  name: string;
  emoji: string;
  category: Exclude<ThemeCategory, 'all'>;
  tagline: string;
  description: string;
  mode: 'light' | 'dark';
  themeColor: string;
  fontSummary: string;
  motionSummary: string;
  swatches: [string, string, string, string];
  previewBg: string;
  previewSurface: string;
  previewAccent: string;
  ambientDefault: AmbientKind;
  spring: { stiffness: number; damping: number };
  logo: {
    bgStart: string;
    bgEnd: string;
    strokeStart: string;
    strokeMid: string;
    strokeEnd: string;
    dot: string;
    glow: string;
    border: string;
  };
}

export const THEME_CATEGORIES: Array<{ key: ThemeCategory; label: string }> = [
  { key: 'all', label: 'All (19)' },
  { key: 'aesthetic', label: 'Aesthetic' },
  { key: 'machines', label: 'Machines' },
  { key: 'nature', label: 'Nature' },
  { key: 'animals', label: 'Animals' },
  { key: 'cosmos', label: 'Space & Heroes' },
];

export const THEME_STORAGE_KEY = 'mydync-theme-world';
export const THEME_PREF_KEY = '__themeWorld';
export const AMBIENT_PREF_KEY = '__ambientSound';
export const AMBIENT_STORAGE_KEY = 'mydync-ambient-override';

export const THEMES: Record<ThemeWorld, ThemeDefinition> = {
  // ---------------- AESTHETIC ----------------
  sanctuary: {
    id: 'sanctuary',
    name: 'Sanctuary',
    emoji: '🌿',
    category: 'aesthetic',
    tagline: 'Living Editorial & Time-Reactive',
    description: 'Warm daylight paper, sage & terracotta accents, serif headings, and drifting hills.',
    mode: 'light',
    themeColor: '#F6F2EA',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Slow parallax drift',
    swatches: ['#F6F2EA', '#5B7B65', '#C96F4A', '#3D4B43'],
    previewBg: 'linear-gradient(150deg, #E8F0E5 0%, #F7EFE2 55%, #F2DFCE 100%)',
    previewSurface: 'rgba(255, 252, 246, 0.92)',
    previewAccent: '#4E725B',
    ambientDefault: 'meadow',
    spring: { stiffness: 260, damping: 28 },
    logo: {
      bgStart: '#2D4A3A', bgEnd: '#5B7F67', strokeStart: '#FFFDF8', strokeMid: '#F5EDE0',
      strokeEnd: '#E7BC98', dot: '#E09264', glow: 'rgba(78,114,91,0.28)', border: 'rgba(255,255,255,0.2)',
    },
  },
  solstice: {
    id: 'solstice',
    name: 'Solstice',
    emoji: '🌊',
    category: 'aesthetic',
    tagline: 'Coastal Ceramic & Sunlit Glass',
    description: 'Porcelain white, Aegean cerulean & coral warmth with sunlit sea-horizon shimmer.',
    mode: 'light',
    themeColor: '#F2F6FA',
    fontSummary: 'Fraunces + Mono',
    motionSummary: 'Buoyant ocean glide',
    swatches: ['#F2F6FA', '#0D6E96', '#DF7555', '#214054'],
    previewBg: 'linear-gradient(155deg, #CDE8F2 0%, #F4F8FB 52%, #FCE4D8 100%)',
    previewSurface: 'rgba(255, 255, 255, 0.92)',
    previewAccent: '#0D6E96',
    ambientDefault: 'waves',
    spring: { stiffness: 320, damping: 28 },
    logo: {
      bgStart: '#0B4D6B', bgEnd: '#1E8EB5', strokeStart: '#FFFFFF', strokeMid: '#E4F5FC',
      strokeEnd: '#F8D4BA', dot: '#F2A06E', glow: 'rgba(13,110,150,0.26)', border: 'rgba(255,255,255,0.24)',
    },
  },
  nordic: {
    id: 'nordic',
    name: 'Nordic',
    emoji: '🏔️',
    category: 'aesthetic',
    tagline: 'Alpine Frost & Pine Slate',
    description: 'Crisp Scandinavian birch white, pine slate, muted amber, and alpine peaks.',
    mode: 'light',
    themeColor: '#F3F5F5',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Crisp glacier settle',
    swatches: ['#F4F6F6', '#1F4B4F', '#C97B42', '#526B70'],
    previewBg: 'linear-gradient(155deg, #DCE7E8 0%, #F4F6F6 54%, #EAE4DC 100%)',
    previewSurface: 'rgba(255, 255, 255, 0.94)',
    previewAccent: '#1F4B4F',
    ambientDefault: 'alpine',
    spring: { stiffness: 400, damping: 34 },
    logo: {
      bgStart: '#152F33', bgEnd: '#2F6267', strokeStart: '#FFFFFF', strokeMid: '#E5EFEF',
      strokeEnd: '#E7C19E', dot: '#DE9157', glow: 'rgba(31,75,79,0.22)', border: 'rgba(255,255,255,0.18)',
    },
  },
  observatory: {
    id: 'observatory',
    name: 'Observatory',
    emoji: '🌌',
    category: 'aesthetic',
    tagline: 'OLED Night Telemetry',
    description: 'Quiet midnight cockpit with aurora glow, hairline slate borders, and cyan rings.',
    mode: 'dark',
    themeColor: '#07070A',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Optical focus sweep',
    swatches: ['#07070B', '#818CF8', '#22D3EE', '#A78BFA'],
    previewBg: 'radial-gradient(ellipse at 30% 10%, #1E1B4B 0%, #090A12 65%, #050508 100%)',
    previewSurface: 'rgba(18, 20, 30, 0.85)',
    previewAccent: '#818CF8',
    ambientDefault: 'brown',
    spring: { stiffness: 380, damping: 32 },
    logo: {
      bgStart: '#1E1B4B', bgEnd: '#4F46E5', strokeStart: '#FFFFFF', strokeMid: '#E0F2FE',
      strokeEnd: '#22D3EE', dot: '#22D3EE', glow: 'rgba(79,70,229,0.45)', border: 'rgba(255,255,255,0.18)',
    },
  },
  atelier: {
    id: 'atelier',
    name: 'Atelier',
    emoji: '📐',
    category: 'aesthetic',
    tagline: 'Tactile Swiss Bento & Brass Glass',
    description: 'Espresso smoked glass, ochre brass, architectural grid rules, and detent springs.',
    mode: 'dark',
    themeColor: '#14110E',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Mechanical detents',
    swatches: ['#14110E', '#D9A05B', '#B85D3B', '#EAE2D6'],
    previewBg: 'linear-gradient(145deg, #1E1914 0%, #120F0C 55%, #241B14 100%)',
    previewSurface: 'rgba(32, 27, 22, 0.84)',
    previewAccent: '#D9A05B',
    ambientDefault: 'studio',
    spring: { stiffness: 520, damping: 30 },
    logo: {
      bgStart: '#231A12', bgEnd: '#784E27', strokeStart: '#FAF3E8', strokeMid: '#F2D6B0',
      strokeEnd: '#E2A95F', dot: '#E8B36A', glow: 'rgba(217,160,91,0.34)', border: 'rgba(240,194,131,0.26)',
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    emoji: '🌸',
    category: 'aesthetic',
    tagline: 'Twilight Plum & Rose Quartz',
    description: 'Evening plum glasshouse with rose-quartz highlights, lavender mist, and drifting petals.',
    mode: 'dark',
    themeColor: '#120D18',
    fontSummary: 'Fraunces + Mono',
    motionSummary: 'Silky petal drift',
    swatches: ['#120D18', '#EE7FB0', '#B592FF', '#F8EEF4'],
    previewBg: 'radial-gradient(ellipse at 25% 12%, #3D1F40 0%, #160F1E 58%, #0E0A13 100%)',
    previewSurface: 'rgba(31, 22, 40, 0.85)',
    previewAccent: '#EE7FB0',
    ambientDefault: 'sakura',
    spring: { stiffness: 290, damping: 26 },
    logo: {
      bgStart: '#2A1633', bgEnd: '#854276', strokeStart: '#FFF5FA', strokeMid: '#FCD6E8',
      strokeEnd: '#C6A8FF', dot: '#F7A7CB', glow: 'rgba(238,127,176,0.38)', border: 'rgba(255,214,234,0.22)',
    },
  },

  // ---------------- MACHINES & MOTORSPORT ----------------
  f1: {
    id: 'f1',
    name: 'Formula 1',
    emoji: '🏎️',
    category: 'machines',
    tagline: 'Carbon Asphalt & Racing Crimson',
    description: 'Pit-lane telemetry carbon surfaces, razor-sharp corners, racing red speed lines & checkered grid.',
    mode: 'dark',
    themeColor: '#0A0B0D',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Snappy apex launch',
    swatches: ['#0A0B0D', '#E10600', '#F5F7FA', '#272A30'],
    previewBg: 'linear-gradient(135deg, #16181D 0%, #090A0C 58%, #3B0908 100%)',
    previewSurface: 'rgba(20, 22, 27, 0.9)',
    previewAccent: '#E10600',
    ambientDefault: 'lofi',
    spring: { stiffness: 580, damping: 32 },
    logo: {
      bgStart: '#14161A', bgEnd: '#B80500', strokeStart: '#FFFFFF', strokeMid: '#FFE4E3',
      strokeEnd: '#FF453A', dot: '#FF2D20', glow: 'rgba(225,6,0,0.42)', border: 'rgba(255,255,255,0.22)',
    },
  },
  cars: {
    id: 'cars',
    name: 'Supercars',
    emoji: '🚗',
    category: 'machines',
    tagline: 'Graphite Metallic & Sunset Turbo',
    description: 'Sleek automotive cockpit in brushed gunmetal, xenon white, and burnt-amber boost accents.',
    mode: 'dark',
    themeColor: '#0D1016',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Smooth aerodynamic sweep',
    swatches: ['#0D1016', '#FF6B2B', '#94A3B8', '#E2E8F0'],
    previewBg: 'linear-gradient(140deg, #1A202C 0%, #0B0E14 55%, #331B12 100%)',
    previewSurface: 'rgba(21, 26, 36, 0.88)',
    previewAccent: '#FF6B2B',
    ambientDefault: 'lofi',
    spring: { stiffness: 460, damping: 30 },
    logo: {
      bgStart: '#18202C', bgEnd: '#C84E1B', strokeStart: '#FFFFFF', strokeMid: '#E2E8F0',
      strokeEnd: '#FF8A55', dot: '#FF6B2B', glow: 'rgba(255,107,43,0.38)', border: 'rgba(255,255,255,0.2)',
    },
  },
  bikes: {
    id: 'bikes',
    name: 'Moto & Bikes',
    emoji: '🏍️',
    category: 'machines',
    tagline: 'Titanium Slate & Volt Lime',
    description: 'Open-road canyon energy with dark anodized slate, high-vis electric volt, and lean-angle precision.',
    mode: 'dark',
    themeColor: '#0C1011',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Crisp throttle snap',
    swatches: ['#0C1011', '#9AE600', '#38BDF8', '#E4ECEC'],
    previewBg: 'linear-gradient(145deg, #151F1E 0%, #0B0F10 58%, #1E2E0B 100%)',
    previewSurface: 'rgba(19, 25, 26, 0.88)',
    previewAccent: '#9AE600',
    ambientDefault: 'brown',
    spring: { stiffness: 520, damping: 29 },
    logo: {
      bgStart: '#131C1B', bgEnd: '#4A7300', strokeStart: '#FFFFFF', strokeMid: '#ECFCCB',
      strokeEnd: '#A3E635', dot: '#B4FF00', glow: 'rgba(154,230,0,0.36)', border: 'rgba(163,230,53,0.28)',
    },
  },

  // ---------------- NATURE & FLORA ----------------
  flowers: {
    id: 'flowers',
    name: 'Wildflowers',
    emoji: '🌷',
    category: 'nature',
    tagline: 'Blush Cream & Meadow Blooms',
    description: 'Joyful floral stationery with peony rose, soft lavender, buttercup gold, and warm blush paper.',
    mode: 'light',
    themeColor: '#FCF6F8',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Soft petal float',
    swatches: ['#FCF6F8', '#D44D7D', '#8C6CC7', '#3E7B60'],
    previewBg: 'linear-gradient(145deg, #FDEAF1 0%, #FCF7F2 55%, #EFE9FA 100%)',
    previewSurface: 'rgba(255, 252, 253, 0.92)',
    previewAccent: '#D44D7D',
    ambientDefault: 'piano',
    spring: { stiffness: 270, damping: 24 },
    logo: {
      bgStart: '#7C294A', bgEnd: '#D44D7D', strokeStart: '#FFF9FB', strokeMid: '#FCE4EE',
      strokeEnd: '#E7D4FF', dot: '#FFD166', glow: 'rgba(212,77,125,0.28)', border: 'rgba(255,255,255,0.25)',
    },
  },
  garden: {
    id: 'garden',
    name: 'Botanical Garden',
    emoji: '🌻',
    category: 'nature',
    tagline: 'Lush Emerald & Golden Sun',
    description: 'Sun-drenched greenhouse bathed in rich leaf green, fresh sage mist, and sunlit honey accents.',
    mode: 'light',
    themeColor: '#F1F7F1',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Gentle breeze sway',
    swatches: ['#F1F7F1', '#2B6E4C', '#D9A03B', '#1C382A'],
    previewBg: 'linear-gradient(150deg, #D5EBDA 0%, #F2F7EE 55%, #FBF0D1 100%)',
    previewSurface: 'rgba(255, 255, 252, 0.92)',
    previewAccent: '#2B6E4C',
    ambientDefault: 'nature',
    spring: { stiffness: 280, damping: 26 },
    logo: {
      bgStart: '#1C4B33', bgEnd: '#3B8E63', strokeStart: '#FFFFFF', strokeMid: '#E3F7EB',
      strokeEnd: '#F8DF95', dot: '#F4B942', glow: 'rgba(43,110,76,0.28)', border: 'rgba(255,255,255,0.22)',
    },
  },

  // ---------------- ANIMALS & COZY ----------------
  panda: {
    id: 'panda',
    name: 'Bamboo Panda',
    emoji: '🐼',
    category: 'animals',
    tagline: 'Ink Charcoal & Fresh Bamboo',
    description: 'Playful zen minimalism pairing crisp rice-paper ivory, soft ink charcoal, and bright bamboo green.',
    mode: 'light',
    themeColor: '#F5F7F4',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Bouncy bamboo settle',
    swatches: ['#F5F7F4', '#1F2421', '#3E8F60', '#8EA594'],
    previewBg: 'linear-gradient(150deg, #E2EDE3 0%, #F7F8F6 55%, #E7EBE7 100%)',
    previewSurface: 'rgba(255, 255, 255, 0.95)',
    previewAccent: '#2B302D',
    ambientDefault: 'nature',
    spring: { stiffness: 360, damping: 26 },
    logo: {
      bgStart: '#1D221F', bgEnd: '#3E5F4A', strokeStart: '#FFFFFF', strokeMid: '#F0F5F0',
      strokeEnd: '#8FD6AC', dot: '#59B87E', glow: 'rgba(31,36,33,0.22)', border: 'rgba(255,255,255,0.2)',
    },
  },
  dogs: {
    id: 'dogs',
    name: 'Golden Paws',
    emoji: '🐶',
    category: 'animals',
    tagline: 'Warm Biscuit & Sunny Amber',
    description: 'Cheerful park-walk warmth with soft biscuit cream, golden amber, and cozy espresso typography.',
    mode: 'light',
    themeColor: '#FAF4EB',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Tail-wag spring bounce',
    swatches: ['#FAF4EB', '#C47429', '#4A3422', '#528A73'],
    previewBg: 'linear-gradient(150deg, #F9E9CE 0%, #FBF5EC 55%, #E8F0E5 100%)',
    previewSurface: 'rgba(255, 252, 246, 0.94)',
    previewAccent: '#C47429',
    ambientDefault: 'alpine',
    spring: { stiffness: 340, damping: 22 },
    logo: {
      bgStart: '#4E331B', bgEnd: '#C47429', strokeStart: '#FFFDF7', strokeMid: '#FDECD1',
      strokeEnd: '#FFD08A', dot: '#FFD166', glow: 'rgba(196,116,41,0.28)', border: 'rgba(255,255,255,0.24)',
    },
  },
  cats: {
    id: 'cats',
    name: 'Velvet Cats',
    emoji: '🐱',
    category: 'animals',
    tagline: 'Cozy Dusk & Ginger Peach',
    description: 'Warm twilight rooftop retreat in deep velvet slate, ginger-peach warmth, and soft moonlit cream.',
    mode: 'dark',
    themeColor: '#15121F',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Quiet velvet glide',
    swatches: ['#15121F', '#F09B6A', '#9E8FD6', '#F8EFE8'],
    previewBg: 'linear-gradient(145deg, #272038 0%, #14111D 58%, #342126 100%)',
    previewSurface: 'rgba(30, 26, 42, 0.88)',
    previewAccent: '#F09B6A',
    ambientDefault: 'piano',
    spring: { stiffness: 280, damping: 26 },
    logo: {
      bgStart: '#231D33', bgEnd: '#9E5A3C', strokeStart: '#FFF8F2', strokeMid: '#FCE0CC',
      strokeEnd: '#F2A374', dot: '#FFD1A9', glow: 'rgba(240,155,106,0.34)', border: 'rgba(255,214,186,0.22)',
    },
  },
  animals: {
    id: 'animals',
    name: 'Savanna Wild',
    emoji: '🦁',
    category: 'animals',
    tagline: 'Warm Sand & Terracotta Dusk',
    description: 'Golden-hour safari warmth pairing sunlit sandstone, sunset terracotta, and acacia olive.',
    mode: 'light',
    themeColor: '#F9F1E4',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Grounded horizon glide',
    swatches: ['#F9F1E4', '#C45830', '#4A6E48', '#3B2C20'],
    previewBg: 'linear-gradient(150deg, #F6DCC2 0%, #FAF2E5 55%, #E0E8D5 100%)',
    previewSurface: 'rgba(255, 251, 244, 0.93)',
    previewAccent: '#C45830',
    ambientDefault: 'meadow',
    spring: { stiffness: 300, damping: 28 },
    logo: {
      bgStart: '#4F2D19', bgEnd: '#C45830', strokeStart: '#FFFBF2', strokeMid: '#FBE3C9',
      strokeEnd: '#EFC07B', dot: '#F4B942', glow: 'rgba(196,88,48,0.28)', border: 'rgba(255,255,255,0.24)',
    },
  },
  farm: {
    id: 'farm',
    name: 'Sunny Farm',
    emoji: '🌾',
    category: 'animals',
    tagline: 'Wheat Gold & Barn Red',
    description: 'Fresh countryside morning with golden hay cream, warm barn crimson, and rolling pasture green.',
    mode: 'light',
    themeColor: '#FBF7ED',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Relaxed meadow drift',
    swatches: ['#FBF7ED', '#B84232', '#D49A32', '#477C46'],
    previewBg: 'linear-gradient(150deg, #F9EBC4 0%, #FBF7EC 54%, #DCEBD4 100%)',
    previewSurface: 'rgba(255, 253, 246, 0.94)',
    previewAccent: '#B84232',
    ambientDefault: 'meadow',
    spring: { stiffness: 290, damping: 26 },
    logo: {
      bgStart: '#63241B', bgEnd: '#B84232', strokeStart: '#FFFDF5', strokeMid: '#FAE6C3',
      strokeEnd: '#EFC366', dot: '#F6C85F', glow: 'rgba(184,66,50,0.26)', border: 'rgba(255,255,255,0.22)',
    },
  },

  // ---------------- SPACE & HEROES ----------------
  space: {
    id: 'space',
    name: 'Deep Space',
    emoji: '🚀',
    category: 'cosmos',
    tagline: 'Cosmic Void & Nebula Cyan',
    description: 'Infinite starfield canvas with ringed planetary horizon, nebula violet, and starlight cyan.',
    mode: 'dark',
    themeColor: '#04050B',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Weightless orbital drift',
    swatches: ['#04050B', '#38BDF8', '#A78BFA', '#FCD34D'],
    previewBg: 'radial-gradient(ellipse at 70% 25%, #2D1B5E 0%, #090C1C 52%, #03040A 100%)',
    previewSurface: 'rgba(13, 17, 34, 0.85)',
    previewAccent: '#38BDF8',
    ambientDefault: 'brown',
    spring: { stiffness: 250, damping: 28 },
    logo: {
      bgStart: '#0B102E', bgEnd: '#3A2D8F', strokeStart: '#FFFFFF', strokeMid: '#D8F3FF',
      strokeEnd: '#38BDF8', dot: '#FCD34D', glow: 'rgba(56,189,248,0.42)', border: 'rgba(167,139,250,0.28)',
    },
  },
  marvel: {
    id: 'marvel',
    name: 'Marvel Hero',
    emoji: '⚡',
    category: 'cosmos',
    tagline: 'Stark Crimson & Arc Cyan',
    description: 'Inspired metallic tech-armor aesthetic pairing heroic crimson, arc-reactor cyan, and sharp bevels.',
    mode: 'dark',
    themeColor: '#0C1018',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Arc-reactor snap',
    swatches: ['#0C1018', '#E62429', '#2BC4FF', '#F8FAFC'],
    previewBg: 'linear-gradient(135deg, #2D0E13 0%, #0D111A 52%, #0B253A 100%)',
    previewSurface: 'rgba(18, 24, 36, 0.88)',
    previewAccent: '#E62429',
    ambientDefault: 'lofi',
    spring: { stiffness: 500, damping: 30 },
    logo: {
      bgStart: '#7A1115', bgEnd: '#E62429', strokeStart: '#FFFFFF', strokeMid: '#E0F7FF',
      strokeEnd: '#2BC4FF', dot: '#2BC4FF', glow: 'rgba(230,36,41,0.42)', border: 'rgba(43,196,255,0.3)',
    },
  },
  dc: {
    id: 'dc',
    name: 'DC Gotham',
    emoji: '🦇',
    category: 'cosmos',
    tagline: 'Rainy Noir & Signal Gold',
    description: 'Moody midnight skyline with rain-slicked charcoal glass, steel blue, and luminous signal gold.',
    mode: 'dark',
    themeColor: '#090C11',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Stealth precision glide',
    swatches: ['#090C11', '#F5C518', '#6482A0', '#E5E9F0'],
    previewBg: 'linear-gradient(145deg, #161C26 0%, #090C10 58%, #2E2710 100%)',
    previewSurface: 'rgba(17, 21, 29, 0.9)',
    previewAccent: '#F5C518',
    ambientDefault: 'thunder',
    spring: { stiffness: 440, damping: 34 },
    logo: {
      bgStart: '#141923', bgEnd: '#333C4D', strokeStart: '#FFFFFF', strokeMid: '#FEF3C7',
      strokeEnd: '#F5C518', dot: '#F5C518', glow: 'rgba(245,197,24,0.36)', border: 'rgba(245,197,24,0.3)',
    },
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEMES.sanctuary,
  THEMES.solstice,
  THEMES.nordic,
  THEMES.observatory,
  THEMES.atelier,
  THEMES.sakura,
  THEMES.f1,
  THEMES.cars,
  THEMES.bikes,
  THEMES.flowers,
  THEMES.garden,
  THEMES.panda,
  THEMES.dogs,
  THEMES.cats,
  THEMES.animals,
  THEMES.farm,
  THEMES.space,
  THEMES.marvel,
  THEMES.dc,
];

export function isValidThemeWorld(val: unknown): val is ThemeWorld {
  return typeof val === 'string' && val in THEMES;
}

export function readThemeWorldFromPrefs(prefs: unknown): ThemeWorld | null {
  if (!prefs || typeof prefs !== 'object') return null;
  const raw = (prefs as Record<string, unknown>)[THEME_PREF_KEY];
  return isValidThemeWorld(raw) ? raw : null;
}

export function readAmbientFromPrefs(prefs: unknown): string | null {
  if (!prefs || typeof prefs !== 'object') return null;
  const raw = (prefs as Record<string, unknown>)[AMBIENT_PREF_KEY];
  return typeof raw === 'string' ? raw : null;
}

export function withThemeWorldPref(
  prefs: Record<string, boolean> | undefined,
  world: ThemeWorld,
): Record<string, boolean> {
  return {
    ...(prefs ?? {}),
    [THEME_PREF_KEY]: world,
  } as unknown as Record<string, boolean>;
}

export function withAmbientPref(
  prefs: Record<string, boolean> | undefined,
  ambient: string,
): Record<string, boolean> {
  return {
    ...(prefs ?? {}),
    [AMBIENT_PREF_KEY]: ambient,
  } as unknown as Record<string, boolean>;
}

export function getSavedThemeWorld(): ThemeWorld {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemeWorld(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'observatory';
}

export function saveThemeWorld(world: ThemeWorld) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, world);
  } catch {
    // ignore storage errors
  }
}

export function getSavedAmbientOverride(): string {
  try {
    const raw = localStorage.getItem(AMBIENT_STORAGE_KEY);
    if (raw) return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function saveAmbientOverride(val: string) {
  try {
    localStorage.setItem(AMBIENT_STORAGE_KEY, val);
  } catch {
    // ignore storage errors
  }
}

export function getTimeOfDay(date: Date = new Date()): TimeOfDay {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}

export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  morning: 'Morning light',
  afternoon: 'Bright afternoon',
  sunset: 'Golden hour',
  night: 'Quiet night',
};

/** Applies `data-world`, `data-tod`, and Tailwind `.dark` class cohesively */
export function applyThemeWorldToDom(world: ThemeWorld, tod: TimeOfDay = getTimeOfDay()) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.world = world;
  root.dataset.tod = tod;
  const isDark = THEMES[world].mode === 'dark';
  root.classList.toggle('dark', isDark);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', THEMES[world].themeColor);
  }
}
