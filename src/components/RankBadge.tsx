import type { Rank } from '../utils/gamification'
import { cn } from '../utils/cn'

/** A student's rank (unvon), earned with points. */
export default function RankBadge({ rank, min = false }: { rank: Rank; min?: boolean }) {
  const Icon = rank.icon
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', rank.chip)}
    >
      <Icon size={13} aria-hidden /> {rank.name}
      {min && <span className="tabular-nums opacity-80">{rank.min}+</span>}
    </span>
  )
}
