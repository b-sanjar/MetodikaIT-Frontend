import { Crown } from 'lucide-react'
import Avatar from '../Avatar'
import type { Student, SubjectYearGrades } from '../../types'
import { cn } from '../../utils/cn'
import { GRADE_TONES } from './grades'
import { StudentEditButton } from './JournalGrid'

interface Props {
  students: Student[]
  grades: Record<string, SubjectYearGrades[]>
  subjectId: string
  leaderId?: string | null
  onQuarter: (quarter: number) => void
  onStudent: (student: Student) => void
  onEditStudent?: (student: Student) => void
}

const ROMAN = ['I', 'II', 'III', 'IV']

function Grade({ grade, hint, strong }: { grade: number | null; hint?: string; strong?: boolean }) {
  if (grade == null) return <span className="text-gray-500">–</span>
  return (
    <span className="inline-flex flex-col items-center">
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-md font-bold tabular-nums',
          strong ? 'h-8 w-8 text-base' : 'h-7 w-7 text-sm',
          GRADE_TONES[grade],
        )}
      >
        {grade}
      </span>
      {hint && <span className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">{hint}</span>}
    </span>
  )
}

function average(values: (number | null | undefined)[]): string {
  const given = values.filter((v): v is number => v != null)
  return given.length ? (given.reduce((a, b) => a + b, 0) / given.length).toFixed(2) : '–'
}

/** Quarter and annual grades of a class in one subject for the school year so far. */
export default function YearGradesTable({ students, grades, subjectId, leaderId, onQuarter, onStudent, onEditStudent }: Props) {
  const of = (s: Student) => grades[s.id]?.find((g) => g.subjectId === subjectId)
  const head =
    'sticky top-0 z-20 border-b border-gray-200 bg-gray-50 px-2 py-3 text-center text-xs font-semibold text-gray-600 dark:border-edge dark:bg-surface-2 dark:text-gray-300'
  const cell = 'border-b border-gray-200 px-2 py-2 text-center group-hover:bg-primary-50 dark:border-edge dark:group-hover:bg-surface-3'

  return (
    <div className="overflow-auto max-lg:max-h-[calc(100dvh-8rem)] lg:min-h-0 lg:flex-1">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className={cn(head, 'left-0 z-30 min-w-32 border-r border-r-gray-200 dark:border-r-edge px-3 text-left sm:min-w-56 sm:px-4')}>O‘quvchi</th>
            {ROMAN.map((r, i) => (
              <th key={r} className={cn(head, 'min-w-16')}>
                <button
                  type="button"
                  onClick={() => onQuarter(i + 1)}
                  className="cursor-pointer rounded px-1.5 py-0.5 underline decoration-gray-400 underline-offset-3 hover:bg-gray-200 hover:text-gray-900 dark:hover:bg-surface-3 dark:hover:text-white"
                  title={`${i + 1}-chorak jurnalini ochish`}
                >
                  {r} chorak
                </button>
              </th>
            ))}
            <th className={cn(head, 'min-w-20 border-l text-gray-900 dark:text-white')}>Yillik</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => {
            const g = of(s)
            return (
              <tr key={s.id} className="group">
                <td className="sticky left-0 z-10 border-r border-r-gray-200 dark:border-r-edge border-b border-b-gray-200 bg-white px-3 py-2 group-hover:bg-primary-50 sm:px-4 dark:border-b-edge dark:bg-surface dark:group-hover:bg-surface-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onStudent(s)}
                      className="flex w-full min-w-0 items-center gap-2.5 rounded text-left"
                    >
                      <span className="hidden shrink-0 sm:inline-flex">
                        <Avatar name={s.name} size="sm" />
                      </span>
                      <span className="min-w-0 truncate text-sm font-medium text-gray-900 hover:text-primary-600 hover:underline dark:text-gray-100 dark:hover:text-primary-400">
                        {s.name}
                      </span>
                      {leaderId === s.id && (
                        <Crown size={13} className="shrink-0 fill-amber-400 text-amber-500" aria-label="Sinf sardori" />
                      )}
                    </button>
                    {onEditStudent && <StudentEditButton student={s} onEdit={onEditStudent} />}
                  </div>
                </td>
                {[0, 1, 2, 3].map((i) => {
                  const q = g?.quarters[i]
                  return (
                    <td key={i} className={cell}>
                      <Grade
                        grade={q?.grade ?? null}
                        hint={q?.override != null ? 'qo‘lda' : q?.computed ? q.computed.average.toFixed(2) : undefined}
                      />
                    </td>
                  )
                })}
                <td className={cn(cell, 'border-l')}>
                  <Grade strong grade={g?.year?.grade ?? null} hint={g?.year ? g.year.average.toFixed(2) : undefined} />
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr className="text-xs text-gray-600 dark:text-gray-300">
            <th className="sticky bottom-0 left-0 z-20 border-t border-r-2 border-t-gray-200 border-r-gray-200 dark:border-r-edge bg-gray-50 px-3 py-2.5 text-left font-semibold sm:px-4 dark:border-t-edge dark:bg-surface-2">
              Sinf o‘rtachasi
            </th>
            {[0, 1, 2, 3].map((i) => (
              <td
                key={i}
                className="sticky bottom-0 border-t border-gray-200 bg-gray-50 px-2 py-2.5 text-center font-semibold tabular-nums dark:border-edge dark:bg-surface-2"
              >
                {average(students.map((s) => of(s)?.quarters[i]?.grade))}
              </td>
            ))}
            <td className="sticky bottom-0 border-t border-l border-gray-200 bg-gray-50 px-2 py-2.5 text-center font-semibold tabular-nums dark:border-edge dark:bg-surface-2">
              {average(students.map((s) => of(s)?.year?.grade))}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
