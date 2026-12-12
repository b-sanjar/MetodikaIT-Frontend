import { Link } from 'react-router-dom'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import Card, { type Tone } from '../components/Card'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'

const TONES: Tone[] = ['lapis', 'teal', 'orange', 'pink', 'sky', 'violet', 'green']

export default function GradesPage() {
  const { data: grades, loading, error, reload } = useFetch(() => api.getGradeSummaries())

  if (loading) return <PageState><Spinner /></PageState>
  if (error) return <PageState><ErrorState message={error} onRetry={reload} /></PageState>
  if (!grades?.length) return <PageState><EmptyState title="Darslar topilmadi" /></PageState>

  return (
    <>
      <PageHeader title="Darslar" subtitle="Sinfni tanlang: choraklar bo‘yicha mavzular va tayyor ishlanmalar ochiladi" />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {grades.map((g, i) => {
          const percent = g.lessonCount ? Math.round((g.readyCount / g.lessonCount) * 100) : 0
          return (
            <li key={g.grade}>
              <Card hover tone={TONES[i % TONES.length]} className="h-full">
                <Link to={`/lessons/${g.grade}`} className="group flex h-full flex-col rounded-xl p-4 sm:p-5">
                  <span className="font-display text-gray-900 dark:text-white">
                    <span className="num inline-block pr-0.5 text-6xl leading-none font-extrabold">{g.grade}</span>
                    <span className="text-lg font-bold">-sinf</span>
                  </span>
                  <span className="mt-4 flex flex-wrap justify-between gap-x-2 text-[13px] text-gray-600 dark:text-gray-300">
                    <span>{g.lessonCount ? `${g.lessonCount} ta dars` : 'Hali dars yo‘q'}</span>
                    {g.lessonCount > 0 && (
                      <span className="text-gray-500 dark:text-gray-400">
                        {percent === 100 ? 'hammasi tayyor' : `${g.readyCount} tasi tayyor`}
                      </span>
                    )}
                  </span>
                  {g.lessonCount > 0 && (
                    <span aria-hidden className="mt-2 block h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-surface-4">
                      <span className="tone-bar bar-grow block h-full rounded-full" style={{ width: `${percent}%` }} />
                    </span>
                  )}
                </Link>
              </Card>
            </li>
          )
        })}
      </ul>
    </>
  )
}
