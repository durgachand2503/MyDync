import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Moon, Palette, Pause, Play, Sun, Volume2, VolumeX, X } from 'lucide-react';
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
import { MiniHomePreview } from '@/components/settings/MiniHomePreview';
import { HeroCharacter } from '@/components/scene/HeroCharacters';
import { MyDyncLogo } from '@/components/ui/MyDyncLogo';
import { cn } from '@/lib/utils';

const SHOWCASE_IDS: ThemeWorld[] = ['cars', 'sakura', 'space'];

const ACCENT_OPTIONS = [
  { key: 'default', label: 'Theme default', swatch: null },
  { key: 'indigo', label: 'Indigo', swatch: '#6366F1' },
  { key: 'emerald', label: 'Emerald', swatch: '#10B981' },
  { key: 'sky', label: 'Sky', swatch: '#0EA5E9' },
  { key: 'amber', label: 'Amber', swatch: '#D97706' },
  { key: 'rose', label: 'Rose', swatch: '#E11D48' },
  { key: 'violet', label: 'Violet', swatch: '#7C3AED' },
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
  const [previewWorld, setPreviewWorld] = useState<ThemeWorld | null>(null);

  const displayedWorldId = previewWorld ?? themeWorld;
  const activeWorld = THEMES[themeWorld];
  const displayedWorld = THEMES[displayedWorldId];

  // Revert any unsaved preview when navigating away from Themes settings
  useEffect(() => {
    return () => {
      applyThemeWorldToDom(useUIStore.getState().themeWorld);
    };
  }, []);

  // Filter by category and pin the currently active theme at the top
  const visibleThemes = useMemo(() => {
    const filtered =
      category === 'all' ? THEME_LIST : THEME_LIST.filter((t) => t.category === category);
    return [...filtered].sort((a, b) => {
      if (a.id === themeWorld) return -1;
      if (b.id === themeWorld) return 1;
      return 0;
    });
  }, [category, themeWorld]);

  const effectiveAmbient: AmbientKind =
    ambientOverride !== 'auto' && isValidAmbientKind(ambientOverride)
      ? ambientOverride
      : activeWorld.ambientDefault;

  const handlePreviewWorld = (world: ThemeWorld) => {
    if (world === themeWorld) {
      setPreviewWorld(null);
      applyThemeWorldToDom(themeWorld);
      return;
    }
    setPreviewWorld(world);
    applyThemeWorldToDom(world);
  };

  const handleCancelPreview = () => {
    setPreviewWorld(null);
    applyThemeWorldToDom(themeWorld);
  };

  const handleApplyPreview = async () => {
    if (!previewWorld) return;
    const target = previewWorld;
    setThemeWorld(target);
    setAmbientOverride('auto');
    // Reset accent override so every theme strictly applies its own palette
    delete document.documentElement.dataset.accent;
    onPickAccent('default');
    // Respect user's mute choice across theme changes
    applyThemeWorldToDom(target);
    setPreviewWorld(null);
    if (settings) {
      const nextPrefs = withAmbientPref(
        withThemeWorldPref(settings.notification_prefs, target),
        'auto',
      );
      await putAndQueue('user_settings', {
        ...settings,
        notification_prefs: nextPrefs,
      });
    }
    const meta = THEMES[target];
    pushToast({
      kind: 'theme',
      durationMs: 2000,
      title: `Theme: ${meta.name}`,
      description: ambiencePlaying
        ? `Sound: ${AMBIENT_LABELS[meta.ambientDefault]}`
        : 'Sound muted',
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
          ? `Ambient matched to ${activeWorld.name} (${AMBIENT_LABELS[activeWorld.ambientDefault]})`
          : `Ambient sound set to ${AMBIENT_LABELS[value as AmbientKind] ?? value}`,
      variant: 'success',
    });
  };

  const normalizedAccent = accent === 'theme' || !accent ? 'default' : accent;

  return (
    <div className={cn('space-y-5', previewWorld && 'pb-20 sm:pb-16')}>
      {/* 0. Featured Animated Showcase: Supercars, Sakura & Deep Space */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">
              Featured Animated Showcase
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Tap any character to react live. Preview and apply Supercars, Sakura, or Deep Space before the remaining 16 themes roll out.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1 text-[11px] font-semibold">
            3 of 19 live
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {SHOWCASE_IDS.map((id) => {
            const w = THEMES[id];
            const isActive = themeWorld === w.id;
            const isPreviewing = previewWorld === w.id;
            const soundLabel = AMBIENT_LABELS[w.ambientDefault];
            return (
              <div
                key={`showcase-${w.id}`}
                className={cn(
                  'overflow-hidden rounded-[22px] border flex flex-col transition-all bg-[var(--surface)]',
                  isPreviewing
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/40'
                    : isActive
                      ? 'border-[var(--primary)]/70 ring-1 ring-[var(--primary)]/25'
                      : 'border-[var(--border)] hover:border-[var(--border-strong)]',
                )}
              >
                {/* Header row (icon + name + badge) ABOVE scene so animated characters never overlap text */}
                <div
                  className="relative flex flex-col overflow-hidden"
                  style={{ background: w.previewBg }}
                >
                  <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-1 z-10">
                    <div className="flex items-center gap-2 min-w-0">
                      <MyDyncLogo size={32} worldOverride={w.id} showGlow={false} />
                      <div className="leading-tight min-w-0">
                        <p className="text-sm font-bold text-white drop-shadow-sm">{w.name}</p>
                        <p className="text-[10px] text-white/75">{w.tagline}</p>
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 border"
                      style={
                        isPreviewing || isActive
                          ? {
                              backgroundColor: w.tokens.primary,
                              color: w.tokens.primaryForeground,
                              borderColor: 'transparent',
                            }
                          : {
                              backgroundColor: 'rgba(0,0,0,0.45)',
                              color: '#FFFFFF',
                              borderColor: 'rgba(255,255,255,0.2)',
                            }
                      }
                    >
                      {isPreviewing ? 'Preview' : isActive ? 'Active' : 'Dark'}
                    </span>
                  </div>
                  <div className="h-[138px] w-full flex items-center justify-center overflow-hidden px-4 pb-2">
                    <HeroCharacter
                      world={w.id}
                      mood={isPreviewing ? 'celebrate' : 'idle'}
                      size="preview"
                      onTap={() => handlePreviewWorld(w.id)}
                      className="w-[168px] h-[118px]"
                    />
                  </div>
                </div>

                {/* Metadata + Sound Preview + Preview/Apply button */}
                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                      <Volume2 className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
                      {soundLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSelectAmbient(w.ambientDefault)}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--text)] hover:border-[var(--primary)] cursor-pointer whitespace-nowrap"
                    >
                      Play sound
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isPreviewing || isActive ? 'primary' : 'secondary'}
                      className="flex-1"
                      onClick={() => handlePreviewWorld(w.id)}
                    >
                      {isActive && !previewWorld ? 'Active theme' : isPreviewing ? 'Previewing' : 'Preview theme'}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 1. Theme Studio (above Ambient Sound Studio, active theme pinned on top) */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Palette className="h-4.5 w-4.5 text-[var(--primary)]" />
              Theme Studio
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Tap any theme to preview it live across MyDync, then choose Apply or Cancel.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/75 px-3 py-1 text-[11px] font-semibold text-[var(--text)]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: displayedWorld.tokens.primary }}
            />
            {previewWorld ? `Preview: ${displayedWorld.name}` : `Active: ${activeWorld.name}`}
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
                  'shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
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

        {/* Mini Home Screen preview cards — active theme pinned first, NO truncated names */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {visibleThemes.map((w) => {
            const isActive = themeWorld === w.id;
            const isPreviewing = previewWorld === w.id;
            return (
              <motion.button
                key={w.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handlePreviewWorld(w.id)}
                aria-pressed={isPreviewing || isActive}
                className={cn(
                  'group text-left overflow-hidden rounded-[18px] border transition-all cursor-pointer flex flex-col bg-[var(--surface)]',
                  isPreviewing
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/40 shadow-[0_12px_28px_-14px_color-mix(in_srgb,var(--primary)_60%,transparent)]'
                    : isActive
                      ? 'border-[var(--primary)]/70 ring-1 ring-[var(--primary)]/25'
                      : 'border-[var(--border)] hover:border-[var(--border-strong)]',
                )}
              >
                <div className="relative w-full">
                  <MiniHomePreview theme={w} />
                  <span
                    className={cn(
                      'absolute top-2 right-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold backdrop-blur-md border',
                      isPreviewing || isActive
                        ? 'border-transparent'
                        : w.mode === 'light'
                          ? 'bg-white/85 text-slate-800 border-black/10'
                          : 'bg-black/55 text-white border-white/15',
                    )}
                    style={
                      isPreviewing || isActive
                        ? {
                            backgroundColor: w.tokens.primary,
                            color: w.tokens.primaryForeground,
                          }
                        : undefined
                    }
                  >
                    {isPreviewing ? (
                      'Preview'
                    ) : isActive ? (
                      <>
                        <Check className="h-3 w-3" /> Active
                      </>
                    ) : w.mode === 'light' ? (
                      <>
                        <Sun className="h-2.5 w-2.5" /> Light
                      </>
                    ) : (
                      <>
                        <Moon className="h-2.5 w-2.5" /> Dark
                      </>
                    )}
                  </span>
                </div>

                {/* Un-truncated full theme name + palette & sound metadata */}
                <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-bold leading-snug text-[var(--text)]">
                        {w.name}
                      </p>
                    </div>
                    <p className="text-[11px] leading-snug text-[var(--text-muted)]">
                      {w.tagline}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 pt-1 text-[10px]">
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      {w.tokens.charts.slice(0, 3).map((hex) => (
                        <span
                          key={`${w.id}-${hex}`}
                          className="h-2.5 w-2.5 rounded-full border border-black/10 dark:border-white/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)]">
                      <Volume2 className="h-2.5 w-2.5 shrink-0 text-[var(--primary)]" />
                      <span>{AMBIENT_LABELS[w.ambientDefault]}</span>
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </Card>

      {/* 2. Ambient Sound Studio (below Theme Studio) */}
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5">
          <button
            type="button"
            onClick={() => void handleSelectAmbient('auto')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer self-start',
              ambientOverride === 'auto'
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]',
            )}
          >
            {ambientOverride === 'auto' && <Check className="h-3.5 w-3.5 text-[var(--primary)]" />}
            Auto-match {activeWorld.name} ({AMBIENT_LABELS[activeWorld.ambientDefault]})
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

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
          {AMBIENT_OPTIONS.map((opt) => {
            const selected =
              ambientOverride === opt.id ||
              (ambientOverride === 'auto' && opt.id === activeWorld.ambientDefault);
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
                  <span className="text-xs font-bold">{opt.label}</span>
                  {selected && (
                    <span className="h-2 w-2 rounded-full bg-[var(--primary)] shrink-0" />
                  )}
                </div>
                <span className="text-[10px] text-[var(--text-muted)] leading-snug">
                  {opt.description}
                </span>
              </motion.button>
            );
          })}
        </div>
      </Card>

      {/* 3. Universal Accent Override — follows whichever theme is active */}
      <Card className="p-5 sm:p-6 space-y-3">
        <div>
          <h3 className="text-sm font-bold">Accent override</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Fine-tune highlights inside <span className="font-semibold text-[var(--text)]">{displayedWorld.name}</span> — automatically balanced for {displayedWorld.mode} mode contrast.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_OPTIONS.map((opt) => {
            const selected = normalizedAccent === opt.key;
            const dotColor = opt.swatch ?? displayedWorld.tokens.primary;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onPickAccent(opt.key)}
                aria-pressed={selected}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  selected
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-alt)]',
                )}
              >
                <span
                  className="h-3 w-3 rounded-full shrink-0 border border-black/10 dark:border-white/20"
                  style={{ backgroundColor: dotColor }}
                />
                {opt.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Floating Preview Confirmation Bar (Apply / Cancel) */}
      <AnimatePresence>
        {previewWorld && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ backgroundColor: 'var(--nav-bg)' }}
            className="fixed inset-x-3 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-auto bottom-[calc(82px+env(safe-area-inset-bottom))] md:bottom-6 z-50 flex items-center justify-between gap-3 rounded-full border border-[var(--border-strong)] px-4 py-2.5 shadow-[var(--shadow-popover)]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: displayedWorld.tokens.primary }}
              />
              <div className="min-w-0 leading-tight">
                <p className="text-xs font-bold text-[var(--text)] whitespace-nowrap">
                  {displayedWorld.name}
                </p>
                <p className="text-[10px] text-[var(--text-muted)] capitalize whitespace-nowrap">
                  {displayedWorld.mode} preview
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button size="sm" variant="ghost" onClick={handleCancelPreview}>
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
              <Button size="sm" variant="primary" onClick={() => void handleApplyPreview()}>
                <Check className="h-3.5 w-3.5" />
                Apply
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
