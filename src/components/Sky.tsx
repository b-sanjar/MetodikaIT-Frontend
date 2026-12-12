import { useId, type CSSProperties } from 'react'
import { polar } from '../utils/facets'
import { cn } from '../utils/cn'

// Spread by the golden ratio, so the pieces look scattered yet are the same on every render.
const scatter = (i: number, k: number) => (i * k) % 1

/**
 * Twinkling four-pointed stars for a dark background; the parent is positioned. They twinkle in three
 * groups rather than one by one, which keeps old phones smooth.
 */
export function Stars({ count = 16 }: { count?: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {[0, 1, 2].map((group) => (
        <span key={group} className="twinkle absolute inset-0" style={{ '--i': group } as CSSProperties}>
          {Array.from({ length: count }, (_, i) => i)
            .filter((i) => i % 3 === group)
            .map((i) => (
              <svg
                key={i}
                viewBox="0 0 20 20"
                className="absolute"
                style={{
                  left: `${scatter(i + 1, 0.618) * 98}%`,
                  top: `${scatter(i + 1, 0.649) * 94}%`,
                  width: 7 + scatter(i + 1, 0.73) * 13,
                }}
              >
                <path d="M10 0 11.4 8.6 20 10 11.4 11.4 10 20 8.6 11.4 0 10 8.6 8.6Z" fill={i % 4 ? '#fff' : '#ffd465'} />
              </svg>
            ))}
        </span>
      ))}
    </span>
  )
}

const RAYS = Array.from({ length: 16 }, (_, i) => {
  const [a, b] = [i * 22.5 - 4.5, i * 22.5 + 4.5].map((deg) => polar(100, 100, deg))
  return `M100 100 ${a.join(' ')} ${b.join(' ')}Z`
}).join('')

/** A glow with slowly turning rays behind a medal, in the colour of --glow. */
export function Rays({ className }: { className?: string }) {
  const id = useId().replace(/[^\w-]/g, '')
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={cn('rays absolute', className)}>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="100" cy="100" r="98">
        <stop offset=".3" stopOpacity=".6" />
        <stop offset="1" stopOpacity="0" />
      </radialGradient>
      <circle cx="100" cy="100" r="98" fill={`url(#${id})`} />
      <path d={RAYS} fill={`url(#${id})`} />
    </svg>
  )
}

/** The star of the girih pattern, slowly turning, in the tone around it. */
export function Ornament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn('ornament', className)} fill="none" stroke="currentColor">
      <path d="M15 15h70v70H15zM50 .5 99.5 50 50 99.5.5 50Z" strokeWidth="2" />
      <path d="M27 27h46v46H27zM50 17.5 82.5 50 50 82.5 17.5 50Z" strokeWidth="1.6" />
      <path d="m50 32 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="currentColor" stroke="none" />
    </svg>
  )
}

const PAPER = ['#ffd465', '#ff4f9a', '#35d6dd', '#8ef5c4', '#9a8cff', '#ff7a45']

/** One burst of confetti over the parent, for something just earned. */
export function Confetti({ count = 48 }: { count?: number }) {
  return (
    <span aria-hidden className="confetti pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const angle = scatter(i + 1, 0.618) * 2 * Math.PI
        const force = 0.35 + scatter(i + 1, 0.414) * 0.65
        return (
          <i
            key={i}
            className="absolute top-1/3 left-1/2"
            style={
              {
                width: i % 3 ? 8 : 11,
                height: i % 3 ? 13 : 11,
                borderRadius: i % 3 ? 2 : 99,
                background: PAPER[i % PAPER.length],
                '--x': `${Math.cos(angle) * force * 460}px`,
                '--y': `${Math.sin(angle) * force * 260 - 90}px`,
                '--turn': `${(i % 2 ? 1 : -1) * (360 + scatter(i + 1, 0.37) * 720)}deg`,
                animationDelay: `${scatter(i + 1, 0.29) * 0.18}s`,
              } as CSSProperties
            }
          />
        )
      })}
    </span>
  )
}
