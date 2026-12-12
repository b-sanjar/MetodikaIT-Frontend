import type { CSSProperties } from 'react'
import type { Rank } from '../utils/gamification'
import RankGem from './RankGem'

/** A student's rank (unvon), earned with points. */
export default function RankBadge({ rank }: { rank: Rank }) {
  const [light, base, dark] = rank.gem
  return (
    <span
      className="rank-badge inline-flex items-center gap-1.5 rounded-lg py-1 pr-3 pl-1.5 text-[13px] font-bold whitespace-nowrap"
      style={{ '--light': light, '--glow': base, '--deep': dark } as CSSProperties}
    >
      <RankGem rank={rank} size={24} /> {rank.name}
    </span>
  )
}
