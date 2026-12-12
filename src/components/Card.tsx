import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../utils/cn'

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  hover?: boolean
}

/** A white panel. `hover` is for cards that are themselves a link or button. */
export default function Card({ children, className, hover = false, ...rest }: Props) {
  return (
    <div
      className={cn(
        'relative rounded-xl border border-transparent bg-white shadow-card dark:border-edge dark:bg-surface',
        hover && 'transition-shadow duration-150 hover:shadow-lift dark:transition-colors dark:hover:border-primary-400',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
