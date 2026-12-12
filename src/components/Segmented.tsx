import { cn } from '../utils/cn'

interface Props<T extends string | number> {
  label: string
  value: T
  options: { value: T; label: string; short?: string }[]
  onChange: (value: T) => void
  className?: string
}

/** One choice out of a few: the quarter, the period, the view. */
export default function Segmented<T extends string | number>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex rounded-lg bg-white p-1 shadow-[inset_0_0_0_1px_var(--color-gray-200)] dark:bg-surface dark:shadow-[inset_0_0_0_1px_var(--color-edge)]', className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          aria-label={o.short ? o.label : undefined}
          className={cn(
            'h-9 flex-1 cursor-pointer rounded-md px-3 text-[13px] font-semibold whitespace-nowrap transition-colors',
            o.value === value
              ? 'bg-primary-600 text-white dark:bg-primary-500 dark:text-white'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/8 dark:hover:text-gray-100',
          )}
        >
          {o.short ? (
            <>
              <span className="sm:hidden">{o.short}</span>
              <span className="hidden sm:inline">{o.label}</span>
            </>
          ) : (
            o.label
          )}
        </button>
      ))}
    </div>
  )
}
