import type { HTMLAttributes, ReactNode } from 'react'
import { Ornament } from './Sky'
import { cn } from '../utils/cn'

/** Colour pairs defined as .tone-* in index.css */
export type Tone = 'lapis' | 'teal' | 'orange' | 'pink' | 'sky' | 'violet' | 'green' | 'gold'

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  hover?: boolean
  /** For cards that show numbers: their colour, with a turning star in the corner */
  tone?: Tone
}

/** A white panel with the girih pattern showing through in its corner. `hover` is for cards that are a link or button. */
export default function Card({ children, className, hover = false, tone, ...rest }: Props) {
  return (
    <div
      className={cn(
        'card relative isolate rounded-xl border border-transparent bg-white shadow-card dark:border-edge dark:bg-surface',
        tone && `card-tone tone-${tone}`,
        hover && 'card-hover',
        className,
      )}
      {...rest}
    >
      {tone && (
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          <Ornament className="absolute -top-10 -right-10 h-36 w-36" />
        </span>
      )}
      {children}
    </div>
  )
}
