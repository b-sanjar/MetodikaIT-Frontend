import { initials } from '../utils/format'
import { cn } from '../utils/cn'

const PALETTE = [
  'bg-primary-100 text-primary-700 dark:bg-primary-400/20 dark:text-primary-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200',
  'bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-400/20 dark:text-rose-200',
  'bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200',
  'bg-stone-200 text-stone-800 dark:bg-stone-300/20 dark:text-stone-200',
]

interface Props {
  name: string
  photo?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizes = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-base',
  xl: 'h-24 w-24 text-2xl',
}

export default function Avatar({ name = '?', photo, size = 'md', className }: Props) {
  const safeName = (typeof name === 'string' ? name : '?').trim() || '?'
  const charCode = safeName.charCodeAt(0) || 65
  const hue = PALETTE[(charCode + safeName.length) % PALETTE.length] || PALETTE[0]
  if (photo) {
    return (
      <img
        src={photo}
        alt={safeName}
        className={cn(
          'shrink-0 rounded-full object-cover',
          sizes[size].split(' text-')[0],
          className,
        )}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        sizes[size],
        hue,
        className,
      )}
    >
      {initials(safeName)}
    </span>
  )
}
