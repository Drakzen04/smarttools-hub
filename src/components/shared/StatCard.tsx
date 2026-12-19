import {cn} from '@/lib/utils';

/** Value + label stat tile used by the counting tools. */
export function StatCard({
  value,
  label,
  emphasis = false,
  className
}: {
  value: string | number;
  label: string;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border-subtle bg-card px-4 py-3.5 text-center',
        emphasis && 'border-primary-200 bg-primary-50 dark:border-primary-900 dark:bg-primary-900/30',
        className
      )}
    >
      <div
        className={cn(
          'text-2xl font-bold tabular-nums tracking-tight',
          emphasis && 'text-primary-600 dark:text-primary-400'
        )}
      >
        {value}
      </div>
      <div className="mt-0.5 text-xs font-medium text-muted">{label}</div>
    </div>
  );
}

/** Accessible progress bar with value read out to screen readers. */
export function ProgressBar({
  value,
  max = 100,
  label,
  danger = false,
  className
}: {
  value: number;
  max?: number;
  label?: string;
  danger?: boolean;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const over = value > max;
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-surface-hover', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-300',
          over || danger
            ? 'bg-red-500'
            : pct > 90
              ? 'bg-amber-500'
              : 'bg-primary-600 dark:bg-primary-500'
        )}
        style={{width: `${pct}%`}}
      />
    </div>
  );
}
