import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { GRADES } from '../data/curriculum'
import type { GradeSummary } from '../types'
import { cn } from '../utils/cn'

/** The eleven grades in a row, each with the number of its topics. On a phone the row scrolls. */
export default function GradeStrip({ grade, summaries }: { grade: number; summaries: GradeSummary[] | null }) {
  const row = useRef<HTMLElement>(null)

  useEffect(() => {
    const list = row.current
    const current = list?.querySelector<HTMLElement>('[aria-current]')
    if (list && current) list.scrollTo({ left: current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2 })
  }, [grade])

  return (
    <nav
      ref={row}
      aria-label="Sinf"
      className="relative -mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-11 lg:px-0"
    >
      {GRADES.map((g) => {
        const count = summaries?.find((s) => s.grade === g)?.lessonCount
        const active = g === grade
        return (
          <Link
            key={g}
            to={`/lessons/${g}`}
            replace
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex w-19 shrink-0 flex-col items-center rounded-xl py-2 leading-tight transition-colors lg:w-auto',
              active
                ? 'bg-white text-gray-900 shadow-lift dark:bg-white dark:text-gray-900'
                : 'bg-[color-mix(in_srgb,var(--sky-1)_72%,transparent)] text-white hover:bg-(--sky-1)',
            )}
          >
            <span className="font-display text-lg font-bold">
              <span className={cn('text-[26px] leading-none font-extrabold', active && 'text-(--sky-2)')}>{g}</span>
              <span className="lg:max-xl:sr-only">-sinf</span>
            </span>
            <span className={cn('text-xs', active ? 'text-gray-600 dark:text-gray-700' : 'text-white/85')}>
              {count === undefined ? '…' : count ? `${count} mavzu` : 'bo‘sh'}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
