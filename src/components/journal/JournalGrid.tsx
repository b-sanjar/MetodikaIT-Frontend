import { useLayoutEffect, useRef } from 'react'
import { AlertCircle, Check, Clock3, Crown, FileCheck, Pencil, Trash2, UserPen, X } from 'lucide-react'
import Avatar from '../Avatar'
import type { JournalColumn, JournalEntry, Student } from '../../types'
import { cn } from '../../utils/cn'
import { formatDateShort } from '../../utils/format'
import { GRADE_TONES, type StudentQuarterGrade } from './grades'

interface Props {
  students: Student[]
  columns: JournalColumn[]
  entryFor: (studentId: string, columnId: string) => JournalEntry | undefined
  quarterGrades: Map<string, StudentQuarterGrade>
  leaderId?: string | null
  canGrade: boolean
  onCell: (student: Student, column: JournalColumn) => void
  onEditColumn: (column: JournalColumn) => void
  onDeleteColumn: (column: JournalColumn) => void
  onStudent: (student: Student) => void
  onQuarterGrade: (student: Student) => void
  /** Given for admins: renaming, moving or deleting a student from the journal. */
  onEditStudent?: (student: Student) => void
}

function cellLabel(entry: JournalEntry | undefined, canGrade: boolean): string {
  if (!entry) return canGrade ? 'Baho yoki davomat qo‘yish' : 'Belgilanmagan'
  const parts = [
    entry.attendance === 'sababli'
      ? 'Sababli kelmagan'
      : entry.attendance === 'sababsiz' || entry.attendance === 'kelmadi'
        ? 'Sababsiz kelmagan'
        : entry.grade
          ? `${entry.grade} baho`
          : entry.attendance === 'kechikdi'
            ? 'Kechikib kelgan'
            : 'Darsda qatnashgan',
  ]
  if (entry.attendance === 'kechikdi' && entry.grade) parts.push('kechikkan')
  if (entry.needsWork) parts.push(`kamchilik: ${entry.note || 'keyingi darsda so‘ralsin'}`)
  else if (entry.note) parts.push(entry.note)
  return parts.join(', ')
}

