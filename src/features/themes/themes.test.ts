import { describe, expect, it } from 'vitest';
import {
  AMBIENT_OPTIONS,
  THEME_CATEGORIES,
  THEME_LIST,
  THEMES,
  buildThemeIconSvg,
  readThemeWorldFromPrefs,
  resolveAmbientKind,
  resolveThemeWorld,
  updateWebFaviconForTheme,
} from '@/features/themes';

describe('Theme catalog (18 themes)', () => {
  it('contains exactly 18 themes and labels the All category as All (18)', () => {
    expect(THEME_LIST).toHaveLength(18);
    expect(Object.keys(THEMES)).toHaveLength(18);
    const allCat = THEME_CATEGORIES.find((c) => c.key === 'all');
    expect(allCat?.label).toBe('All (18)');
  });

  it('excludes the removed cars theme from the active catalog', () => {
    const ids = THEME_LIST.map((t) => t.id as string);
    expect(ids).not.toContain('cars');
    expect('cars' in THEMES).toBe(false);
  });

  it('migrates legacy saved cars preferences cleanly to Formula 1 (f1)', () => {
    expect(resolveThemeWorld('cars')).toBe('f1');
    expect(readThemeWorldFromPrefs({ __themeWorld: 'cars' })).toBe('f1');
    expect(resolveThemeWorld('marvel')).toBe('vanguard');
    expect(resolveThemeWorld('dc')).toBe('nocturne');
  });

  it('pairs every theme with a valid active ambient option and drops night_synthwave', () => {
    const optionIds = AMBIENT_OPTIONS.map((o) => o.id as string);
    expect(optionIds).not.toContain('night_synthwave');
    expect(resolveAmbientKind('night_synthwave')).toBe('fast_synthwave');
    expect(resolveAmbientKind('lofi')).toBe('fast_synthwave');

    for (const theme of THEME_LIST) {
      expect(optionIds).toContain(theme.ambientDefault);
    }
  });

  it('builds a valid SVG in-app logo for all 18 themes', () => {
    for (const theme of THEME_LIST) {
      const svg = buildThemeIconSvg(theme.id);
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
    }
  });

  it('keeps the original app favicon instead of replacing it with a theme icon', () => {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = 'data:image/svg+xml,<svg/>';
    document.head.appendChild(link);
    updateWebFaviconForTheme('f1');
    expect(link.getAttribute('href')).toBe('/icons/favicon.svg');
    link.remove();
  });
});
