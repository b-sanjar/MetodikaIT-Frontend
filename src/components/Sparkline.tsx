const W = 150
const H = 48

/** A run of averages scaled to its own range, so small changes show. Drawn in the current text colour. */
export default function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null
  const low = Math.min(...values)
  const span = Math.max(Math.max(...values) - low, 0.5)
  const points = values.map((v, i) => [4 + (i * (W - 8)) / (values.length - 1), H - 6 - ((v - low) / span) * (H - 12)])
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  const [endX, endY] = points[points.length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid meet" className={className} aria-hidden>
      <path d={`${line}L${endX} ${H}L4 ${H}Z`} fill="currentColor" opacity="0.18" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={endX} cy={endY} r="4" fill="currentColor" />
    </svg>
  )
}
