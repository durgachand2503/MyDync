import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Moon, Sun, Volume2 } from 'lucide-react';
import { useUIStore } from '@/store';
import { useUserData } from '@/app/useUserData';
import { putAndQueue } from '@/db/actions';
import { AMBIENT_LABELS } from '@/lib/ambientAudio';
import {
  THEME_CATEGORIES,
  THEME_LIST,
  applyThemeWorldToDom,
  withAmbientPref,
  withThemeWorldPref,
  type ThemeCategory,
  type ThemeWorld,
} from '@/themes/themes';
import { Modal } from '@/components/ui/primitives';
import { ThemeCharacter } from '@/components/scene/ThemeCharacter';
import { cn } from '@/lib/utils';

export function ThemeShowcaseModal() {
  const open = useUIStore((s) => s.themeShowcaseOpen);
  const setOpen = useUIStore((s) => s.setThemeShowcaseOpen);
  const themeWorld = useUIStore((s) => s.themeWorld);
  const setThemeWorld = useUIStore((s) => s.setThemeWorld);
  const setAmbientOverride = useUIStore((s) => s.setAmbientOverride);
  const setAmbiencePlaying = useUIStore((s) => s.setAmbiencePlaying);
  const pushToast = useUIStore((s) => s.pushToast);
  const { settings } = useUserData();
  const [category, setCategory] = useState<ThemeCategory>('all');

  const visibleThemes =
    category === 'all' ? THEME_LIST : THEME_LIST.filter((t) => t.category === category);

  const selectWorld = async (world: ThemeWorld) => {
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
    const meta = THEME_LIST.find((t) => t.id === world);
    pushToast({
      title: meta ? `${meta.emoji} ${meta.name} · ♪ ${AMBIENT_LABELS[meta.ambientDefault]}` : world,
      variant: 'success',
    });
    setOpen(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      size="lg"
      title="Choose your MyDync world"
      description="19 complete themes — transform colors, typography, logo, parallax scenes, and cards across every page."
    >
      <div className="space-y-4">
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
                  'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer border',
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

        {/* Theme grid — compact 2-column cards on phone, 2-col on tablet/modal */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 max-h-[58dvh] overflow-y-auto pr-0.5 sm:pr-1">
          {visibleThemes.map((t, idx) => {
            const active = themeWorld === t.id;
            return (
              <motion.button
                key={t.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.2) }}
                whileTap={{ scale: 0.98 }}
                onClick={() => void selectWorld(t.id)}
                className={cn(
                  'w-full text-left overflow-hidden rounded-[16px] sm:rounded-[18px] border transition-all cursor-pointer flex flex-col',
                  active
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/28'
                    : 'border-[var(--border)] hover:border-[var(--border-strong)]',
                )}
              >
                <div
                  className="relative h-[82px] sm:h-24 w-full px-2.5 sm:px-3.5 py-2 sm:py-2.5 flex items-end justify-between overflow-hidden"
                  style={{ background: t.previewBg }}
                >
                  <div className="flex flex-col items-start gap-1 sm:gap-1.5 z-10 min-w-0">
                    <div
                      className="inline-flex items-center gap-1 rounded-[9px] px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold shadow-sm backdrop-blur-md border border-white/20 max-w-full"
                      style={{
                        backgroundColor: t.previewSurface,
                        color: t.mode === 'light' ? '#1E293B' : '#F8FAFC',
                      }}
                    >
                      <span className="shrink-0">{t.emoji}</span>
                      <span className="truncate">{t.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {t.swatches.slice(0, 3).map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-white/40"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="z-10 shrink-0 -mr-1 sm:pr-1">
                    <ThemeCharacter world={t.id} size={40} className="sm:hidden" />
                    <ThemeCharacter world={t.id} size={56} className="hidden sm:inline-flex" />
                  </div>
                  <span
                    className={cn(
                      'absolute top-1.5 sm:top-2 right-1.5 sm:right-2.5 inline-flex items-center gap-0.5 sm:gap-1 rounded-full px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold backdrop-blur-md',
                      active
                        ? 'text-white'
                        : t.mode === 'light'
                          ? 'bg-white/75 text-slate-700'
                          : 'bg-black/35 text-white/85',
                    )}
                    style={active ? { backgroundColor: t.previewAccent } : undefined}
                  >
                    {active ? (
                      <>
                        <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Active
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
                <div className="p-2.5 sm:p-3 bg-[var(--surface)] space-y-0.5 sm:space-y-1 flex-1">
                  <p className="text-[11px] sm:text-xs font-bold line-clamp-1">{t.tagline}</p>
                  <p className="hidden sm:block text-[11px] text-[var(--text-muted)] line-clamp-1">{t.description}</p>
                  <p className="text-[10px] font-medium text-[var(--primary)]/90 inline-flex items-center gap-1 pt-0.5 max-w-full">
                    <Volume2 className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{AMBIENT_LABELS[t.ambientDefault]}</span>
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
