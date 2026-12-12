import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../utils/cn'

type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'gold' | 'glass'
type Size = 'sm' | 'md' | 'lg'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children: ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 dark:bg-primary-500 dark:hover:bg-primary-400 dark:active:bg-primary-500',
  outline:
    'border border-gray-300 bg-white text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-edge dark:bg-surface-2 dark:text-gray-100 dark:hover:border-gray-500 dark:hover:bg-surface-3',
  ghost:
    'text-gray-600 hover:bg-gray-900/6 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/8 dark:hover:text-gray-100',
  /** The one main action on a page title */
  gold: 'bg-gold text-gold-ink hover:bg-[#ffd06a] active:bg-gold',
  /** Other actions on a page title */
  glass: 'bg-white/14 text-white hover:bg-white/24',
  danger:
    'border border-red-600/35 text-red-600 hover:bg-red-600 hover:text-white dark:border-red-400/40 dark:text-red-300 dark:hover:bg-red-500 dark:hover:text-white',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-[13px] gap-1.5',
  md: 'h-11 px-4.5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export default function Button({ variant = 'primary', size = 'md', className, children, ...rest }: Props) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
