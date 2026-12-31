import { THEMES, resolveThemeWorld, type ThemeWorld } from '@/themes/themes';

/**
 * Generates a unique, theme-matched SVG app icon (used for web favicon and in-app logo).
 * Supercars, Sakura, and Deep Space ship full signature icon crests; remaining themes
 * derive a crisp emblem crest from their shared tokens.
 */
export function buildThemeIconSvg(world: ThemeWorld): string {
  const key = resolveThemeWorld(world) ?? 'observatory';
  const t = THEMES[key].tokens;

  let innerMark = '';
  let bgStart = t.bg;
  let bgEnd = t.primary;
  let ringColor = t.primaryEnd;

  if (key === 'cars') {
    bgStart = '#141923';
    bgEnd = '#9A3412';
    ringColor = '#FFA552';
    innerMark = `
      <path d="M12 40 L20 26 C26 21 38 20 48 25 L54 34 L54 41 H12 Z" fill="#FF7A3D"/>
      <path d="M23 27 C29 23 37 23 44 27 L47 32 H20 Z" fill="#0F172A"/>
      <circle cx="22" cy="41" r="6" fill="#0C0F15" stroke="#F8FAFC" stroke-width="2.6"/>
      <circle cx="44" cy="41" r="6" fill="#0C0F15" stroke="#F8FAFC" stroke-width="2.6"/>
      <path d="M11 47 H53" stroke="#FFA552" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>
    `;
  } else if (key === 'sakura') {
    bgStart = '#23132C';
    bgEnd = '#8A3E70';
    ringColor = '#F7A7CB';
    innerMark = `
      <g transform="translate(32 32)">
        <ellipse cx="0" cy="-12" rx="6" ry="10" fill="#FCE7F1" transform="rotate(0)"/>
        <ellipse cx="0" cy="-12" rx="6" ry="10" fill="#F7A7CB" transform="rotate(72)"/>
        <ellipse cx="0" cy="-12" rx="6" ry="10" fill="#FCE7F1" transform="rotate(144)"/>
        <ellipse cx="0" cy="-12" rx="6" ry="10" fill="#F7A7CB" transform="rotate(216)"/>
        <ellipse cx="0" cy="-12" rx="6" ry="10" fill="#FCE7F1" transform="rotate(288)"/>
        <circle r="5.5" fill="#C4A3FF"/>
      </g>
    `;
  } else if (key === 'space') {
    bgStart = '#090E26';
    bgEnd = '#312E81';
    ringColor = '#38BDF8';
    innerMark = `
      <circle cx="32" cy="32" r="12" fill="#38BDF8"/>
      <circle cx="29" cy="29" r="5" fill="#E0F2FE" opacity="0.5"/>
      <ellipse cx="32" cy="32" rx="22" ry="7" transform="rotate(-22 32 32)" fill="none" stroke="#FCD34D" stroke-width="3.2"/>
      <circle cx="49" cy="18" r="2.8" fill="#FFFFFF"/>
      <circle cx="15" cy="46" r="2" fill="#A78BFA"/>
    `;
  } else {
    bgStart = THEMES[key].mode === 'light' ? t.surface : t.bg;
    bgEnd = t.primary;
    ringColor = t.primaryEnd;
    innerMark = `
      <path d="M21 20 H25.5 C32.5 20 35.5 25 35.5 32 C35.5 39 32.5 44 25.5 44 H21 V20 Z" stroke="#FFFFFF" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M44.5 23.2 C42 20.6 38.2 19.8 34.8 21.4 C30.5 23.5 29.2 28.4 30.8 33.4 C32.2 38 35.5 42.2 40.2 42.8 C42.8 43.1 44.8 42.1 46.2 40.6" stroke="${t.primaryEnd}" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="35.6" cy="18.2" r="2.8" fill="${t.primaryEnd}"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#g)"/>
    <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="${ringColor}" stroke-opacity="0.38" stroke-width="1.5"/>
    ${innerMark}
  </svg>`;
}

export function updateWebFaviconForTheme(world: ThemeWorld) {
  if (typeof document === 'undefined') return;
  const svg = buildThemeIconSvg(world);
  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = uri;
}

export function syncAndroidAppIconForTheme(world: ThemeWorld) {
  if (typeof window === 'undefined') return;
  const native = (
    window as unknown as {
      MyDyncNative?: { setAppIcon?: (iconKey: string) => void };
    }
  ).MyDyncNative;
  const key = resolveThemeWorld(world) ?? 'default';
  // Currently ships dedicated activity-aliases for Supercars, Sakura, and Deep Space
  const aliasKey = key === 'cars' || key === 'sakura' || key === 'space' ? key : 'default';
  native?.setAppIcon?.(aliasKey);
}
