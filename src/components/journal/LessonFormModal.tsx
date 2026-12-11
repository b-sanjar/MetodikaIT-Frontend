import { useState, type FormEvent } from 'react'
import { BookOpen, CalendarPlus, FileCheck, Pencil } from 'lucide-react'
import Button from '../Button'
import Modal from '../Modal'
import TopicCombobox from '../TopicCombobox'
import { Field, Input } from '../Field'
import type { JournalColumn, LessonSummary } from '../../types'
import { cn } from '../../utils/cn'
import { todayISO } from '../../utils/format'
import { currentSchoolYear, schoolYearLabel, schoolYearRange } from '../../utils/schoolYear'

export interface LessonFormValues {
  date: string
  lessonId: string
  lessonType: 'standard' | 'control'
}

interface Props {
  /** The held lesson being edited; omitted when holding a new one. */
  column?: JournalColumn
  classLabel: string
  quarter: number
  lessons: LessonSummary[]
  heldLessonIds: Set<string>
  onClose: () => void
  onSubmit: (values: LessonFormValues) => Promise<void>
}

const TYPES = [
  { id: 'standard', label: 'Oddiy dars', hint: 'Joriy baholash', icon: BookOpen },
  { id: 'control', label: 'Oraliq nazorat', hint: 'Chorak bahosida 2 baravar og‘ir', icon: FileCheck },
] as const

/** Holds a new lesson (a journal column) or edits a held one. Mount it fresh for each use. */
export default function LessonFormModal({ column, classLabel, quarter, lessons, heldLessonIds, onClose, onSubmit }: Props) {
  // A new lesson starts on the first topic of the quarter that has not been held yet.
  const suggested = column ? undefined : lessons.find((l) => !heldLessonIds.has(l.id)) ?? lessons[0]
  const [date, setDate] = useState(column?.date ?? todayISO())
  const [lessonId, setLessonId] = useState(column?.lessonId ?? suggested?.id ?? '')
  const [lessonType, setLessonType] = useState<LessonFormValues['lessonType']>(
    column ? (column.lessonType === 'control' ? 'control' : 'standard') : suggested?.lessonType === 'control' ? 'control' : 'standard',
  )
  const yearRange = schoolYearRange(currentSchoolYear())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pickLesson = (id: string) => {
    setLessonId(id)
    if (lessons.find((l) => l.id === id)?.lessonType === 'control') setLessonType('control')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!date || date < yearRange.from || date > yearRange.to) {
      setError(`Sana joriy o‘quv yili (${schoolYearLabel(currentSchoolYear())}) ichida bo‘lishi kerak`)
      return
    }
    if (!lessonId) {
      setError('Mavzuni tanlang')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSubmit({ date, lessonId, lessonType })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlab bo‘lmadi')
      setSaving(false)
    }
  }

  // Topics already held are still offered when editing, so the lesson can keep its own topic.
  const held = column ? new Set([...heldLessonIds].filter((id) => id !== column.lessonId)) : heldLessonIds

  return (
    <Modal
      open
      title={column ? 'Darsni tahrirlash' : 'Dars o‘tish'}
      subtitle={`${classLabel} sinf · ${quarter}-chorak`}
      icon={column ? <Pencil size={20} /> : <CalendarPlus size={20} />}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Sana" htmlFor="lesson-date">
          <Input
            id="lesson-date"
            type="date"
            value={date}
            min={yearRange.from}
            max={yearRange.to}
            onChange={(e) => setDate(e.target.value)}
            className="sm:max-w-56"
          />
        </Field>

        <Field label="Mavzu" htmlFor="lesson-topic">
          <TopicCombobox id="lesson-topic" lessons={lessons} value={lessonId} onChange={pickLesson} heldLessonIds={held} />
          {lessons.length === 0 && (
            <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">
              Bu chorak uchun darslar rejasida mavzu yo‘q. Avval «Darslar» bo‘limida mavzu qo‘shing.
            </p>
          )}
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">Dars turi</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TYPES.map((t) => {
              const Icon = t.icon
              const active = lessonType === t.id
              return (
                <label
                  key={t.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors',
                    active
                      ? t.id === 'control'
                        ? 'border-purple-500 bg-purple-50 dark:border-purple-400 dark:bg-purple-950/40'
                        : 'border-primary-500 bg-primary-50 dark:border-primary-400 dark:bg-primary-950/40'
                      : 'border-gray-200 hover:border-gray-300 dark:border-edge dark:hover:border-gray-600',
                  )}
                >
                  <input
                    type="radio"
                    name="lessonType"
                    value={t.id}
                    checked={active}
                    onChange={() => setLessonType(t.id)}
                    className="sr-only"
                  />
                  <Icon
                    size={18}
                    aria-hidden
                    className={cn(active ? (t.id === 'control' ? 'text-purple-600' : 'text-primary-600') : 'text-gray-400')}
                  />
                  <span>
                    <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">{t.label}</span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">{t.hint}</span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        {!column && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Barcha o‘quvchilar «keldi» deb belgilanadi (+2 ball). Keyin katakni bosib baho yoki yo‘qlama qo‘yasiz.
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-edge">
          <Button variant="ghost" type="button" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={saving || !lessonId}>
            {saving ? 'Saqlanmoqda…' : column ? 'O‘zgarishni saqlash' : 'Darsni ochish'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
