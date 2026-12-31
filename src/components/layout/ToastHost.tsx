import { AnimatePresence, motion } from 'framer-motion';
import { Undo2, X } from 'lucide-react';
import { useUIStore, type ToastItem } from '@/app/store';
import { cn } from '@/lib/utils';

function ToastCard({
  t,
  onDismiss,
}: {
  t: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const durationSec = (t.durationMs ?? (t.onUndo ? 6000 : 3500)) / 1000;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
      className={cn(
        'pointer-events-auto relative overflow-hidden flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl px-4 py-2.5 shadow-[var(--shadow-popover)] text-sm',
        t.variant === 'danger' && 'border-[var(--danger)]/60',
      )}
    >
      <div className="min-w-0">
        <p className="font-semibold text-[var(--text)] truncate">{t.title}</p>
        {t.description && (
          <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{t.description}</p>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {t.onUndo && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              t.onUndo?.();
              onDismiss(t.id);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--primary)] hover:brightness-110 whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="h-3 w-3" />
            {t.undoLabel ?? 'Undo'}
          </motion.button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(t.id)}
          aria-label="Dismiss"
          className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Animated countdown bar */}
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: durationSec, ease: 'linear' }}
        style={{ transformOrigin: 'left center' }}
        className={cn(
          'absolute bottom-0 inset-x-0 h-[2px]',
          t.variant === 'danger'
            ? 'bg-[var(--danger)]'
            : t.kind === 'theme' || t.onUndo
              ? 'bg-[var(--primary)]'
              : 'bg-[var(--accent-habits)]',
        )}
      />
    </motion.div>
  );
}

export function ToastHost() {
  const { toasts, dismissToast } = useUIStore();
  const themeToast = toasts.find((t) => t.kind === 'theme');
  const generalToasts = toasts.filter((t) => t.kind !== 'theme');

  return (
    <>
      {/* Single theme toast positioned strictly above the center + button (2s auto-dismiss) */}
      <div
        aria-live="polite"
        className="fixed z-[66] bottom-[calc(86px+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-2.5rem)] max-w-[340px] pointer-events-none"
      >
        <AnimatePresence mode="wait">
          {themeToast && (
            <ToastCard key={themeToast.id} t={themeToast} onDismiss={dismissToast} />
          )}
        </AnimatePresence>
      </div>

      {/* General action/undo/error toasts (below header on mobile so they never collide with bottom dock or Preview bar) */}
      <div
        aria-live="polite"
        className="fixed z-[65] top-[calc(68px+env(safe-area-inset-top))] md:top-auto md:bottom-5 left-1/2 -translate-x-1/2 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-[410px] pointer-events-none"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {generalToasts.map((t) => (
            <ToastCard key={t.id} t={t} onDismiss={dismissToast} />
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
