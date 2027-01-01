import { motion } from 'framer-motion';
import { Check, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useUIStore } from '@/app/store';
import { useUserData } from '@/app/useUserData';
import { putAndQueue } from '@/db/actions';
import {
  AMBIENT_LABELS,
  AMBIENT_OPTIONS,
  isValidAmbientKind,
  THEMES,
  withAmbientPref,
  type AmbientKind,
} from '@/features/themes';
import { Button, Card } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export function SoundsSettingsTab() {
  const {
    themeWorld,
    ambientOverride,
    setAmbientOverride,
    ambientVolume,
    setAmbientVolume,
    ambiencePlaying,
    setAmbiencePlaying,
    pushToast,
  } = useUIStore();
  const { settings } = useUserData();
  const activeWorld = THEMES[themeWorld];

  const effectiveAmbient: AmbientKind =
    ambientOverride !== 'auto' && isValidAmbientKind(ambientOverride)
      ? ambientOverride
      : activeWorld.ambientDefault;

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
          : value === 'off'
            ? 'Ambient sound muted'
            : `Ambient sound set to ${AMBIENT_LABELS[value as AmbientKind] ?? value}`,
      variant: 'success',
    });
  };

  return (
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
            'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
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
                'rounded-[14px] border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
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
  );
}
