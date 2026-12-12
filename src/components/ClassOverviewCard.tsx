import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { rememberJournalClass } from '../hooks/useJournalBoard'
import type { ClassGroup, ClassOverview } from '../types'
import { classLabel, classTone } from '../utils/classes'
import { cn } from '../utils/cn'
import Card from './Card'
import ClassBadge from './ClassBadge'

const W = 150
const H = 48

/** The class average lesson by lesson, scaled to its own range so small changes show. */
function Sparkline({ values, className }: { values: number[]; className: string }) {
  if (values.length < 2) return null
  const low = Math.min(...values)
  const span = Math.max(Math.max(...values) - low, 0.5)
  const points = values.map((v, i) => [5 + (i * (W - 10)) / (values.length - 1), H - 8 - ((v - low) / span) * (H - 16)])
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  const [endX, endY] = points[points.length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn('h-12 w-30 shrink-0 sm:w-36', className)} aria-hidden>
      <path d={`${line}L${endX} ${H}L5 ${H}Z`} fill="currentColor" opacity="0.12" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={endX} cy={endY} r="4.5" fill="currentColor" className="stroke-white dark:stroke-surface" strokeWidth="2" />
    </svg>
  )
}

/** A class on the home page: the quarter's average, how it moves, attendance. Opens the class journal. */
export default function ClassOverviewCard({
  klass,
  studentCount,
  overview,
}: {
  klass: ClassGroup
  studentCount: number
  overview?: ClassOverview
}) {
  const tone = classTone(klass)
  const attendance = overview?.attendancePct ?? null
  return (
    <Card hover>
      <Link
        to="/journal"
        onClick={() => rememberJournalClass(klass.id)}
        aria-label={`${classLabel(klass)} sinf jurnalini ochish`}
        className="block rounded-xl p-5"
      >
        <span className="flex items-center gap-3">
          <ClassBadge klass={klass} />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block font-bold text-gray-900 dark:text-white">{studentCount} o‘quvchi</span>
            <span className="block text-[13px] text-gray-500 dark:text-gray-400">
              {overview?.lessons ? `${overview.lessons} ta dars o‘tilgan` : 'Hali dars o‘tilmagan'}
            </span>
          </span>
          <ArrowRight size={20} className={tone.line} aria-hidden />
        </span>

        <span className="mt-4 flex items-end justify-between gap-3">
          <span>
            <span className="block font-display text-4xl leading-none font-extrabold text-gray-900 tabular-nums dark:text-white">
              {overview?.average?.toFixed(2) ?? '–'}
            </span>
            <span className="mt-1.5 block text-[13px] text-gray-500 dark:text-gray-400">o‘rtacha baho</span>
          </span>
          <Sparkline values={overview?.trend ?? []} className={tone.line} />
        </span>

        <span className="mt-4 flex justify-between text-[13px]">
          <span className="text-gray-500 dark:text-gray-400">Davomat</span>
          <span className="font-bold text-gray-900 tabular-nums dark:text-white">{attendance == null ? '–' : `${attendance}%`}</span>
        </span>
        <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-surface-4">
          <span className={cn('block h-full rounded-full', tone.bar)} style={{ width: `${attendance ?? 0}%` }} />
        </span>
      </Link>
    </Card>
  )
}
