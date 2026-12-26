export type ThemeWorld = 'sanctuary' | 'observatory' | 'atelier' | 'solstice' | 'sakura' | 'nordic';
export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export interface ThemeDefinition {
  id: ThemeWorld;
  name: string;
  tagline: string;
  description: string;
  mode: 'light' | 'dark';
  fontSummary: string;
  motionSummary: string;
  swatches: [string, string, string, string];
  previewBg: string;
  previewSurface: string;
  previewAccent: string;
  ambientDefault: 'rain' | 'brown' | 'hum';
  spring: { stiffness: number; damping: number };
}

export const THEME_STORAGE_KEY = 'mydync-theme-world';

export const THEMES: Record<ThemeWorld, ThemeDefinition> = {
  sanctuary: {
    id: 'sanctuary',
    name: 'Sanctuary',
    tagline: 'Living Editorial & Time-Reactive',
    description:
      'Warm daylight paper, botanical sage & terracotta accents, expressive serif headings, and nature scenes that drift with the time of day.',
    mode: 'light',
    fontSummary: 'Fraunces Serif + Inter',
    motionSummary: 'Slow parallax drift & organic bloom',
    swatches: ['#F6F2EA', '#5B7B65', '#C96F4A', '#3D4B43'],
    previewBg: 'linear-gradient(150deg, #E8F0E5 0%, #F7EFE2 55%, #F2DFCE 100%)',
    previewSurface: 'rgba(255, 252, 246, 0.92)',
    previewAccent: '#4E725B',
    ambientDefault: 'rain',
    spring: { stiffness: 260, damping: 28 },
  },
  observatory: {
    id: 'observatory',
    name: 'Observatory',
    tagline: 'OLED Night Telemetry',
    description:
      'Quiet midnight cockpit crafted for focus, sleep, and deep review—hairline cool-slate borders, aurora sky, and luminous telemetry rings.',
    mode: 'dark',
    fontSummary: 'Plus Jakarta + JetBrains Mono',
    motionSummary: 'Optical focus sweep & breathing halo',
    swatches: ['#07070B', '#818CF8', '#22D3EE', '#A78BFA'],
    previewBg: 'radial-gradient(ellipse at 30% 10%, #1E1B4B 0%, #090A12 65%, #050508 100%)',
    previewSurface: 'rgba(18, 20, 30, 0.85)',
    previewAccent: '#818CF8',
    ambientDefault: 'brown',
    spring: { stiffness: 380, damping: 32 },
  },
  atelier: {
    id: 'atelier',
    name: 'Atelier',
    tagline: 'Tactile Swiss Bento & Brass Glass',
    description:
      'Physical studio-desk warmth with espresso smoked glass, ochre-brass highlights, architectural grid rules, and snappy detent springs.',
    mode: 'dark',
    fontSummary: 'Plus Jakarta Display + Mono',
    motionSummary: 'Snappy mechanical detent springs',
    swatches: ['#14110E', '#D9A05B', '#B85D3B', '#EAE2D6'],
    previewBg: 'linear-gradient(145deg, #1E1914 0%, #120F0C 55%, #241B14 100%)',
    previewSurface: 'rgba(32, 27, 22, 0.84)',
    previewAccent: '#D9A05B',
    ambientDefault: 'hum',
    spring: { stiffness: 520, damping: 30 },
  },
  solstice: {
    id: 'solstice',
    name: 'Solstice',
    tagline: 'Coastal Ceramic & Sunlit Glass',
    description:
      'Crisp Mediterranean porcelain, Aegean cerulean & warm apricot coral accents, sky-lit frosted cards, and calm ocean-horizon parallax.',
    mode: 'light',
    fontSummary: 'Fraunces Display + JetBrains Mono',
    motionSummary: 'Buoyant glass glide & sea shimmer',
    swatches: ['#F2F6FA', '#0D6E96', '#DF7555', '#214054'],
    previewBg: 'linear-gradient(155deg, #CDE8F2 0%, #F4F8FB 52%, #FCE4D8 100%)',
    previewSurface: 'rgba(255, 255, 255, 0.92)',
    previewAccent: '#0D6E96',
    ambientDefault: 'rain',
    spring: { stiffness: 320, damping: 28 },
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    tagline: 'Twilight Plum & Rose Quartz',
    description:
      'Serene evening plum-obsidian glasshouse illuminated with rose-quartz and lavender mist, drifting twilight petals, and silky spring curves.',
    mode: 'dark',
    fontSummary: 'Fraunces Serif + JetBrains Mono',
    motionSummary: 'Silky twilight settle & petal drift',
    swatches: ['#120D18', '#EE7FB0', '#B592FF', '#F8EEF4'],
    previewBg: 'radial-gradient(ellipse at 25% 12%, #3D1F40 0%, #160F1E 58%, #0E0A13 100%)',
    previewSurface: 'rgba(31, 22, 40, 0.85)',
    previewAccent: '#EE7FB0',
    ambientDefault: 'hum',
    spring: { stiffness: 290, damping: 26 },
  },
  nordic: {
    id: 'nordic',
    name: 'Nordic',
    tagline: 'Alpine Frost & Pine Slate',
    description:
      'Quiet Scandinavian daylight with crisp birch-white surfaces, deep pine-slate accents, muted amber warmth, and minimalist mountain parallax.',
    mode: 'light',
    fontSummary: 'Plus Jakarta + JetBrains Mono',
    motionSummary: 'Crisp glacier glide & hairline settle',
    swatches: ['#F4F6F6', '#1F4B4F', '#C97B42', '#526B70'],
    previewBg: 'linear-gradient(155deg, #DCE7E8 0%, #F4F6F6 54%, #EAE4DC 100%)',
    previewSurface: 'rgba(255, 255, 255, 0.94)',
    previewAccent: '#1F4B4F',
    ambientDefault: 'rain',
    spring: { stiffness: 400, damping: 34 },
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEMES.sanctuary,
  THEMES.solstice,
  THEMES.nordic,
  THEMES.observatory,
  THEMES.atelier,
  THEMES.sakura,
];

export function isValidThemeWorld(val: unknown): val is ThemeWorld {
  return (
    val === 'sanctuary' ||
    val === 'observatory' ||
    val === 'atelier' ||
    val === 'solstice' ||
    val === 'sakura' ||
    val === 'nordic'
  );
}

export const THEME_PREF_KEY = '__themeWorld';

export function readThemeWorldFromPrefs(prefs: unknown): ThemeWorld | null {
  if (!prefs || typeof prefs !== 'object') return null;
  const raw = (prefs as Record<string, unknown>)[THEME_PREF_KEY];
  return isValidThemeWorld(raw) ? raw : null;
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
    const colorMap: Record<ThemeWorld, string> = {
      sanctuary: '#F6F2EA',
      solstice: '#F2F6FA',
      nordic: '#F4F6F6',
      observatory: '#07070A',
      atelier: '#14110E',
      sakura: '#120D18',
    };
    metaTheme.setAttribute('content', colorMap[world]);
  }
}
