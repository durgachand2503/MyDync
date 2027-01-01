import { THEMES, resolveThemeWorld, type ThemeWorld } from './themes';

/**
 * Unique, theme-matched SVG app icons for ALL 18 MyDync themes.
 * Used for dynamic web favicons, in-app header logos, and theme previews.
 */
export function buildThemeIconSvg(world: ThemeWorld): string {
  const key = resolveThemeWorld(world) ?? 'observatory';
  const t = THEMES[key].tokens;

  let innerMark: string;
  let bgStart = THEMES[key].mode === 'light' ? t.surface : t.bg;
  let bgEnd = t.primary;
  let ringColor = t.primaryEnd;

  switch (key) {
    case 'sakura':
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
      break;
    case 'space':
      bgStart = '#090E26';
      bgEnd = '#312E81';
      ringColor = '#38BDF8';
      innerMark = `
        <circle cx="32" cy="32" r="12" fill="#38BDF8"/>
        <ellipse cx="32" cy="32" rx="22" ry="7" transform="rotate(-22 32 32)" fill="none" stroke="#FCD34D" stroke-width="3.2"/>
        <circle cx="49" cy="18" r="2.8" fill="#FFFFFF"/>
      `;
      break;
    case 'sanctuary':
      bgStart = '#2F4D3A';
      bgEnd = '#3F634C';
      ringColor = '#E7EFE7';
      innerMark = `<path d="M32 49 C18 41 18 22 32 14 C46 22 46 41 32 49 Z" fill="#F6F2EA" fill-opacity="0.92"/><path d="M32 48 V20 M32 32 L24 26 M32 38 L40 31" stroke="#3F634C" stroke-width="2.6" stroke-linecap="round"/>`;
      break;
    case 'solstice':
      bgStart = '#0E7490';
      bgEnd = '#0891B2';
      ringColor = '#A5F3FC';
      innerMark = `<circle cx="32" cy="26" r="9" fill="#FDE68A"/><path d="M12 38 Q22 31 32 38 T52 38 M15 46 Q23 40 32 46 T49 46" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>`;
      break;
    case 'nordic':
      bgStart = '#1F4E5F';
      bgEnd = '#2B6777';
      ringColor = '#CBE4DE';
      innerMark = `<polygon points="14,44 28,20 42,44" fill="#F8FAFC"/><polygon points="28,44 40,26 52,44" fill="#CBD5E1"/>`;
      break;
    case 'observatory':
      bgStart = '#121329';
      bgEnd = '#4F46E5';
      ringColor = '#38BDF8';
      innerMark = `<ellipse cx="32" cy="32" rx="19" ry="8" transform="rotate(-24 32 32)" fill="none" stroke="#38BDF8" stroke-width="3"/><circle cx="32" cy="32" r="7" fill="#E0E7FF"/>`;
      break;
    case 'atelier':
      bgStart = '#241C14';
      bgEnd = '#8C6229';
      ringColor = '#F5D08A';
      innerMark = `<circle cx="32" cy="32" r="14" fill="none" stroke="#F5D08A" stroke-width="4.5" stroke-dasharray="6 4"/><circle cx="32" cy="32" r="6" fill="#FDE68A"/>`;
      break;
    case 'f1':
      bgStart = '#14161A';
      bgEnd = '#B91C1C';
      ringColor = '#FF453A';
      innerMark = `<path d="M14 44 L26 20 H36 L24 44 Z M32 44 L44 20 H52 L40 44 Z" fill="#FFFFFF"/>`;
      break;
    case 'bikes':
      bgStart = '#101818';
      bgEnd = '#365314';
      ringColor = '#9AE600';
      innerMark = `<circle cx="20" cy="40" r="8" fill="none" stroke="#9AE600" stroke-width="3"/><circle cx="44" cy="40" r="8" fill="none" stroke="#9AE600" stroke-width="3"/><path d="M20 40 L31 25 H41 L44 40" fill="none" stroke="#F8FAFC" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    case 'flowers':
      bgStart = '#9D174D';
      bgEnd = '#DB2777';
      ringColor = '#FBCFE8';
      innerMark = `<circle cx="32" cy="21" r="7" fill="#FCE7F3"/><circle cx="32" cy="43" r="7" fill="#FCE7F3"/><circle cx="21" cy="32" r="7" fill="#FBCFE8"/><circle cx="43" cy="32" r="7" fill="#FBCFE8"/><circle cx="32" cy="32" r="6" fill="#FDE047"/>`;
      break;
    case 'garden':
      bgStart = '#1E4D36';
      bgEnd = '#2B6E4C';
      ringColor = '#FDE68A';
      innerMark = `<ellipse cx="32" cy="34" rx="14" ry="10" fill="#FBBF24"/><rect x="26" y="25" width="4" height="18" rx="2" fill="#1E293B"/><rect x="34" y="25" width="4" height="18" rx="2" fill="#1E293B"/>`;
      break;
    case 'panda':
      bgStart = '#1F2933';
      bgEnd = '#3E8F60';
      ringColor = '#E2ECE3';
      innerMark = `<circle cx="22" cy="21" r="5" fill="#1F2933"/><circle cx="42" cy="21" r="5" fill="#1F2933"/><circle cx="32" cy="34" r="14" fill="#FFFFFF"/><circle cx="26" cy="33" r="3.6" fill="#1F2933"/><circle cx="38" cy="33" r="3.6" fill="#1F2933"/><circle cx="32" cy="38" r="2.2" fill="#1F2933"/>`;
      break;
    case 'dogs':
      bgStart = '#92400E';
      bgEnd = '#D97706';
      ringColor = '#FDE68A';
      innerMark = `<ellipse cx="32" cy="39" rx="10" ry="8" fill="#FFFBEB"/><circle cx="20" cy="27" r="4.5" fill="#FFFBEB"/><circle cx="28" cy="21" r="4.5" fill="#FFFBEB"/><circle cx="37" cy="21" r="4.5" fill="#FFFBEB"/><circle cx="45" cy="27" r="4.5" fill="#FFFBEB"/>`;
      break;
    case 'cats':
      bgStart = '#1B152A';
      bgEnd = '#4C2A4A';
      ringColor = '#F09B6A';
      innerMark = `<polygon points="18,28 18,16 28,24" fill="#F09B6A"/><polygon points="46,28 46,16 36,24" fill="#F09B6A"/><circle cx="32" cy="35" r="13" fill="#2A223B"/><circle cx="27" cy="34" r="2.8" fill="#FBBF24"/><circle cx="37" cy="34" r="2.8" fill="#FBBF24"/>`;
      break;
    case 'animals':
      bgStart = '#78350F';
      bgEnd = '#C2410C';
      ringColor = '#FCD34D';
      innerMark = `<circle cx="32" cy="32" r="15" fill="#D97706"/><circle cx="32" cy="33" r="10" fill="#FDE68A"/><circle cx="28" cy="32" r="2" fill="#451A03"/><circle cx="36" cy="32" r="2" fill="#451A03"/>`;
      break;
    case 'farm':
      bgStart = '#7F1D1D';
      bgEnd = '#B84232';
      ringColor = '#FDE68A';
      innerMark = `<circle cx="32" cy="22" r="8" fill="#FDE68A"/><polygon points="14,34 32,22 50,34" fill="#FFFFFF"/><rect x="19" y="34" width="26" height="15" rx="2" fill="#FEF3C7"/>`;
      break;
    case 'vanguard':
      bgStart = '#1F0C12';
      bgEnd = '#0B243A';
      ringColor = '#38BDF8';
      innerMark = `<polygon points="32,14 48,23 45,42 32,50 19,42 16,23" fill="none" stroke="#F2555A" stroke-width="3.2"/><polygon points="32,23 40,32 32,41 24,32" fill="#38BDF8"/>`;
      break;
    case 'nocturne':
      bgStart = '#090C11';
      bgEnd = '#1E2534';
      ringColor = '#F5C518';
      innerMark = `<polygon points="32,18 46,32 32,46 18,32" fill="#F5C518"/><polygon points="32,26 38,32 32,38 26,32" fill="#090C11"/>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#g)"/>
    <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="${ringColor}" stroke-opacity="0.4" stroke-width="1.5"/>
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
  native?.setAppIcon?.(key);
}
