import { CircleAlert, ListChecks, LoaderCircle } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
} from 'react';
import { cn } from '../lib/cn';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
};

// Every control is at least 44px tall: Apple's minimum touch target.
export function Button({
  variant = 'primary',
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition-colors disabled:opacity-60',
        variant === 'primary' &&
          'bg-accent text-accent-fg hover:bg-accent-hover',
        variant === 'secondary' &&
          'bg-surface-2 text-fg hover:bg-border',
        variant === 'ghost' && 'text-accent hover:bg-accent-soft',
        variant === 'danger' && 'bg-danger text-white hover:opacity-90',
        className,
      )}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-fg',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Input({
  className,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      {...props}
      // 16px text stops iOS Safari from zooming in on focus.
      className={cn(
        'min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none focus-visible:outline-none focus:ring-3 focus:ring-accent-soft aria-[invalid=true]:border-danger',
        className,
      )}
    />
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-[15px] text-danger"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="grid place-items-center p-8 text-muted">
      <LoaderCircle className="size-6 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 text-lg font-bold tracking-tight',
        className,
      )}
    >
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-fg shadow-xs">
        <ListChecks className="size-5" aria-hidden />
      </span>
      Maventa
    </span>
  );
}
