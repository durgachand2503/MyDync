import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Moon, Palette, Pause, Play, Sun, Volume2, VolumeX } from 'lucide-react';
import { useUIStore } from '@/store';
import { useUserData } from '@/app/useUserData';
import { putAndQueue } from '@/db/actions';
import {
  AMBIENT_LABELS,
  AMBIENT_OPTIONS,
  isValidAmbientKind,
  type AmbientKind,
} from '@/lib/ambientAudio';
import {
  THEME_CATEGORIES,
  THEME_LIST,
  THEMES,
  applyThemeWorldToDom,
  withAmbientPref,
  withThemeWorldPref,
  type ThemeCategory,
  type ThemeWorld,
} from '@/themes/themes';
import { Button, Card } from '@/components/ui/primitives';
import { ThemeCharacter } from '@/components/scene/ThemeCharacter';
import { cn } from '@/lib/utils';

const ACCENT_OPTIONS = [
  { key: 'indigo', label: 'Indigo', swatch: '#5B5BD6' },
  { key: 'emerald', label: 'Emerald', swatch: '#2FB67C' },
  { key: 'sky', label: 'Sky', swatch: '#3AA7E8' },
  { key: 'amber', label: 'Amber', swatch: '#D98218' },
  { key: 'rose', label: 'Rose', swatch: '#E5648B' },
  { key: 'violet', label: 'Violet', swatch: '#8E4EC6' },
];

