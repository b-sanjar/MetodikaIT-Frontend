import type { Rank } from '../utils/gamification'
import { facetColor, polar, toPoints } from '../utils/facets'
import { cn } from '../utils/cn'

interface Props {
  rank: Rank
  size?: number
  /** Light plays over the facets */
  alive?: boolean
  locked?: boolean
  className?: string
}

const C = 50
const GEM_SIDES = Array.from({ length: 8 }, (_, i) => i * 45)
const CAST = ['#6c6db5', '#423f8c', '#2a2668'] as const

// A brilliant seen from above: eight girdle facets, eight crown triangles between them and the table.
const FACETS = GEM_SIDES.flatMap((a) => [
  { points: toPoints([polar(C, 47, a - 22.5), polar(C, 47, a + 22.5), polar(C, 34, a)]), deg: a },
  { points: toPoints([polar(C, 47, a + 22.5), polar(C, 34, a), polar(C, 34, a + 45)]), deg: a + 22.5 + 25 },
  { points: toPoints([polar(C, 34, a), polar(C, 34, a + 45), polar(C, 25, a + 22.5)]), deg: a + 22.5 + 180 },
  { points: toPoints([polar(C, 34, a), polar(C, 25, a - 22.5), polar(C, 25, a + 22.5)]), deg: a - 15 },
])
const TABLE = toPoints(GEM_SIDES.map((a) => polar(C, 25, a + 22.5)))

/** A student's rank as a cut gem in the colour of the rank. */
export default function RankGem({ rank, size = 28, alive, locked, className }: Props) {
  const shades = locked ? CAST : rank.gem
  const Icon = rank.icon
  return (
    <span className={cn('relative block shrink-0', className)} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 100 100" className="block h-full w-full overflow-visible">
        {FACETS.map((f, i) => {
          const fill = facetColor(shades, f.deg)
          return <polygon key={i} points={f.points} fill={fill} stroke={fill} strokeWidth=".6" />
        })}
        <polygon points={TABLE} fill={shades[1]} />
        <path d="M27 40 40 27h20L36 73l-9-13Z" fill="#fff" opacity={locked ? 0.06 : 0.28} />
        <Icon x={33} y={34.5} width={34} height={34} color={shades[2]} strokeWidth={2.6} />
        <Icon x={33} y={33} width={34} height={34} color={locked ? '#b4b2ec' : '#fff'} fill={locked ? 'none' : 'rgb(255 255 255 / .25)'} strokeWidth={2.2} />
      </svg>
      {alive && <span className="gem-light absolute inset-[7%] rounded-full" />}
    </span>
  )
}
