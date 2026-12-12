import type { ReactNode } from 'react'
import { cn } from '../utils/cn'

type Tone = 'primary' | 'green' | 'amber' | 'red' | 'gray' | 'purple'

const tones: Record<Tone, string> = {
  primary: 'bg-primary-50 text-primary-700 dark:bg-primary-400/15 dark:text-primary-200',
  green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300',
  red: 'bg-red-50 text-red-600 dark:bg-red-400/15 dark:text-red-300',
  gray: 'bg-gray-100 text-gray-600 dark:bg-white/8 dark:text-gray-400',
  purple: 'bg-purple-50 text-purple-600 dark:bg-purple-400/15 dark:text-purple-300',
}

interface Props {
  tone?: Tone
  /** Status: a dot before the label */
  dot?: boolean
  children: ReactNode
  className?: string
  title?: string
}

export default function Chip({ tone = 'gray', dot = false, children, className, title }: Props) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
