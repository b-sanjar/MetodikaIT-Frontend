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
  return parts.join(' · ')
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
  return (
    <div className="max-h-[calc(100vh-12rem)] overflow-auto overscroll-x-contain">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="sticky top-0 left-0 z-30 min-w-32 border-r border-b border-gray-200 bg-gray-50 px-3 py-3 text-left text-xs font-semibold text-gray-600 sm:min-w-56 sm:px-4 dark:border-edge dark:bg-[#1c212c] dark:text-gray-300">
              O‘quvchi
            </th>
            {columns.map((col) => {
              const isControl = col.lessonType === 'control'
              const title = col.lessonTitle ?? 'Mavzu'
              return (
                <th
                  key={col.id}
                  className={cn(
                    'sticky top-0 z-20 min-w-18 border-r border-b border-gray-200 px-1.5 sm:min-w-24 sm:px-2 py-2 text-center align-bottom font-normal dark:border-edge',
                    isControl ? 'bg-purple-50 dark:bg-[#251d38]' : 'bg-gray-50 dark:bg-[#1c212c]',
                  )}
                >
                  {isControl && (
                    <span className="mb-1 inline-flex items-center gap-1 rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                      <FileCheck size={11} aria-hidden /> Nazorat
                    </span>
                  )}
                  <div className="text-xs font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                    {formatDateShort(col.date)}
                  </div>
                  <div className="mx-auto mt-0.5 max-w-18 truncate sm:max-w-28 text-[11px] text-gray-500 dark:text-gray-400" title={title}>
                    {title}
                  </div>
                  {canGrade && (
                    <div className="mt-1 flex justify-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditColumn(col)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-surface-3 dark:hover:text-gray-200"
                        aria-label={`${formatDateShort(col.date)} darsini tahrirlash`}
                        title="Darsni tahrirlash"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteColumn(col)}
                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        aria-label={`${formatDateShort(col.date)} darsini bekor qilish`}
                        title="Darsni bekor qilish"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </th>
              )
            })}
            <th className="sticky top-0 right-0 z-30 min-w-16 border-b border-l border-gray-200 bg-gray-50 px-3 py-3 text-center text-xs font-semibold text-gray-600 dark:border-edge dark:bg-[#1c212c] dark:text-gray-300">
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
                <td className="sticky left-0 z-10 border-r border-b border-gray-200 bg-white px-3 py-2 group-hover:bg-primary-50 sm:px-4 dark:border-edge dark:bg-[#161a23] dark:group-hover:bg-[#1f2535]">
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

                {columns.map((col) => {
                  const entry = entryFor(s.id, col.id)
                  const absent = entry?.attendance === 'kelmadi' || entry?.attendance === 'sababsiz'
                  return (
                    <td
                      key={col.id}
                      className={cn(
                        'border-r border-b border-gray-200 px-1.5 py-1.5 text-center group-hover:bg-primary-50 dark:border-edge dark:group-hover:bg-[#1f2535]',
                        col.lessonType === 'control' && 'bg-purple-50/60 dark:bg-[#1d1a2b]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onCell(s, col)}
                        disabled={!canGrade}
                        aria-label={`${s.name}, ${formatDateShort(col.date)}: ${cellLabel(entry, canGrade)}`}
                        title={cellLabel(entry, canGrade)}
                        className={cn(
                          'relative inline-flex h-8 min-w-8 items-center justify-center gap-0.5 rounded-md px-1.5 text-sm font-semibold tabular-nums',
                          canGrade && 'cursor-pointer hover:ring-2 hover:ring-primary-400/60',
                          entry?.attendance === 'sababli'
                            ? 'bg-sky-500/15 text-xs text-sky-700 dark:text-sky-300'
                            : absent
                              ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                              : entry?.grade
                                ? GRADE_TONES[entry.grade]
                                : entry
                                  ? 'text-gray-300 dark:text-gray-600'
                                  : 'border border-dashed border-gray-300 text-gray-400 dark:border-gray-600',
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
                            className="absolute -top-1 -right-1 rounded-full bg-white text-amber-500 dark:bg-[#161a23]"
                            aria-hidden
                          />
                        )}
                      </button>
                    </td>
                  )
                })}

                <td className="sticky right-0 z-10 border-b border-l border-gray-200 bg-white px-2 py-1.5 text-center group-hover:bg-primary-50 dark:border-edge dark:bg-[#161a23] dark:group-hover:bg-[#1f2535]">
                  <button
                    type="button"
                    onClick={() => onQuarterGrade(s)}
                    className={cn(
                      'inline-flex min-w-12 flex-col items-center rounded-md px-1.5 py-0.5',
                      canGrade && 'cursor-pointer hover:ring-2 hover:ring-primary-400/60',
                    )}
                    aria-label={`${s.name}: chorak bahosi ${shown ?? 'yo‘q'}`}
                  >
                    <span
                      className={cn(
                        'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-sm font-bold tabular-nums',
                        shown ? GRADE_TONES[shown] : 'text-gray-400',
                      )}
                    >
                      {shown ?? '—'}
                    </span>
                    {(qg?.override || qg?.computed) && (
                      <span className="text-[10px] tabular-nums text-gray-500 dark:text-gray-400">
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
      className="shrink-0 rounded p-1 text-gray-400 transition-opacity hover:bg-gray-100 hover:text-gray-700 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-surface-3 dark:hover:text-gray-200"
    >
      <UserPen size={14} />
    </button>
  )
}
