import { create } from 'zustand';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
}

interface ConfirmState {
  open: boolean;
  options: ConfirmOptions | null;
  resolve: ((confirmed: boolean) => void) | null;
  ask: (options: ConfirmOptions) => Promise<boolean>;
  close: (result: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  open: false,
  options: null,
  resolve: null,
  ask: (options) =>
    new Promise<boolean>((resolve) => {
      // Cancel any previously pending confirmation cleanly
      const prev = get().resolve;
      if (prev) prev(false);
      set({ open: true, options, resolve });
    }),
  close: (result) => {
    const fn = get().resolve;
    set({ open: false, resolve: null });
    if (fn) fn(result);
  },
}));

/** Convenience helper so any component or handler can confirm before deleting. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().ask(options);
}

export function ConfirmDialog() {
  const { open, options, close } = useConfirmStore();
  const isDanger = (options?.variant ?? 'danger') === 'danger';

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close(false);
      }}
    >
      <AnimatePresence>
        {open && options && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-0 z-[70] bg-[var(--backdrop,rgba(0,0,0,0.55))] backdrop-blur-sm"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild>
              <motion.div
                role="alertdialog"
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="fixed z-[71] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-[420px] rounded-[24px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl p-5 sm:p-6 shadow-[var(--shadow-popover)] focus:outline-none"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={
                      isDanger
                        ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]'
                        : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]'
                    }
                  >
                    {isDanger ? (
                      <Trash2 className="h-4.5 w-4.5" />
                    ) : (
                      <AlertTriangle className="h-4.5 w-4.5" />
                    )}
                  </span>

                  <div className="flex-1 min-w-0">
                    <DialogPrimitive.Title className="font-display text-base font-bold tracking-tight text-[var(--text)] leading-snug">
                      {options.title}
                    </DialogPrimitive.Title>
                    {options.description && (
                      <DialogPrimitive.Description className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">
                        {options.description}
                      </DialogPrimitive.Description>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label="Cancel"
                    onClick={() => close(false)}
                    className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2.5 mt-6">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => close(false)}
                  >
                    {options.cancelLabel ?? 'Cancel'}
                  </Button>
                  <Button
                    variant={isDanger ? 'danger' : 'primary'}
                    size="sm"
                    autoFocus
                    onClick={() => close(true)}
                  >
                    {options.confirmLabel ?? (isDanger ? 'Delete' : 'Confirm')}
                  </Button>
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
