import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import type { Tone } from '../components/Card'
import PageHeader from '../components/PageHeader'
import Panorama from '../components/Panorama'
import { Ornament } from '../components/Sky'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { cn } from '../utils/cn'

const TONES: Tone[] = ['sky', 'teal', 'green', 'gold', 'orange', 'pink', 'violet', 'lapis', 'sky', 'teal', 'orange']

export default function GradesPage() {
  const { data: grades, loading, error, reload } = useFetch(() => api.getGradeSummaries())

  if (loading) return <PageState><Spinner /></PageState>
  if (error) return <PageState><ErrorState message={error} onRetry={reload} /></PageState>
  if (!grades?.length) return <PageState><EmptyState title="Darslar topilmadi" /></PageState>

  const total = grades.reduce((sum, g) => sum + g.lessonCount, 0)

  return (
    <div className="xl:-mb-8 xl:flex xl:h-[calc(100dvh-1.75rem)] xl:min-h-150 xl:flex-col">
      <div aria-hidden className="sky hero-bleed absolute inset-y-0 -z-10 max-xl:hidden">
        <Panorama section="lessons" large skyOnly />
      </div>
      <PageHeader ownSky title="Darslar" subtitle={`Birinchi sinfdan o‘n birinchigacha ${total} ta mavzu. Sinfni tanlang`} />
      {/* A staircase from the first grade to the last; two columns of steps on a phone */}
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:min-h-0 xl:flex-1 xl:grid-cols-11 xl:items-end xl:gap-2.5">
        {grades.map((g, i) => {
          const ready = g.lessonCount ? Math.round((g.readyCount / g.lessonCount) * 100) : 0
          const empty = g.lessonCount === 0
          return (
            <li
              key={g.grade}
              className="tile-in xl:h-(--step)"
              style={{ '--i': i, '--step': `${48 + i * 5.2}%` } as CSSProperties}
            >
              <Link
                to={`/lessons/${g.grade}`}
                className={cn(
                  `card-hover group relative isolate flex h-full min-h-38 flex-col overflow-hidden rounded-2xl p-4 xl:rounded-b-none xl:px-3 2xl:px-4 tone-${TONES[i % TONES.length]}`,
                  empty ? 'step-empty' : 'tile on-hero',
                )}
              >
                {!empty && <Ornament className="absolute -right-9 -bottom-10 -z-10 h-38 w-38" />}
                <span className="font-display">
                  <span className={cn('text-6xl leading-none font-extrabold xl:text-5xl 2xl:text-[64px]', empty && 'num inline-block pr-1')}>{g.grade}</span>
                  <span className="text-lg font-bold xl:mt-1 xl:block">-sinf</span>
                </span>
                <span className="mt-auto pt-4 text-[13px] leading-snug">
                  {empty ? (
                    'Hali mavzu yo‘q'
                  ) : (
                    <>
                      <span className="block font-semibold">
                        <span className="font-display text-3xl leading-none font-extrabold">{g.lessonCount}</span> mavzu
                      </span>
                      <span className="mt-2 block h-2 overflow-hidden rounded-full bg-black/20">
                        <span className="bar-grow block h-full rounded-full bg-white" style={{ width: `${ready}%` }} />
                      </span>
                      <span className="mt-1.5 block">{ready === 100 ? 'Hammasi tayyor' : `${g.readyCount} tasi tayyor`}</span>
                    </>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