export default function JournalGrid({
  students,
  columns,
  entryFor,
  quarterGrades,
  leaderId,
  canGrade,
  onCell,
  onEditColumn,
  onDeleteColumn,
  onStudent,
  onQuarterGrade,
  onEditStudent,
}: Props) {
  // Open on the newest lesson: it is the one being graded.
  const scroller = useRef<HTMLDivElement>(null)
  const newest = columns.at(-1)?.id
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [newest])

  return (
    <div ref={scroller} className="max-h-[calc(100dvh-8rem)] overflow-auto overscroll-x-contain">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="sticky top-0 left-0 z-30 w-26 min-w-26 border-r border-r-gray-200 dark:border-r-edge border-b border-b-gray-200 bg-gray-50 px-3 py-3 text-left text-xs font-semibold text-gray-600 sm:min-w-56 sm:px-4 dark:border-b-edge dark:bg-surface-2 dark:text-gray-300">
              O‘quvchi
            </th>
            {columns.map((col) => {
              const isControl = col.lessonType === 'control'
              const title = col.lessonTitle ?? 'Mavzu'
              return (
                <th
                  key={col.id}
                  className={cn(
                    'sticky top-0 z-20 min-w-18 border-b border-gray-200 px-1.5 sm:min-w-24 sm:px-2 py-2 text-center align-bottom font-normal dark:border-edge',
                    isControl ? 'bg-purple-50 dark:bg-[#2b2350]' : 'bg-gray-50 dark:bg-surface-2',
                  )}
                >
                  {isControl && (
                    <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-300">
                      <FileCheck size={11} aria-hidden /> Nazorat
                    </span>
                  )}
                  <div className="text-[13px] font-bold tabular-nums text-gray-900 dark:text-gray-100">
                    {formatDateShort(col.date)}
                  </div>
                  <div className="mx-auto mt-0.5 max-w-18 truncate sm:max-w-28 text-xs text-gray-500 dark:text-gray-400" title={title}>
                    {title}
                  </div>
                  {canGrade && (
                    <div className="mt-1 flex justify-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditColumn(col)}
                        className="cursor-pointer rounded p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-surface-3 dark:hover:text-gray-200"
                        aria-label={`${formatDateShort(col.date)} darsini tahrirlash`}
                        title="Darsni tahrirlash"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteColumn(col)}
                        className="cursor-pointer rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        aria-label={`${formatDateShort(col.date)} darsini bekor qilish`}
                        title="Darsni bekor qilish"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </th>
              )
            })}
            <th className="sticky top-0 right-0 z-30 min-w-14 border-b border-l border-gray-200 bg-gray-50 px-1 py-3 sm:min-w-16 sm:px-3 text-center text-xs font-semibold text-gray-600 dark:border-edge dark:bg-surface-2 dark:text-gray-300">
              Chorak
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => {
            const qg = quarterGrades.get(s.id)
            const shown = qg?.override ?? qg?.computed?.grade ?? null
            return (
              <tr key={s.id} className="group">
                <td className="sticky left-0 z-10 border-r border-r-gray-200 dark:border-r-edge border-b border-b-gray-200 bg-white px-3 py-1.5 group-hover:bg-primary-50 sm:px-4 dark:border-b-edge dark:bg-surface dark:group-hover:bg-surface-3">
                  <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onStudent(s)}
                    className="flex w-full min-w-0 items-center gap-2.5 rounded text-left"
                  >
                    <span className="hidden shrink-0 sm:inline-flex">
                      <Avatar name={s.name} size="sm" />
                    </span>
                    <span className="min-w-0 text-sm leading-tight font-medium sm:truncate text-gray-900 hover:text-primary-600 hover:underline dark:text-gray-100 dark:hover:text-primary-400">
                      {s.name}
                    </span>
                    {leaderId === s.id && (
                      <Crown size={13} className="shrink-0 fill-amber-400 text-amber-500" aria-label="Sinf sardori" />
                    )}
                  </button>
                  {onEditStudent && (
                      <span className="max-sm:hidden">
                        <StudentEditButton student={s} onEdit={onEditStudent} />
                      </span>
                    )}
                  </div>
                </td>

                {columns.map((col) => {
                  const entry = entryFor(s.id, col.id)
                  const absent = entry?.attendance === 'kelmadi' || entry?.attendance === 'sababsiz'
                  return (
                    <td
                      key={col.id}
                      className={cn(
                        'border-b border-gray-200 px-1.5 py-2 text-center group-hover:bg-primary-50 dark:border-edge dark:group-hover:bg-surface-3',
                        col.lessonType === 'control' && 'bg-purple-50/60 dark:bg-[#211e42]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onCell(s, col)}
                        disabled={!canGrade}
                        aria-label={`${s.name}, ${formatDateShort(col.date)}: ${cellLabel(entry, canGrade)}`}
                        title={cellLabel(entry, canGrade)}
                        className={cn(
                          'relative inline-flex h-9 min-w-10 items-center justify-center gap-0.5 rounded-md px-1.5 font-bold tabular-nums',
                          canGrade && 'cursor-pointer hover:outline-2 hover:outline-primary-500 dark:hover:outline-primary-400',
                          entry?.attendance === 'sababli'
                            ? 'bg-sky-100 text-[13px] text-sky-800 dark:bg-sky-400/20 dark:text-sky-200'
                            : absent
                              ? 'bg-red-100 text-red-700 dark:bg-red-400/20 dark:text-red-200'
                              : entry?.grade
                                ? cn('text-base font-bold', GRADE_TONES[entry.grade])
                                : entry
                                  ? 'text-gray-400 dark:text-gray-500'
                                  : 'text-sm font-normal text-gray-300 group-hover:text-gray-500 dark:text-surface-4 dark:group-hover:text-gray-400',
                        )}
                      >
                        {entry?.attendance === 'sababli' ? (
                          'Sb'
                        ) : absent ? (
                          <X size={14} strokeWidth={2.5} aria-hidden />
                        ) : entry?.grade ? (
                          entry.grade
                        ) : entry ? (
                          <Check size={13} aria-hidden />
                        ) : (
                          '+'
                        )}
                        {entry?.attendance === 'kechikdi' && <Clock3 size={11} className="text-amber-500" aria-hidden />}
                        {entry?.needsWork && (
                          <AlertCircle
                            size={11}
                            className="absolute -top-1 -right-1 rounded-full bg-white text-amber-500 dark:bg-surface"
                            aria-hidden
                          />
                        )}
                      </button>
                    </td>
                  )
                })}

                <td className="sticky right-0 z-10 border-b border-l border-gray-200 bg-white px-1 py-1.5 text-center group-hover:bg-primary-50 dark:border-edge dark:bg-surface dark:group-hover:bg-surface-3">
                  <button
                    type="button"
                    onClick={() => onQuarterGrade(s)}
                    className={cn(
                      'inline-flex min-w-12 flex-col items-center rounded-md px-1.5 py-0.5',
                      canGrade && 'cursor-pointer hover:outline-2 hover:outline-primary-500 dark:hover:outline-primary-400',
                    )}
                    aria-label={`${s.name}: chorak bahosi ${shown ?? 'yo‘q'}`}
                  >
                    <span
                      className={cn(
                        'inline-flex h-9 min-w-9 items-center justify-center rounded-md px-1 text-base font-extrabold tabular-nums ring-[1.5px] ring-current ring-inset',
                        shown ? GRADE_TONES[shown] : 'text-gray-400 ring-0',
                      )}
                    >
                      {shown ?? '–'}
                    </span>
                    {(qg?.override || qg?.computed) && (
                      <span className="text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
                        {qg.override ? 'qo‘lda' : qg.computed!.average.toFixed(2)}
                      </span>
                    )}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function StudentEditButton({ student, onEdit }: { student: Student; onEdit: (s: Student) => void }) {
  return (
    <button
      type="button"
      onClick={() => onEdit(student)}
      aria-label={`${student.name}ni tahrirlash yoki o‘chirish`}
      title="Tahrirlash yoki o‘chirish"
      className="shrink-0 cursor-pointer rounded p-1.5 text-gray-400 transition-opacity hover:bg-gray-100 hover:text-gray-700 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-surface-3 dark:hover:text-gray-200"
    >
      <UserPen size={14} />
    </button>
  )
}
