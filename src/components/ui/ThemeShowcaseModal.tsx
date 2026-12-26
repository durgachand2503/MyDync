import { motion } from 'framer-motion';
import { Check, Moon, Sparkles, Sun } from 'lucide-react';
import { useUIStore } from '@/store';
import { useUserData } from '@/app/useUserData';
import { putAndQueue } from '@/db/actions';
import {
  THEME_LIST,
  applyThemeWorldToDom,
  withThemeWorldPref,
  type ThemeWorld,
} from '@/themes/themes';
import { Modal } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export function ThemeShowcaseModal() {
  const open = useUIStore((s) => s.themeShowcaseOpen);
  const setOpen = useUIStore((s) => s.setThemeShowcaseOpen);
  const themeWorld = useUIStore((s) => s.themeWorld);
  const setThemeWorld = useUIStore((s) => s.setThemeWorld);
  const pushToast = useUIStore((s) => s.pushToast);
  const { settings } = useUserData();

  const selectWorld = async (world: ThemeWorld) => {
    setThemeWorld(world);
    applyThemeWorldToDom(world);
    if (settings) {
      await putAndQueue('user_settings', {
        ...settings,
        notification_prefs: withThemeWorldPref(settings.notification_prefs, world),
      });
    }
    pushToast({
      title: `Switched to ${THEME_LIST.find((t) => t.id === world)?.name ?? world}`,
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
      description="Six bespoke worlds — three daylight and three dark, each with unique typography, surfaces, parallax scenes, and motion feel."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
        {THEME_LIST.map((t, idx) => {
          const active = themeWorld === t.id;
          return (
            <motion.button
              key={t.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.04 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => void selectWorld(t.id)}
              className={cn(
                'w-full text-left overflow-hidden rounded-[20px] border transition-all cursor-pointer flex flex-col',
                active
                  ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/28 shadow-[0_12px_30px_-14px_color-mix(in_srgb,var(--primary)_55%,transparent)]'
                  : 'border-[var(--border)] hover:border-[var(--border-strong)]',
              )}
            >
              {/* Miniature world scene preview */}
              <div
                className="relative h-24 w-full px-4 py-3 flex items-end justify-between overflow-hidden"
                style={{ background: t.previewBg }}
              >
                {/* Decorative miniature glass card */}
                <div
                  className="rounded-[12px] px-3 py-1.5 text-xs font-bold shadow-sm backdrop-blur-md border border-white/20"
                  style={{
                    backgroundColor: t.previewSurface,
                    color: t.mode === 'light' ? '#1E293B' : '#F8FAFC',
                  }}
                >
                  {t.name}
                </div>

                {/* Palette swatches */}
                <div className="flex items-center gap-1.5">
                  {t.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-4.5 w-4.5 rounded-full border border-white/40 shadow-xs"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                {/* Top right mode / active badge */}
                <span
                  className={cn(
                    'absolute top-2.5 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md',
                    active
                      ? 'text-white shadow-xs'
                      : t.mode === 'light'
                        ? 'bg-white/75 text-slate-700'
                        : 'bg-black/35 text-white/85',
                  )}
                  style={active ? { backgroundColor: t.previewAccent } : undefined}
                >
                  {active ? (
                    <>
                      <Check className="h-3 w-3" /> Active
                    </>
                  ) : t.mode === 'light' ? (
                    <>
                      <Sun className="h-3 w-3" /> Daylight
                    </>
                  ) : (
                    <>
                      <Moon className="h-3 w-3" /> Dark
                    </>
                  )}
                </span>
              </div>

              {/* Meta description */}
              <div className="p-3.5 bg-[var(--surface)] flex-1 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-sm font-bold leading-snug">{t.tagline}</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed mt-1">
                    {t.description}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-medium text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5">
                    <Sparkles className="h-2.5 w-2.5 text-[var(--primary)]" />
                    {t.fontSummary}
                  </span>
                  <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5">
                    {t.motionSummary}
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </Modal>
  );
}
