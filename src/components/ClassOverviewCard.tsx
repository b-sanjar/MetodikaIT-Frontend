import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { rememberJournalClass } from '../hooks/useJournalBoard'
import type { ClassGroup, ClassOverview } from '../types'
import { classLabel, classTone } from '../utils/classes'
import Num from './Num'
import { Ornament } from './Sky'
import Sparkline from './Sparkline'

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
  const attendance = overview?.attendancePct ?? null
  return (
    <Link
      to="/journal"
      onClick={() => rememberJournalClass(klass.id)}
      aria-label={`${classLabel(klass)} sinf jurnalini ochish`}
      className={`tile card-hover on-hero group relative isolate flex h-full flex-col overflow-hidden rounded-2xl p-4 sm:p-5 tone-${classTone(klass)}`}
    >
      <Ornament className="absolute -right-8 -bottom-10 -z-10 h-36 w-36" />
      <span className="flex items-start justify-between gap-2">
        <span className="font-display text-2xl leading-none font-extrabold sm:text-[28px]">{classLabel(klass)}</span>
        <ArrowUpRight size={22} aria-hidden className="shrink-0 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
      <span className="mt-1.5 text-[13px] text-white/90">
        {studentCount} o‘quvchi, {overview?.lessons ? `${overview.lessons} dars` : 'hali dars yo‘q'}
      </span>
      <span className="mt-auto flex items-end justify-between gap-2 pt-4">
        <span>
          <Num value={overview?.average} decimals={2} className="block text-4xl leading-none sm:text-[44px]" />
          <span className="mt-1 block text-[13px] text-white/90">o‘rtacha baho</span>
        </span>
        <Sparkline values={overview?.trend ?? []} className="h-12 min-w-0 flex-1 max-sm:hidden" />
      </span>
      <span className="mt-3 flex items-center gap-2 text-[13px] font-semibold">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/20">
          <span className="bar-grow block h-full rounded-full bg-white" style={{ width: `${attendance ?? 0}%` }} />
        </span>
        {attendance === null ? 'davomat yo‘q' : `${attendance}%`}
      </span>
    </Link>
  )
}
