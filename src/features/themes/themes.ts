import type { AmbientKind } from '@/features/themes';
import { syncAndroidAppIconForTheme, updateWebFaviconForTheme } from '@/features/themes';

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
  | 'vanguard'
  | 'nocturne';

export type ThemeCategory = 'all' | 'aesthetic' | 'machines' | 'nature' | 'animals' | 'cosmos';
export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export interface ThemeTokens {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryEnd: string;
  primaryForeground: string;
  danger: string;
  accentHabits: string;
  accentTasks: string;
  accentFinance: string;
  accentWellness: string;
  accentDiary: string;
  charts: [string, string, string, string, string];
  statusBar: string;
  navBg: string;
}

export interface ThemeDefinition {
  id: ThemeWorld;
  name: string;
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
  tokens: ThemeTokens;
}

/** Legacy ID migration so previously saved preferences resolve to original themes cleanly */
const LEGACY_THEME_ALIASES: Record<string, ThemeWorld> = {
  marvel: 'vanguard',
  dc: 'nocturne',
};

export const THEME_CATEGORIES: Array<{ key: ThemeCategory; label: string }> = [
  { key: 'all', label: 'All (19)' },
  { key: 'aesthetic', label: 'Aesthetic' },
  { key: 'machines', label: 'Machines' },
  { key: 'nature', label: 'Nature' },
  { key: 'animals', label: 'Animals' },
  { key: 'cosmos', label: 'Space & Horizon' },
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
    category: 'aesthetic',
    tagline: 'Living Editorial & Paper',
    description: 'Warm daylight paper, botanical sage & terracotta accents, serif headings, and drifting hills.',
    mode: 'light',
    themeColor: '#F6F2EA',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Slow parallax drift',
    swatches: ['#F6F2EA', '#3F634C', '#B85D3B', '#222923'],
    previewBg: 'linear-gradient(150deg, #E8F0E5 0%, #F7EFE2 55%, #F2DFCE 100%)',
    previewSurface: '#FFFCF6',
    previewAccent: '#3F634C',
    ambientDefault: 'forest_stream_birds',
    spring: { stiffness: 260, damping: 28 },
    tokens: {
      bg: '#F6F2EA',
      surface: '#FFFCF6',
      surfaceAlt: '#ECE5D8',
      text: '#222923',
      textMuted: '#545E56',
      border: 'rgba(58, 69, 59, 0.12)',
      primary: '#3F634C',
      primaryEnd: '#4F7A5E',
      primaryForeground: '#FFFFFF',
      danger: '#A63A2A',
      accentHabits: '#3F634C',
      accentTasks: '#485A77',
      accentFinance: '#A25B24',
      accentWellness: '#2D6C7A',
      accentDiary: '#9B4854',
      charts: ['#3F634C', '#485A77', '#A25B24', '#2D6C7A', '#9B4854'],
      statusBar: '#F6F2EA',
      navBg: '#F8F3EA',
    },
  },
  solstice: {
    id: 'solstice',
    name: 'Solstice',
    category: 'aesthetic',
    tagline: 'Coastal Ceramic & Glass',
    description: 'Porcelain white, Aegean cerulean & coral warmth with sunlit sea-horizon shimmer.',
    mode: 'light',
    themeColor: '#F1F6FA',
    fontSummary: 'Fraunces + Mono',
    motionSummary: 'Buoyant ocean glide',
    swatches: ['#F1F6FA', '#0C6287', '#B85A34', '#132836'],
    previewBg: 'linear-gradient(155deg, #CDE8F2 0%, #F4F8FB 52%, #FCE4D8 100%)',
    previewSurface: '#FFFFFF',
    previewAccent: '#0C6287',
    ambientDefault: 'gentle_waves',
    spring: { stiffness: 320, damping: 28 },
    tokens: {
      bg: '#F1F6FA',
      surface: '#FFFFFF',
      surfaceAlt: '#E2EDF6',
      text: '#132836',
      textMuted: '#465F70',
      border: 'rgba(17, 68, 97, 0.12)',
      primary: '#0C6287',
      primaryEnd: '#0E7490',
      primaryForeground: '#FFFFFF',
      danger: '#B33728',
      accentHabits: '#0F6F60',
      accentTasks: '#0C6287',
      accentFinance: '#A85426',
      accentWellness: '#0E7490',
      accentDiary: '#A83F58',
      charts: ['#0C6287', '#0F6F60', '#A85426', '#0E7490', '#A83F58'],
      statusBar: '#F1F6FA',
      navBg: '#F4F9FD',
    },
  },
  nordic: {
    id: 'nordic',
    name: 'Nordic',
    category: 'aesthetic',
    tagline: 'Alpine Frost & Pine',
    description: 'Crisp Scandinavian birch white, pine slate, muted amber, and alpine peaks.',
    mode: 'light',
    themeColor: '#F3F5F5',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Crisp glacier settle',
    swatches: ['#F3F5F5', '#1F4B4F', '#A85C2A', '#162426'],
    previewBg: 'linear-gradient(155deg, #DCE7E8 0%, #F4F6F6 54%, #EAE4DC 100%)',
    previewSurface: '#FFFFFF',
    previewAccent: '#1F4B4F',
    ambientDefault: 'fireplace_wind',
    spring: { stiffness: 400, damping: 34 },
    tokens: {
      bg: '#F3F5F5',
      surface: '#FFFFFF',
      surfaceAlt: '#E2E8E8',
      text: '#162426',
      textMuted: '#4B5D60',
      border: 'rgba(22, 52, 56, 0.11)',
      primary: '#1F4B4F',
      primaryEnd: '#2F6267',
      primaryForeground: '#FFFFFF',
      danger: '#A63429',
      accentHabits: '#245F4D',
      accentTasks: '#244A5E',
      accentFinance: '#A35A24',
      accentWellness: '#286170',
      accentDiary: '#8F4655',
      charts: ['#1F4B4F', '#245F4D', '#A35A24', '#286170', '#8F4655'],
      statusBar: '#F3F5F5',
      navBg: '#F6F8F8',
    },
  },
  observatory: {
    id: 'observatory',
    name: 'Observatory',
    category: 'aesthetic',
    tagline: 'OLED Night Telemetry',
    description: 'Quiet midnight cockpit with subtle aurora depth, hairline slate borders, and cyan rings.',
    mode: 'dark',
    themeColor: '#07070A',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Optical focus sweep',
    swatches: ['#07070A', '#818CF8', '#22D3EE', '#A78BFA'],
    previewBg: 'radial-gradient(ellipse at 30% 10%, #1E1B4B 0%, #090A12 65%, #050508 100%)',
    previewSurface: '#12141E',
    previewAccent: '#818CF8',
    ambientDefault: 'focus_drone',
    spring: { stiffness: 380, damping: 32 },
    tokens: {
      bg: '#07070A',
      surface: '#12141E',
      surfaceAlt: '#1F212E',
      text: '#F8FAFC',
      textMuted: '#9AA8BC',
      border: 'rgba(148, 163, 184, 0.14)',
      primary: '#818CF8',
      primaryEnd: '#38BDF8',
      primaryForeground: '#07070A',
      danger: '#FB7185',
      accentHabits: '#34D399',
      accentTasks: '#818CF8',
      accentFinance: '#FBBF24',
      accentWellness: '#38BDF8',
      accentDiary: '#FB7185',
      charts: ['#818CF8', '#34D399', '#FBBF24', '#38BDF8', '#FB7185'],
      statusBar: '#07070A',
      navBg: '#0B0D14',
    },
  },
  atelier: {
    id: 'atelier',
    name: 'Atelier',
    category: 'aesthetic',
    tagline: 'Swiss Bento & Brass',
    description: 'Espresso smoked glass, ochre brass, architectural grid rules, and detent springs.',
    mode: 'dark',
    themeColor: '#120F0C',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Mechanical detents',
    swatches: ['#120F0C', '#D9A05B', '#E5A957', '#F3ECE1'],
    previewBg: 'linear-gradient(145deg, #1E1914 0%, #120F0C 55%, #241B14 100%)',
    previewSurface: '#201B16',
    previewAccent: '#D9A05B',
    ambientDefault: 'studio_rain',
    spring: { stiffness: 520, damping: 30 },
    tokens: {
      bg: '#120F0C',
      surface: '#1F1A14',
      surfaceAlt: '#2E261E',
      text: '#F3ECE1',
      textMuted: '#B7AA98',
      border: 'rgba(217, 160, 91, 0.16)',
      primary: '#D9A05B',
      primaryEnd: '#F0C283',
      primaryForeground: '#14110E',
      danger: '#F08065',
      accentHabits: '#84B88F',
      accentTasks: '#D9A05B',
      accentFinance: '#EBB163',
      accentWellness: '#74B2C2',
      accentDiary: '#DF8E87',
      charts: ['#D9A05B', '#84B88F', '#74B2C2', '#EBB163', '#DF8E87'],
      statusBar: '#120F0C',
      navBg: '#16120E',
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    category: 'aesthetic',
    tagline: 'Twilight Plum & Quartz',
    description: 'Evening plum glasshouse with rose-quartz highlights, lavender mist, and drifting petals.',
    mode: 'dark',
    themeColor: '#110C17',
    fontSummary: 'Fraunces + Mono',
    motionSummary: 'Silky petal drift',
    swatches: ['#110C17', '#EE7FB0', '#B592FF', '#FAF1F6'],
    previewBg: 'radial-gradient(ellipse at 25% 12%, #3D1F40 0%, #160F1E 58%, #0E0A13 100%)',
    previewSurface: '#1F1628',
    previewAccent: '#EE7FB0',
    ambientDefault: 'garden_chimes',
    spring: { stiffness: 290, damping: 26 },
    tokens: {
      bg: '#110C17',
      surface: '#1F1628',
      surfaceAlt: '#332340',
      text: '#FAF1F6',
      textMuted: '#C2ACC6',
      border: 'rgba(238, 127, 176, 0.16)',
      primary: '#EE7FB0',
      primaryEnd: '#C4A3FF',
      primaryForeground: '#140D1B',
      danger: '#FB7185',
      accentHabits: '#6CD1AE',
      accentTasks: '#BFA0FF',
      accentFinance: '#F3B57E',
      accentWellness: '#82CAEE',
      accentDiary: '#EE7FB0',
      charts: ['#EE7FB0', '#BFA0FF', '#6CD1AE', '#82CAEE', '#F3B57E'],
      statusBar: '#110C17',
      navBg: '#16101E',
    },
  },

  // ---------------- MACHINES & MOTORSPORT ----------------
  f1: {
    id: 'f1',
    name: 'Formula 1',
    category: 'machines',
    tagline: 'Carbon Asphalt & Crimson',
    description: 'Pit-lane telemetry carbon surfaces, crisp corners, racing red speed lines & grid accents.',
    mode: 'dark',
    themeColor: '#090A0C',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Snappy apex launch',
    swatches: ['#090A0C', '#E10600', '#00D2BE', '#F5F7FA'],
    previewBg: 'linear-gradient(135deg, #16181D 0%, #090A0C 58%, #3B0908 100%)',
    previewSurface: '#14161B',
    previewAccent: '#FF453A',
    ambientDefault: 'fast_synthwave',
    spring: { stiffness: 580, damping: 32 },
    tokens: {
      bg: '#090A0C',
      surface: '#14161B',
      surfaceAlt: '#22252D',
      text: '#F5F7FA',
      textMuted: '#A1A9B6',
      border: 'rgba(255, 69, 58, 0.18)',
      primary: '#FF453A',
      primaryEnd: '#FF6961',
      primaryForeground: '#090A0C',
      danger: '#FF6961',
      accentHabits: '#00D2BE',
      accentTasks: '#FF453A',
      accentFinance: '#FFD60A',
      accentWellness: '#38BDF8',
      accentDiary: '#FF6482',
      charts: ['#FF453A', '#00D2BE', '#FFD60A', '#38BDF8', '#FF6482'],
      statusBar: '#090A0C',
      navBg: '#0E1014',
    },
  },
  cars: {
    id: 'cars',
    name: 'Supercars',
    category: 'machines',
    tagline: 'Graphite & Sunset Turbo',
    description: 'Sleek automotive cockpit in brushed gunmetal, xenon white, and warm amber boost accents.',
    mode: 'dark',
    themeColor: '#0C0F15',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Smooth aerodynamic sweep',
    swatches: ['#0C0F15', '#FF7A3D', '#94A3B8', '#F1F5F9'],
    previewBg: 'linear-gradient(140deg, #1A202C 0%, #0B0E14 55%, #331B12 100%)',
    previewSurface: '#151A24',
    previewAccent: '#FF7A3D',
    ambientDefault: 'night_synthwave',
    spring: { stiffness: 460, damping: 30 },
    tokens: {
      bg: '#0C0F15',
      surface: '#151A24',
      surfaceAlt: '#252D3C',
      text: '#F1F5F9',
      textMuted: '#99A8BD',
      border: 'rgba(255, 122, 61, 0.16)',
      primary: '#FF7A3D',
      primaryEnd: '#FFA552',
      primaryForeground: '#0C0F15',
      danger: '#FB7185',
      accentHabits: '#2DD4BF',
      accentTasks: '#FF7A3D',
      accentFinance: '#FACC15',
      accentWellness: '#60A5FA',
      accentDiary: '#F472B6',
      charts: ['#FF7A3D', '#2DD4BF', '#FACC15', '#60A5FA', '#F472B6'],
      statusBar: '#0C0F15',
      navBg: '#10141C',
    },
  },
  bikes: {
    id: 'bikes',
    name: 'Moto & Bikes',
    category: 'machines',
    tagline: 'Titanium Slate & Volt',
    description: 'Open-road canyon energy with dark anodized slate, high-vis electric volt, and lean precision.',
    mode: 'dark',
    themeColor: '#0A0E0F',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Crisp throttle snap',
    swatches: ['#0A0E0F', '#9AE600', '#38BDF8', '#ECF4F0'],
    previewBg: 'linear-gradient(145deg, #151F1E 0%, #0B0F10 58%, #1E2E0B 100%)',
    previewSurface: '#131A1B',
    previewAccent: '#9AE600',
    ambientDefault: 'open_road_beat',
    spring: { stiffness: 520, damping: 29 },
    tokens: {
      bg: '#0A0E0F',
      surface: '#131A1B',
      surfaceAlt: '#222E2E',
      text: '#ECF4F0',
      textMuted: '#98B0AD',
      border: 'rgba(154, 230, 0, 0.17)',
      primary: '#9AE600',
      primaryEnd: '#67E8F9',
      primaryForeground: '#0A0E0F',
      danger: '#FF6B6B',
      accentHabits: '#9AE600',
      accentTasks: '#38BDF8',
      accentFinance: '#FACC15',
      accentWellness: '#22D3EE',
      accentDiary: '#C084FC',
      charts: ['#9AE600', '#38BDF8', '#FACC15', '#22D3EE', '#C084FC'],
      statusBar: '#0A0E0F',
      navBg: '#0E1314',
    },
  },

  // ---------------- NATURE & FLORA ----------------
  flowers: {
    id: 'flowers',
    name: 'Wildflowers',
    category: 'nature',
    tagline: 'Blush Cream & Peony',
    description: 'Joyful floral stationery with peony rose, soft lavender, warm gold, and blush paper.',
    mode: 'light',
    themeColor: '#FCF6F8',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Soft petal float',
    swatches: ['#FCF6F8', '#AD3360', '#6E48AB', '#2B6E52'],
    previewBg: 'linear-gradient(145deg, #FDEAF1 0%, #FCF7F2 55%, #EFE9FA 100%)',
    previewSurface: '#FFFCFD',
    previewAccent: '#AD3360',
    ambientDefault: 'meadow_birds_bees',
    spring: { stiffness: 270, damping: 24 },
    tokens: {
      bg: '#FCF6F8',
      surface: '#FFFCFD',
      surfaceAlt: '#F3E4EB',
      text: '#35212C',
      textMuted: '#694C5C',
      border: 'rgba(173, 51, 96, 0.14)',
      primary: '#AD3360',
      primaryEnd: '#7B4EB8',
      primaryForeground: '#FFFFFF',
      danger: '#A62D3B',
      accentHabits: '#2B6E52',
      accentTasks: '#6E48AB',
      accentFinance: '#A2571C',
      accentWellness: '#2D6F7F',
      accentDiary: '#AD3360',
      charts: ['#AD3360', '#6E48AB', '#2B6E52', '#A2571C', '#2D6F7F'],
      statusBar: '#FCF6F8',
      navBg: '#FDF5F8',
    },
  },
  garden: {
    id: 'garden',
    name: 'Botanical Garden',
    category: 'nature',
    tagline: 'Lush Emerald & Sun',
    description: 'Sun-drenched greenhouse bathed in deep leaf green, fresh sage mist, and sunlit honey tones.',
    mode: 'light',
    themeColor: '#F1F7F1',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Gentle breeze sway',
    swatches: ['#F1F7F1', '#236342', '#9A6314', '#193124'],
    previewBg: 'linear-gradient(150deg, #D5EBDA 0%, #F2F7EE 55%, #FBF0D1 100%)',
    previewSurface: '#FFFFFC',
    previewAccent: '#236342',
    ambientDefault: 'rain_on_leaves',
    spring: { stiffness: 280, damping: 26 },
    tokens: {
      bg: '#F1F7F1',
      surface: '#FFFFFC',
      surfaceAlt: '#DCECE0',
      text: '#193124',
      textMuted: '#426050',
      border: 'rgba(35, 99, 66, 0.13)',
      primary: '#236342',
      primaryEnd: '#2E7D54',
      primaryForeground: '#FFFFFF',
      danger: '#A33429',
      accentHabits: '#236342',
      accentTasks: '#2A635E',
      accentFinance: '#946113',
      accentWellness: '#246B7A',
      accentDiary: '#9E4250',
      charts: ['#236342', '#2A635E', '#946113', '#246B7A', '#9E4250'],
      statusBar: '#F1F7F1',
      navBg: '#F2F9F2',
    },
  },

  // ---------------- ANIMALS & COZY ----------------
  panda: {
    id: 'panda',
    name: 'Bamboo Panda',
    category: 'animals',
    tagline: 'Rice Paper & Bamboo',
    description: 'Minimalist zen balance pairing crisp rice-paper ivory, soft ink charcoal, and bamboo green.',
    mode: 'light',
    themeColor: '#F5F7F4',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Clean bamboo settle',
    swatches: ['#F5F7F4', '#212623', '#2C6E49', '#505B54'],
    previewBg: 'linear-gradient(150deg, #E2EDE3 0%, #F7F8F6 55%, #E7EBE7 100%)',
    previewSurface: '#FFFFFF',
    previewAccent: '#212623',
    ambientDefault: 'bamboo_water',
    spring: { stiffness: 360, damping: 26 },
    tokens: {
      bg: '#F5F7F4',
      surface: '#FFFFFF',
      surfaceAlt: '#E2E8E2',
      text: '#1B201D',
      textMuted: '#4E5952',
      border: 'rgba(27, 32, 29, 0.12)',
      primary: '#212623',
      primaryEnd: '#2C6E49',
      primaryForeground: '#FFFFFF',
      danger: '#A63429',
      accentHabits: '#2C6E49',
      accentTasks: '#2C3530',
      accentFinance: '#996018',
      accentWellness: '#2B6C77',
      accentDiary: '#7F4D5F',
      charts: ['#212623', '#2C6E49', '#996018', '#2B6C77', '#7F4D5F'],
      statusBar: '#F5F7F4',
      navBg: '#F6F8F5',
    },
  },
  dogs: {
    id: 'dogs',
    name: 'Golden Paws',
    category: 'animals',
    tagline: 'Warm Biscuit & Amber',
    description: 'Cheerful park-walk warmth with soft biscuit cream, rich caramel amber, and espresso text.',
    mode: 'light',
    themeColor: '#FAF4EB',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Warm spring bounce',
    swatches: ['#FAF4EB', '#9E5412', '#3D6B4E', '#362417'],
    previewBg: 'linear-gradient(150deg, #F9E9CE 0%, #FBF5EC 55%, #E8F0E5 100%)',
    previewSurface: '#FFFCF6',
    previewAccent: '#9E5412',
    ambientDefault: 'acoustic_guitar',
    spring: { stiffness: 340, damping: 22 },
    tokens: {
      bg: '#FAF4EB',
      surface: '#FFFCF6',
      surfaceAlt: '#F0E3CE',
      text: '#362417',
      textMuted: '#694F3B',
      border: 'rgba(158, 84, 18, 0.14)',
      primary: '#9E5412',
      primaryEnd: '#A85914',
      primaryForeground: '#FFFFFF',
      danger: '#A63226',
      accentHabits: '#336947',
      accentTasks: '#9E5412',
      accentFinance: '#915211',
      accentWellness: '#2B6B76',
      accentDiary: '#9E404E',
      charts: ['#9E5412', '#336947', '#2B6B76', '#915211', '#9E404E'],
      statusBar: '#FAF4EB',
      navBg: '#FBF5EC',
    },
  },
  cats: {
    id: 'cats',
    name: 'Velvet Cats',
    category: 'animals',
    tagline: 'Cozy Dusk & Peach',
    description: 'Warm twilight rooftop retreat in deep velvet slate, ginger-peach warmth, and moonlit cream.',
    mode: 'dark',
    themeColor: '#14111D',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Quiet velvet glide',
    swatches: ['#14111D', '#F09B6A', '#B2A4ED', '#F8EFE8'],
    previewBg: 'linear-gradient(145deg, #272038 0%, #14111D 58%, #342126 100%)',
    previewSurface: '#1E1A2A',
    previewAccent: '#F09B6A',
    ambientDefault: 'purr_piano',
    spring: { stiffness: 280, damping: 26 },
    tokens: {
      bg: '#14111D',
      surface: '#1D192A',
      surfaceAlt: '#312A45',
      text: '#F8EFE8',
      textMuted: '#B8AAC4',
      border: 'rgba(240, 155, 106, 0.16)',
      primary: '#F09B6A',
      primaryEnd: '#F6C28B',
      primaryForeground: '#1A1426',
      danger: '#FB7185',
      accentHabits: '#72C4A8',
      accentTasks: '#B2A4ED',
      accentFinance: '#F09B6A',
      accentWellness: '#7CC0E6',
      accentDiary: '#EA8CA8',
      charts: ['#F09B6A', '#B2A4ED', '#72C4A8', '#7CC0E6', '#EA8CA8'],
      statusBar: '#14111D',
      navBg: '#191524',
    },
  },
  animals: {
    id: 'animals',
    name: 'Savanna Wild',
    category: 'animals',
    tagline: 'Sandstone & Terracotta',
    description: 'Golden-hour safari warmth pairing sunlit sandstone, sunset terracotta, and acacia olive.',
    mode: 'light',
    themeColor: '#F9F1E4',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Grounded horizon glide',
    swatches: ['#F9F1E4', '#A8421F', '#3A5E38', '#332519'],
    previewBg: 'linear-gradient(150deg, #F6DCC2 0%, #FAF2E5 55%, #E0E8D5 100%)',
    previewSurface: '#FFFBF4',
    previewAccent: '#A8421F',
    ambientDefault: 'dusk_crickets',
    spring: { stiffness: 300, damping: 28 },
    tokens: {
      bg: '#F9F1E4',
      surface: '#FFFBF4',
      surfaceAlt: '#EDE0CA',
      text: '#332519',
      textMuted: '#634D3A',
      border: 'rgba(168, 66, 31, 0.14)',
      primary: '#A8421F',
      primaryEnd: '#BA5826',
      primaryForeground: '#FFFFFF',
      danger: '#9E2A22',
      accentHabits: '#3A5E38',
      accentTasks: '#A8421F',
      accentFinance: '#946212',
      accentWellness: '#2A676C',
      accentDiary: '#9B3F39',
      charts: ['#A8421F', '#3A5E38', '#946212', '#2A676C', '#9B3F39'],
      statusBar: '#F9F1E4',
      navBg: '#FAF2E5',
    },
  },
  farm: {
    id: 'farm',
    name: 'Sunny Farm',
    category: 'animals',
    tagline: 'Wheat Gold & Barn Red',
    description: 'Fresh countryside morning with golden hay cream, warm barn crimson, and pasture green.',
    mode: 'light',
    themeColor: '#FBF7ED',
    fontSummary: 'Fraunces + Inter',
    motionSummary: 'Relaxed meadow drift',
    swatches: ['#FBF7ED', '#A33325', '#3A6B39', '#2E2618'],
    previewBg: 'linear-gradient(150deg, #F9EBC4 0%, #FBF7EC 54%, #DCEBD4 100%)',
    previewSurface: '#FFFDF6',
    previewAccent: '#A33325',
    ambientDefault: 'country_morning',
    spring: { stiffness: 290, damping: 26 },
    tokens: {
      bg: '#FBF7ED',
      surface: '#FFFDF6',
      surfaceAlt: '#F0E6CB',
      text: '#2E2618',
      textMuted: '#5F5239',
      border: 'rgba(163, 51, 37, 0.13)',
      primary: '#A33325',
      primaryEnd: '#B84A27',
      primaryForeground: '#FFFFFF',
      danger: '#9E251E',
      accentHabits: '#3A6B39',
      accentTasks: '#A33325',
      accentFinance: '#926111',
      accentWellness: '#2A677A',
      accentDiary: '#9B4250',
      charts: ['#A33325', '#3A6B39', '#926111', '#2A677A', '#9B4250'],
      statusBar: '#FBF7ED',
      navBg: '#FBF7EC',
    },
  },

  // ---------------- SPACE & HORIZON ----------------
  space: {
    id: 'space',
    name: 'Deep Space',
    category: 'cosmos',
    tagline: 'Cosmic Void & Nebula',
    description: 'Infinite starfield canvas with ringed planetary horizon, nebula violet, and starlight cyan.',
    mode: 'dark',
    themeColor: '#04050B',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Weightless orbital drift',
    swatches: ['#04050B', '#38BDF8', '#A78BFA', '#FCD34D'],
    previewBg: 'radial-gradient(ellipse at 70% 25%, #2D1B5E 0%, #090C1C 52%, #03040A 100%)',
    previewSurface: '#0D1122',
    previewAccent: '#38BDF8',
    ambientDefault: 'ambient_pad',
    spring: { stiffness: 250, damping: 28 },
    tokens: {
      bg: '#04050B',
      surface: '#0D1122',
      surfaceAlt: '#192142',
      text: '#F4F8FF',
      textMuted: '#9CB0D4',
      border: 'rgba(56, 189, 248, 0.17)',
      primary: '#38BDF8',
      primaryEnd: '#A78BFA',
      primaryForeground: '#04050B',
      danger: '#FB7185',
      accentHabits: '#34D399',
      accentTasks: '#A78BFA',
      accentFinance: '#FCD34D',
      accentWellness: '#38BDF8',
      accentDiary: '#E879F9',
      charts: ['#38BDF8', '#A78BFA', '#34D399', '#FCD34D', '#E879F9'],
      statusBar: '#04050B',
      navBg: '#080B18',
    },
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    category: 'cosmos',
    tagline: 'Crimson Armor & Cobalt',
    description: 'Original kinetic sentinel palette pairing bold crimson, cobalt pulse, and crisp machined edges.',
    mode: 'dark',
    themeColor: '#0C1018',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Kinetic pulse snap',
    swatches: ['#0C1018', '#F2555A', '#38BDF8', '#F8FAFC'],
    previewBg: 'linear-gradient(135deg, #2D0E13 0%, #0D111A 52%, #0B253A 100%)',
    previewSurface: '#121824',
    previewAccent: '#F2555A',
    ambientDefault: 'cinematic_pulse',
    spring: { stiffness: 500, damping: 30 },
    tokens: {
      bg: '#0C1018',
      surface: '#121824',
      surfaceAlt: '#222C42',
      text: '#F8FAFC',
      textMuted: '#9EB1CA',
      border: 'rgba(56, 189, 248, 0.17)',
      primary: '#F2555A',
      primaryEnd: '#38BDF8',
      primaryForeground: '#0C1018',
      danger: '#FF6B6B',
      accentHabits: '#38BDF8',
      accentTasks: '#F2555A',
      accentFinance: '#F5C542',
      accentWellness: '#22D3EE',
      accentDiary: '#FB7185',
      charts: ['#F2555A', '#38BDF8', '#F5C542', '#22D3EE', '#FB7185'],
      statusBar: '#0C1018',
      navBg: '#0F141F',
    },
  },
  nocturne: {
    id: 'nocturne',
    name: 'Nocturne',
    category: 'cosmos',
    tagline: 'Midnight Noir & Gold',
    description: 'Rain-slicked midnight skyline with charcoal glass, slate blue, and luminous beacon gold.',
    mode: 'dark',
    themeColor: '#090C11',
    fontSummary: 'Plus Jakarta + Mono',
    motionSummary: 'Stealth precision glide',
    swatches: ['#090C11', '#F5C518', '#7AA4C4', '#EEF1F6'],
    previewBg: 'linear-gradient(145deg, #161C26 0%, #090C10 58%, #2E2710 100%)',
    previewSurface: '#11151D',
    previewAccent: '#F5C518',
    ambientDefault: 'rainy_city_thunder',
    spring: { stiffness: 440, damping: 34 },
    tokens: {
      bg: '#090C11',
      surface: '#11151D',
      surfaceAlt: '#1F2634',
      text: '#EEF1F6',
      textMuted: '#9BA8BD',
      border: 'rgba(245, 197, 24, 0.17)',
      primary: '#F5C518',
      primaryEnd: '#FFD954',
      primaryForeground: '#090C11',
      danger: '#F87171',
      accentHabits: '#70B5D6',
      accentTasks: '#F5C518',
      accentFinance: '#F5B018',
      accentWellness: '#84A8C7',
      accentDiary: '#E0B284',
      charts: ['#F5C518', '#70B5D6', '#84A8C7', '#E0B284', '#F87171'],
      statusBar: '#090C11',
      navBg: '#0D1118',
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
  THEMES.vanguard,
  THEMES.nocturne,
];

export function resolveThemeWorld(val: unknown): ThemeWorld | null {
  if (typeof val !== 'string') return null;
  const normalized = LEGACY_THEME_ALIASES[val] ?? val;
  return normalized in THEMES ? (normalized as ThemeWorld) : null;
}

export function isValidThemeWorld(val: unknown): val is ThemeWorld {
  return resolveThemeWorld(val) !== null;
}

export function readThemeWorldFromPrefs(prefs: unknown): ThemeWorld | null {
  if (!prefs || typeof prefs !== 'object') return null;
  const raw = (prefs as Record<string, unknown>)[THEME_PREF_KEY];
  return resolveThemeWorld(raw);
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
    const resolved = resolveThemeWorld(raw);
    if (resolved) {
      if (raw !== resolved) localStorage.setItem(THEME_STORAGE_KEY, resolved);
      return resolved;
    }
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

/** Applies `data-world`, `data-tod`, Tailwind `.dark` class, and native Android status/nav bar color */
export function applyThemeWorldToDom(world: ThemeWorld, tod: TimeOfDay = getTimeOfDay()) {
  if (typeof document === 'undefined') return;
  const resolved = resolveThemeWorld(world) ?? 'observatory';
  const theme = THEMES[resolved];
  const root = document.documentElement;
  root.dataset.world = resolved;
  root.dataset.tod = tod;
  root.dataset.mode = theme.mode;
  // Clear pre-mount inline background so CSS transitions work smoothly across switches
  root.style.backgroundColor = '';
  const isDark = theme.mode === 'dark';
  root.classList.toggle('dark', isDark);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme.tokens.statusBar);
  }

  updateWebFaviconForTheme(resolved);
  syncAndroidAppIconForTheme(resolved);

  const native = (
    window as unknown as {
      MyDyncNative?: { setSystemBarColor?: (hex: string, isLight: boolean) => void };
    }
  ).MyDyncNative;
  native?.setSystemBarColor?.(theme.tokens.statusBar, !isDark);
}