export function ThemesSettingsTab({
  accent,
  onPickAccent,
}: {
  accent: string;
  onPickAccent: (key: string) => void;
}) {
  const {
    themeWorld,
    setThemeWorld,
    ambientOverride,
    setAmbientOverride,
    ambientVolume,
    setAmbientVolume,
    ambiencePlaying,
    setAmbiencePlaying,
    pushToast,
  } = useUIStore();
  const { settings } = useUserData();
  const [category, setCategory] = useState<ThemeCategory>('all');

  const currentWorld = THEMES[themeWorld];
  const visibleThemes =
    category === 'all' ? THEME_LIST : THEME_LIST.filter((t) => t.category === category);

  const effectiveAmbient: AmbientKind =
    ambientOverride !== 'auto' && isValidAmbientKind(ambientOverride)
      ? ambientOverride
      : currentWorld.ambientDefault;

  const handleSelectWorld = async (world: ThemeWorld) => {
    setThemeWorld(world);
    setAmbientOverride('auto');
    setAmbiencePlaying(true);
    applyThemeWorldToDom(world);
    if (settings) {
      const nextPrefs = withAmbientPref(
        withThemeWorldPref(settings.notification_prefs, world),
        'auto',
      );
      await putAndQueue('user_settings', {
        ...settings,
        notification_prefs: nextPrefs,
      });
    }
    const meta = THEMES[world];
    pushToast({
      title: `${meta.emoji} ${meta.name} · ♪ ${AMBIENT_LABELS[meta.ambientDefault]}`,
      variant: 'success',
    });
  };

  const handleSelectAmbient = async (value: string) => {
    setAmbientOverride(value);
    if (value === 'off') {
      setAmbiencePlaying(false);
    } else {
      setAmbiencePlaying(true);
    }
    if (settings) {
      await putAndQueue('user_settings', {
        ...settings,
        notification_prefs: withAmbientPref(settings.notification_prefs, value),
      });
    }
    pushToast({
      title:
        value === 'auto'
          ? `Ambient matched to ${currentWorld.name} (${AMBIENT_LABELS[currentWorld.ambientDefault]})`
          : `Ambient sound set to ${AMBIENT_LABELS[value as AmbientKind] ?? value}`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      {/* 1. Ambient Sound Studio — independent sound picker + volume + live preview */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Volume2 className="h-4.5 w-4.5 text-[var(--primary)]" />
              Ambient Sound Studio
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose any relaxing background sound independently — or let it match your active theme automatically.
            </p>
          </div>
          <Button
            size="sm"
            variant={ambiencePlaying ? 'primary' : 'secondary'}
            onClick={() => {
              if (effectiveAmbient === 'off') {
                void handleSelectAmbient('piano');
              } else {
                setAmbiencePlaying(!ambiencePlaying);
              }
            }}
          >
            {ambiencePlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {ambiencePlaying ? 'Stop sound' : 'Play preview'}
          </Button>
        </div>

        {/* Auto match + Volume row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
          <button
            type="button"
            onClick={() => void handleSelectAmbient('auto')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer self-start',
              ambientOverride === 'auto'
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]',
            )}
          >
            {ambientOverride === 'auto' && <Check className="h-3.5 w-3.5" />}
            Auto-match theme ({AMBIENT_LABELS[currentWorld.ambientDefault]})
          </button>

          <div className="flex items-center gap-2.5 min-w-[180px] sm:w-[230px]">
            <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
            <input
              type="range"
              aria-label="Ambient volume"
              min={0.04}
              max={0.55}
              step={0.02}
              value={ambientVolume}
              onChange={(e) => setAmbientVolume(Number(e.target.value))}
              className="flex-1 accent-[var(--primary)]"
            />
            <span className="text-[11px] font-num text-[var(--text-muted)] w-8 text-right">
              {Math.round((ambientVolume / 0.55) * 100)}%
            </span>
          </div>
        </div>

        {/* All 14 soundscapes grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
          {AMBIENT_OPTIONS.map((opt) => {
            const selected =
              ambientOverride === opt.id ||
              (ambientOverride === 'auto' && opt.id === currentWorld.ambientDefault);
            return (
              <motion.button
                key={opt.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => void handleSelectAmbient(opt.id)}
                className={cn(
                  'rounded-[14px] border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1',
                  selected
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/35 hover:border-[var(--border-strong)] hover:bg-[var(--surface-alt)]/65',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold truncate">{opt.label}</span>
                  {selected && (
                    <span className="h-2 w-2 rounded-full bg-[var(--primary)] shrink-0" />
                  )}
                </div>
                <span className="text-[10px] text-[var(--text-muted)] line-clamp-1">
                  {opt.description}
                </span>
              </motion.button>
            );
          })}
        </div>
      </Card>

      {/* 2. 19-Theme World Studio with category filters */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Palette className="h-4.5 w-4.5 text-[var(--primary)]" />
              Theme Studio
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              19 full-site worlds — transforms colors, cards, typography, logo, parallax banner, and backdrop motif on every page.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-3 py-1 text-[11px] font-semibold text-[var(--text)]">
            <span>{currentWorld.emoji}</span>
            {currentWorld.name}
          </span>
        </div>

        {/* Category filter pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {THEME_CATEGORIES.map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)]',
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Theme cards grid */}
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3.5">
          {visibleThemes.map((w) => {
            const active = themeWorld === w.id;
            return (
              <motion.button
                key={w.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => void handleSelectWorld(w.id)}
                aria-pressed={active}
                className={cn(
                  'group text-left overflow-hidden rounded-[16px] sm:rounded-[20px] border transition-all cursor-pointer flex flex-col',
                  active
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/28 shadow-[0_12px_28px_-14px_color-mix(in_srgb,var(--primary)_55%,transparent)]'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)]',
                )}
              >
                <div
                  className="relative h-[82px] sm:h-24 px-2.5 sm:px-3.5 py-2 sm:py-2.5 flex items-end justify-between overflow-hidden"
                  style={{ background: w.previewBg }}
                >
                  <div className="flex flex-col items-start gap-1 sm:gap-1.5 z-10 min-w-0">
                    <span
                      className="inline-flex items-center gap-1 rounded-[9px] px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold shadow-sm backdrop-blur-md border border-white/20 max-w-full"
                      style={{
                        backgroundColor: w.previewSurface,
                        color: w.mode === 'light' ? '#1E293B' : '#F8FAFC',
                      }}
                    >
                      <span className="shrink-0">{w.emoji}</span>
                      <span className="truncate">{w.name}</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {w.swatches.slice(0, 3).map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-white/40 shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Live animated character preview right inside the theme card */}
                  <div className="z-10 shrink-0 -mr-1 sm:pr-1">
                    <ThemeCharacter world={w.id} size={40} className="sm:hidden" />
                    <ThemeCharacter world={w.id} size={58} className="hidden sm:inline-flex" />
                  </div>

                  <span
                    className={cn(
                      'absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold backdrop-blur-md',
                      active
                        ? 'text-white'
                        : w.mode === 'light'
                          ? 'bg-white/75 text-slate-700'
                          : 'bg-black/35 text-white/85',
                    )}
                    style={active ? { backgroundColor: w.previewAccent } : undefined}
                  >
                    {active ? (
                      <>
                        <Check className="h-3 w-3" /> Active
                      </>
                    ) : w.mode === 'light' ? (
                      <>
                        <Sun className="h-3 w-3" /> Light
                      </>
                    ) : (
                      <>
                        <Moon className="h-3 w-3" /> Dark
                      </>
                    )}
                  </span>
                </div>

                <div className="p-2.5 sm:p-3 bg-[var(--surface)] space-y-0.5 sm:space-y-1 flex-1">
                  <p className="text-[11px] sm:text-xs font-bold line-clamp-1">{w.tagline}</p>
                  <p className="hidden sm:block text-[11px] text-[var(--text-muted)] line-clamp-1">
                    {w.description}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-0.5 sm:pt-1 text-[10px]">
                    <span className="hidden sm:inline text-[var(--text-muted)]/85 truncate">{w.fontSummary}</span>
                    <span className="font-semibold text-[var(--primary)] truncate">
                      ♪ {AMBIENT_LABELS[w.ambientDefault]}
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </Card>

      {/* 3. Accent override (Observatory) */}
      <Card className="p-5 sm:p-6 space-y-3">
        <div>
          <h3 className="text-sm font-bold">Accent override (Observatory)</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Fine-tune the primary highlight hue when using Observatory.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_OPTIONS.map((opt) => {
            const selected = accent === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onPickAccent(opt.key)}
                aria-pressed={selected}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  selected
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-alt)]',
                )}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: opt.swatch }} />
                {opt.label}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
