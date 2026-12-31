import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 btn-radius min-h-[44px] sm:min-h-[40px] active:scale-[0.97] cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'grad-eased-primary text-[var(--primary-foreground)] shadow-tinted-primary hover:brightness-105',
        secondary:
          'bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)] hover:bg-[color-mix(in_srgb,var(--surface-alt)_75%,var(--text)_10%)]',
        outline:
          'border border-[var(--border-strong)] bg-transparent text-[var(--text)] hover:bg-[var(--surface-alt)]',
        ghost:
          'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]',
        danger:
          'bg-[var(--danger)] text-[var(--danger-foreground,#ffffff)] shadow-[0_6px_18px_-6px_color-mix(in_srgb,var(--danger)_45%,transparent)] hover:brightness-105',
      },
      size: {
        sm: 'px-3.5 text-xs min-h-[36px] sm:min-h-[34px] rounded-[12px]',
        md: 'px-4 text-sm',
        lg: 'px-6 text-base min-h-[48px] rounded-[16px]',
        icon: 'h-11 w-11 sm:h-10 sm:w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = 'text', autoComplete, autoCorrect, autoCapitalize, spellCheck, ...props }, ref) => {
  const isTextLike =
    type === 'text' || type === 'search' || type === 'textarea' || type === undefined;
  return (
    <input
      ref={ref}
      type={type}
      autoComplete={autoComplete ?? (isTextLike ? 'on' : undefined)}
      autoCorrect={autoCorrect ?? (isTextLike ? 'on' : undefined)}
      autoCapitalize={autoCapitalize ?? (isTextLike ? 'sentences' : undefined)}
      spellCheck={spellCheck ?? (isTextLike ? true : undefined)}
      className={cn(
        'flex h-11 w-full rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-alt)]/55 px-3.5 text-base sm:text-sm leading-normal text-[var(--text)] caret-[var(--primary)] placeholder:text-[var(--text-muted)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:border-transparent focus-visible:bg-[var(--surface)] disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, autoComplete = 'on', autoCorrect = 'on', autoCapitalize = 'sentences', spellCheck = true, ...props }, ref) => (
  <textarea
    ref={ref}
    autoComplete={autoComplete}
    autoCorrect={autoCorrect}
    autoCapitalize={autoCapitalize}
    spellCheck={spellCheck}
    className={cn(
      'flex min-h-[108px] w-full rounded-[16px] border border-[var(--border-strong)] bg-[var(--surface-alt)]/55 px-4 py-3 text-base sm:text-[15px] leading-[1.7] text-[var(--text)] caret-[var(--primary)] placeholder:text-[var(--text-muted)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:border-transparent focus-visible:bg-[var(--surface)] disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-11 w-full rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-alt)]/80 px-3 text-sm text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('card-surface p-6', className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-[14px] bg-[var(--surface-alt)]',
        className,
      )}
    />
  );
}

export function Chip({
  className,
  active,
  accent,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  accent?: string;
}) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-150 min-h-[34px] active:scale-[0.96] cursor-pointer',
        active
          ? 'border-transparent text-white shadow-sm'
          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]',
        className,
      )}
      style={active ? { backgroundColor: accent ?? 'var(--primary)' } : undefined}
      {...props}
    />
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accent,
  className,
  layoutId,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  accent?: string;
  className?: string;
  layoutId?: string;
}) {
  const autoId = React.useId();
  const pillId = layoutId ?? `seg-pill-${autoId}`;

  return (
    <div
      role="tablist"
      className={cn(
        'isolate relative inline-flex rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-1 gap-0.5 backdrop-blur-lg',
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative z-10 rounded-[12px] px-2.5 sm:px-4 py-2 text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[36px] sm:min-h-[38px] cursor-pointer text-center',
              selected ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]',
            )}
            style={selected && accent ? { color: accent } : undefined}
          >
            {selected && (
              <motion.span
                layoutId={pillId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] shadow-sm"
              />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  size = 'md',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: 'md' | 'lg';
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[var(--backdrop,rgba(0,0,0,0.55))] backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            'fixed z-50 flex flex-col bg-[var(--glass-strong)] backdrop-blur-2xl border border-[var(--border-strong)] shadow-[var(--shadow-popover)] focus:outline-none',
            // Glassmorphic bottom sheet on phone, centered dialog on tablet+
            'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[28px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:rounded-[24px] md:p-6 overflow-y-auto',
            size === 'lg' ? 'md:max-w-[740px]' : 'md:max-w-[500px]',
          )}
        >
          {/* Sheet grab handle on phone */}
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)] md:hidden" />
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <DialogPrimitive.Title className="font-display text-lg font-bold text-[var(--text)]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-xs font-medium text-[var(--text-muted)] mb-1.5', className)}
      {...props}
    />
  );
}
