import { useUIStore } from '@/app/store';
import { THEMES } from '@/features/themes';
import { ThemeCharacter } from './ThemeCharacter';

/**
 * Subtle page-wide animated character companion & atmospheric accent rendered behind
 * every page (Tasks, Habits, Finance, Wellness, Diary, Calendar, Insights, Settings)
 * so the selected theme feels alive across the entire website without hurting readability.
 */
export function ThemeBackdrop() {
  const themeWorld = useUIStore((s) => s.themeWorld);
  const meta = THEMES[themeWorld];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Living corner companion across all pages (responsive on phone & desktop) */}
      <div
        className="md:hidden absolute bottom-[88px] right-2 transition-opacity duration-500"
        style={{ opacity: meta.mode === 'light' ? 0.14 : 0.14 }}
      >
        <ThemeCharacter world={themeWorld} size={86} />
      </div>
      <div
        className="hidden md:block absolute bottom-4 right-5 transition-opacity duration-500"
        style={{ opacity: meta.mode === 'light' ? 0.22 : 0.2 }}
      >
        <ThemeCharacter world={themeWorld} size={136} />
      </div>

      {/* Top-edge accent ribbon for kinetic themes */}
      {(themeWorld === 'f1' || themeWorld === 'vanguard' || themeWorld === 'bikes') && (
        <div
          className="absolute top-0 inset-x-0 h-[3px] opacity-85"
          style={{ backgroundImage: 'var(--grad-primary)' }}
        />
      )}

      {/* Subtle golden horizon glow for Nocturne */}
      {themeWorld === 'nocturne' && (
        <div
          className="absolute top-[-12%] left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full opacity-[0.08] blur-3xl"
          style={{ backgroundColor: '#F5C518' }}
        />
      )}
    </div>
  );
}
