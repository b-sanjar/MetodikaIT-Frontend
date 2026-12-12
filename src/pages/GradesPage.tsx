import { Link } from 'react-router-dom'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, Spinner } from '../components/States'

export default function GradesPage() {
  const { data: grades, loading, error, reload } = useFetch(() => api.getGradeSummaries())

  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!grades?.length) return <EmptyState title="Darslar topilmadi" />

  return (
    <>
      <PageHeader title="Darslar" subtitle="Sinfni tanlang: choraklar bo‘yicha mavzular va tayyor ishlanmalar ochiladi" />
      <ul className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-edge dark:bg-surface">
        {grades.map((g) => {
          const percent = g.lessonCount ? Math.round((g.readyCount / g.lessonCount) * 100) : 0
          return (
            <li key={g.grade} className="border-b border-gray-200 last:border-b-0 dark:border-edge">
              <Link
                to={`/lessons/${g.grade}`}
                className="grid grid-cols-[5.5rem_1fr] items-center gap-x-4 px-4 py-3.5 transition-colors hover:bg-primary-50 sm:grid-cols-[7rem_9rem_1fr_9rem] sm:px-6 dark:hover:bg-surface-2"
              >
                <span className="font-display text-xl font-semibold text-gray-900 dark:text-white">{g.grade}-sinf</span>
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  {g.lessonCount ? `${g.lessonCount} ta dars` : 'Hali dars yo‘q'}
                </span>
                {g.lessonCount > 0 && (
                  <>
                    <span
                      aria-hidden
                      className="col-span-2 mt-2.5 h-1.5 overflow-hidden rounded-sm bg-gray-200 sm:col-span-1 sm:mt-0 dark:bg-surface-4"
                    >
                      <span
                        className="block h-full bg-emerald-600 dark:bg-emerald-400"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                    <span className="col-span-2 mt-1 text-[13px] text-gray-500 sm:col-span-1 sm:mt-0 sm:text-right dark:text-gray-400">
                      {percent === 100 ? 'Hammasi tayyor' : `${g.readyCount} tasi tayyor`}
                    </span>
                  </>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
