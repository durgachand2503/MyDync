import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Moon, Sun, Volume2, X } from 'lucide-react';
import { useUIStore } from '@/app/store';
import { useUserData } from '@/app/useUserData';
import { putAndQueue } from '@/db/actions';
import { AMBIENT_LABELS } from '@/features/themes';
import {
  THEME_CATEGORIES,
  THEME_LIST,
  THEMES,
  applyThemeWorldToDom,
  withAmbientPref,
  withThemeWorldPref,
  type ThemeCategory,
  type ThemeWorld,
} from '@/features/themes';
import { Button, Modal } from '@/components/ui/primitives';
import { MiniHomePreview } from '@/features/themes';
import { cn } from '@/lib/utils';

export function ThemeShowcaseModal() {
  const open = useUIStore((s) => s.themeShowcaseOpen);
  const setOpen = useUIStore((s) => s.setThemeShowcaseOpen);
  const themeWorld = useUIStore((s) => s.themeWorld);
  const setThemeWorld = useUIStore((s) => s.setThemeWorld);
  const setAmbientOverride = useUIStore((s) => s.setAmbientOverride);
  const ambiencePlaying = useUIStore((s) => s.ambiencePlaying);
  const pushToast = useUIStore((s) => s.pushToast);
  const { settings } = useUserData();
  const [category, setCategory] = useState<ThemeCategory>('all');
  const [previewWorld, setPreviewWorld] = useState<ThemeWorld | null>(null);

  // Revert unsaved preview when modal closes
  useEffect(() => {
    if (!open && previewWorld) {
      setPreviewWorld(null);
      applyThemeWorldToDom(themeWorld);
    }
  }, [open, previewWorld, themeWorld]);

  const visibleThemes = useMemo(() => {
    const filtered =
      category === 'all' ? THEME_LIST : THEME_LIST.filter((t) => t.category === category);
    return [...filtered].sort((a, b) => {
      if (a.id === themeWorld) return -1;
      if (b.id === themeWorld) return 1;
      return 0;
    });
  }, [category, themeWorld]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPreviewWorld(null);
      applyThemeWorldToDom(themeWorld);
    }
    setOpen(nextOpen);
  };

  const handlePreview = (world: ThemeWorld) => {
    if (world === themeWorld) {
      setPreviewWorld(null);
      applyThemeWorldToDom(themeWorld);
      return;
    }
    setPreviewWorld(world);
    applyThemeWorldToDom(world);
  };

  const handleCancel = () => {
    setPreviewWorld(null);
    applyThemeWorldToDom(themeWorld);
    setOpen(false);
  };

  const handleApply = async () => {
    const target = previewWorld ?? themeWorld;
    setThemeWorld(target);
    setAmbientOverride('auto');
    // Reset accent override so every theme strictly uses its own palette
    delete document.documentElement.dataset.accent;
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
    setOpen(false);
  };

  const displayedMeta = THEMES[previewWorld ?? themeWorld];

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      size="lg"
      title="Theme Studio"
      description="Tap any theme to preview it live across MyDync, then choose Apply or Cancel."
    >
      <div className="space-y-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {THEME_CATEGORIES.map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer border',
                  active
                    ? 'border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text-muted)] hover:text-[var(--text)]',
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 max-h-[52dvh] overflow-y-auto pr-1">
          {visibleThemes.map((t) => {
            const isActive = themeWorld === t.id;
            const isPreviewing = previewWorld === t.id;
            return (
              <motion.button
                key={t.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => handlePreview(t.id)}
                className={cn(
                  'w-full text-left overflow-hidden rounded-[16px] border transition-all cursor-pointer flex flex-col bg-[var(--surface)]',
                  isPreviewing
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/38'
                    : isActive
                      ? 'border-[var(--primary)]/70 ring-1 ring-[var(--primary)]/25'
                      : 'border-[var(--border)] hover:border-[var(--border-strong)]',
                )}
              >
                <div className="relative w-full">
                  <MiniHomePreview theme={t} animateCharacter={isActive || isPreviewing} />
                  <span
                    className={cn(
                      'absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold backdrop-blur-md border shadow-xs z-20',
                      isPreviewing || isActive
                        ? 'border-transparent'
                        : t.mode === 'light'
                          ? 'bg-white/95 text-slate-900 border-slate-900/15'
                          : 'bg-black/70 text-white border-white/20',
                    )}
                    style={
                      isPreviewing || isActive
                        ? {
                            backgroundColor: t.tokens.primary,
                            color: t.tokens.primaryForeground,
                          }
                        : undefined
                    }
                  >
                    {isPreviewing ? (
                      'Preview'
                    ) : isActive ? (
                      <>
                        <Check className="h-2.5 w-2.5" /> Active
                      </>
                    ) : t.mode === 'light' ? (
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
                <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[12.5px] font-bold leading-snug text-[var(--text)]">
                      {t.name}
                    </p>
                    <p className="text-[10.5px] leading-snug text-[var(--text-muted)]">
                      {t.tagline}
                    </p>
                  </div>
                  <p className="text-[10px] font-medium text-[var(--text-muted)] inline-flex items-center gap-1 pt-0.5">
                    <Volume2 className="h-2.5 w-2.5 shrink-0 text-[var(--primary)]" />
                    <span>{AMBIENT_LABELS[t.ambientDefault]}</span>
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Modal Apply / Cancel Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] min-w-0">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: displayedMeta.tokens.primary }}
            />
            <span className="font-semibold text-[var(--text)]">{displayedMeta.name}</span>
            <span>·</span>
            <span className="capitalize">{displayedMeta.mode}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={handleCancel}>
              <X className="h-3.5 w-3.5" />
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={!previewWorld}
              onClick={() => void handleApply()}
            >
              <Check className="h-3.5 w-3.5" />
              Apply
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
