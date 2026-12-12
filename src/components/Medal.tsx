import { useId, type CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { METALS, type Shades } from '../utils/gamification'
import { facetColor, mix, polar, starFacets, toPoints } from '../utils/facets'
import { Rays } from './Sky'
import { cn } from '../utils/cn'

interface Props {
  icon: LucideIcon
  metal: keyof typeof METALS
  enamel: Shades
  size?: number
  /** Not earned yet: a dark casting with the progress (0–100) around it. */
  locked?: boolean
  pct?: number
  /** Given by a teacher: hangs on a ribbon. */
  ribbon?: boolean
  /** Without the glow and the gleam: for long lists */
  still?: boolean
  /** Order in a group, so the gleams run one after another. */
  index?: number
  className?: string
}

const C = 60
const CAST: Shades = ['#7d7fc4', '#4a4796', '#2b2769']
const RING = 2 * Math.PI * 57

const BEADS = Array.from({ length: 32 }, (_, i) => polar(C, 37.5, i * 11.25))
const STAR_LINES = [0, 45].map((turn) => toPoints([0, 90, 180, 270].map((a) => polar(C, 32, a + turn))))

/** An enamel medal: an eight-pointed metal star, a beaded ring and a picture. */
export default function Medal({ icon: Icon, metal, enamel, size = 96, locked, pct = 0, ribbon, still, index = 0, className }: Props) {
  const id = useId().replace(/[^\w-]/g, '')
  const rim = locked ? CAST : METALS[metal]
  // A locked medal keeps a trace of its colour, so a child sees what there is to win.
  const [light, base, dark] = locked ? enamel.map((c) => mix(c, '#2d2870', 0.58)) : enamel

  return (
    <span
      className={cn('relative inline-block shrink-0', className)}
      style={{ width: size, height: size, '--i': index, '--glow': enamel[1] } as CSSProperties}
      aria-hidden
    >
      {!locked && !still && <Rays className="-inset-[36%]" />}
      <svg viewBox="0 0 120 120" className="relative block h-full w-full overflow-visible">
        <defs>
          <radialGradient id={`e${id}`} cx="38%" cy="28%" r="80%">
            <stop offset="0" stopColor={light} />
            <stop offset=".5" stopColor={base} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        </defs>

        {ribbon && (
          <g opacity={locked ? 0.55 : 1}>
            <path d="M38 88 25 130l13-5 8 11 13-40Z" fill={locked ? CAST[1] : base} />
            <path d="M82 88 95 130l-13-5-8 11-13-40Z" fill={locked ? CAST[2] : dark} />
            <path d="M44 92 33 127M76 92 87 127" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" />
          </g>
        )}
        {locked && (
          <>
            <circle cx={C} cy={C} r="57" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="4" />
            <circle
              cx={C}
              cy={C}
              r="57"
              fill="none"
              stroke="#ffd465"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${(pct / 100) * RING} ${RING}`}
              transform={`rotate(-90 ${C} ${C})`}
              opacity={pct ? 1 : 0}
            />
          </>
        )}

        <g transform={locked ? 'translate(7.2 7.2) scale(.88)' : undefined}>
          {starFacets(C, 56, 46, rim).map((f, i) => (
            <polygon key={i} points={f.points} fill={f.fill} stroke={f.fill} strokeWidth=".6" />
          ))}
          <circle cx={C} cy={C} r="41" fill={rim[2]} />
          <circle cx={C} cy={C} r="40" fill={facetColor(rim, 20)} />
          {BEADS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.5" fill={i % 32 > 5 && i % 32 < 20 ? rim[2] : rim[0]} />
          ))}
          <circle cx={C} cy={C} r="34.5" fill={rim[2]} />
          <circle cx={C} cy={C} r="33" fill={`url(#e${id})`} />
          <g fill="none" stroke="#fff" strokeOpacity={locked ? 0.08 : 0.22} strokeWidth="1">
            {STAR_LINES.map((points) => (
              <polygon key={points} points={points} />
            ))}
          </g>
          <Icon x={C - 17} y={C - 15.5} width={34} height={34} color={dark} strokeWidth={2.4} />
          <Icon
            x={C - 17}
            y={C - 17}
            width={34}
            height={34}
            color={locked ? '#d5d4f7' : '#fff'}
            fill={locked ? 'none' : 'rgb(255 255 255 / .28)'}
            strokeWidth={2}
          />
          {!locked && <path d="M30 52a31 31 0 0 1 60-1c-14-9-44-9-60 1Z" fill="#fff" opacity=".22" />}
        </g>
      </svg>
      {/* Not inside the drawing: there every frame would repaint the whole medal */}
      {!locked && !still && (
        <span className="absolute inset-[16%] overflow-hidden rounded-full">
          <span className="medal-gleam absolute inset-y-0 left-0 w-full" />
        </span>
      )}
    </span>
  )
}
