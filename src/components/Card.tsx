import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../utils/cn'

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  hover?: boolean
}

/** A plain sheet laid over the squared paper. `hover` is for cards that are themselves a link or button. */
export default function Card({ children, className, hover = false, ...rest }: Props) {
  return (
    <div
      className={cn(
        'relative rounded-xl border border-gray-200 bg-white dark:border-edge dark:bg-surface',
        hover && 'transition-colors duration-150 hover:border-primary-400 dark:hover:border-chalk/60',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
