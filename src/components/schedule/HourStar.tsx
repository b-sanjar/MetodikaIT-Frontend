import type { Tone } from '../Card'
import { cn } from '../../utils/cn'

// From the warm morning to the cool afternoon, one colour for each of the eight hours.
const TONES: Tone[] = ['orange', 'pink', 'violet', 'lapis', 'sky', 'teal', 'green', 'gold']

/** The number of a lesson on an eight-pointed star; gold while that lesson is going on. */
export default function HourStar({ lesson, now, className }: { lesson: number; now: boolean; className?: string }) {
  return (
    <span className={cn('relative isolate flex h-11 w-11 shrink-0 items-center justify-center', `tone-${TONES[(lesson - 1) % TONES.length]}`, className)}>
      <svg viewBox="0 0 48 48" aria-hidden className={cn('hour-star absolute inset-0 -z-10', now && 'is-now')}>
        <rect x="8" y="8" width="32" height="32" rx="5" />
        <rect x="8" y="8" width="32" height="32" rx="5" transform="rotate(45 24 24)" />
      </svg>
      <span className={cn('font-display text-xl font-extrabold', now ? 'text-gold-ink' : 'text-white')}>{lesson}</span>
    </span>
  )
}
