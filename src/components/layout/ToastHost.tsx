import { X } from 'lucide-react';
import { useUIStore } from '@/store';
import { cn } from '@/lib/utils';

export function ToastHost() {
  const { toasts, dismissToast } = useUIStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed z-50 bottom-[84px] md:bottom-5 left-1/2 -translate-x-1/2 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-[400px] pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-popover)] text-sm',
            t.variant === 'danger' && 'border-[var(--danger)]',
          )}
        >
          <div className="min-w-0">
            <p className="font-medium truncate">{t.title}</p>
            {t.description && (
              <p className="text-xs text-[var(--text-muted)] truncate">{t.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {t.onUndo && (
              <button
                type="button"
                onClick={() => {
                  t.onUndo?.();
                  dismissToast(t.id);
                }}
                className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
              >
                {t.undoLabel ?? 'Undo'}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss"
              className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
