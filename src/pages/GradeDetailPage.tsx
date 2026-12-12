import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileCheck, Plus, Trash2 } from 'lucide-react'
import type { Lesson, LessonType } from '../types'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import Button from '../components/Button'
import Card from '../components/Card'
import Chip from '../components/Chip'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Segmented from '../components/Segmented'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { cn } from '../utils/cn'

const LESSON_TYPES: { value: LessonType; label: string; hint: string }[] = [
  { value: 'standard', label: 'Oddiy dars', hint: 'Nazariya va topshiriqlar' },
  { value: 'control', label: 'Oraliq nazorat', hint: 'BSB yoki ChSB, bahosi 2 baravar' },
  { value: 'practical', label: 'Amaliy ish', hint: 'Laboratoriya va mashqlar' },
]

export default function GradeDetailPage() {
  const params = useParams()
  const gradeParam = params.grade || params.slug
  const grade = Number(gradeParam)
  const navigate = useNavigate()
  const { canTeach, isAdmin, user } = useAuth()
  const { quarter, setQuarter } = useQuarter()
  const [selectedSubject, setSelectedSubject] = useState<string>('all')

  const [addModal, setAddModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newQuarter, setNewQuarter] = useState(quarter)
  const [newLessonType, setNewLessonType] = useState<LessonType>('standard')
  const [newSubjectId, setNewSubjectId] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [toDelete, setToDelete] = useState<Lesson | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const { data, loading, error, reload } = useFetch(async () => {
    const [lessons, quarters, subjects] = await Promise.all([
      api.getLessonsByGrade(grade),
      api.getQuarterInfos(grade),
      api.getSubjects(),
    ])
    return { lessons, quarters, subjects }
  }, [grade])

  if (loading) return <Spinner />
  if (error || !data) return <ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} />
  if (!data.lessons.length && !canTeach)
    return <EmptyState title={`${grade}-sinf uchun darslar topilmadi`} hint="Sinf raqamini tekshiring" />

  // Determine teacher's assigned subjects
  const teacherSubjectIds = Array.isArray(user?.subjectIds) && user.subjectIds.length
    ? user.subjectIds
    : user?.subjectId
      ? [user.subjectId]
      : []

  // A teacher adds lessons only in their own subjects.
  const ownSubjects = isAdmin ? data.subjects : data.subjects.filter((s) => teacherSubjectIds.includes(s.id))

  // Filter lessons by quarter and optionally by subject
  const lessons = data.lessons.filter((l) => {
    const matchesQuarter = l.quarter === quarter
    const matchesSubject = selectedSubject === 'all' || l.subjectId === selectedSubject
    return matchesQuarter && matchesSubject
  })

  const skills = data.quarters.find((q) => q.quarter === quarter)?.skills ?? []

  const openAdd = () => {
    setNewTitle('')
    setNewQuarter(quarter)
    setNewLessonType('standard')
    setSaveError(null)
    setNewSubjectId(ownSubjects[0]?.id ?? '')
    setAddModal(true)
  }

  const submitAdd = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)

    try {
      const lesson = await api.addLesson({
        grade,
        quarter: newQuarter,
        title: newTitle.trim(),
        subjectId: newSubjectId || null,
        lessonType: newLessonType,
      })
      navigate(`/lessons/${lesson.id}`)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Saqlashda xatolik')
      setSaving(false)
    }
  }

  const canDelete = (lesson: Lesson) => isAdmin || user?.id === lesson.authorId

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await api.deleteLesson(toDelete.id)
      setToDelete(null)
      reload()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'O‘chirishda xatolik')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <Link
        to="/lessons"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-300"
      >
        <ArrowLeft size={15} /> Barcha sinflar
      </Link>

      <PageHeader
        title={`${grade}-sinf darslari`}
        subtitle={`O‘quv yili uchun ${data.lessons.length} ta dars ishlanmasi`}
        actions={
          canTeach && (
            <Button onClick={openAdd}>
              <Plus size={16} aria-hidden /> Dars qo‘shish
            </Button>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Segmented
          label="Chorak"
          value={quarter}
          onChange={setQuarter}
          options={QUARTER_NAMES.map((name, i) => ({ value: i + 1, label: name, short: name.split(' ')[0] }))}
        />
        {data.subjects.length > 0 && (
          <Select
            aria-label="Fan"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="sm:w-64!"
          >
            <option value="all">Barcha fanlar</option>
            {data.subjects.map((sub) => {
              const count = data.lessons.filter((l) => l.subjectId === sub.id && l.quarter === quarter).length
              return (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                  {count > 0 ? ` (${count})` : ''}
                </option>
              )
            })}
          </Select>
        )}
      </div>

      <div className={cn('grid grid-cols-1 items-start gap-6', skills.length > 0 && 'lg:grid-cols-[1fr_300px]')}>
        {lessons.length === 0 ? (
          <Card>
            <EmptyState
              title={`${quarter}-chorakda hali dars yo‘q`}
              hint={
                selectedSubject === 'all'
                  ? 'Birinchi mavzuni qo‘shing, ishlanma shabloni o‘zi to‘ldiriladi.'
                  : 'Bu fan bo‘yicha mavzu qo‘shing yoki boshqa fanni tanlang.'
              }
              action={canTeach && <Button onClick={openAdd}>Dars qo‘shish</Button>}
            />
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <ol>
              {lessons.map((lesson) => (
                <li
                  key={lesson.id}
                  className="group relative flex items-center gap-3 border-b border-gray-200 pr-2 pl-4 transition-colors last:border-0 hover:bg-primary-50 sm:gap-4 sm:pr-3 sm:pl-5 dark:border-edge dark:hover:bg-surface-2"
                >
                  <span className="w-7 shrink-0 text-right font-display text-xl font-semibold text-gray-500 tabular-nums dark:text-gray-400">
                    {lesson.order}
                  </span>
                  <span aria-hidden className="w-px self-stretch bg-margin/60" />
                  <div className="min-w-0 flex-1 py-3.5">
                    <Link
                      to={`/lessons/${lesson.id}`}
                      className="text-[15px] font-medium text-gray-900 after:absolute after:inset-0 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-300"
                    >
                      {lesson.title}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-gray-500 dark:text-gray-400">
                      {lesson.lessonType === 'control' && (
                        <span className="inline-flex items-center gap-1 font-medium text-purple-600 dark:text-purple-300">
                          <FileCheck size={13} aria-hidden /> Oraliq nazorat
                        </span>
                      )}
                      {lesson.lessonType === 'practical' && (
                        <span className="font-medium text-cyan-700 dark:text-cyan-300">Amaliy ish</span>
                      )}
                      {lesson.subjectName && selectedSubject === 'all' && <span>{lesson.subjectName}</span>}
                      <span>{lesson.durationMin} daqiqa</span>
                      {isAdmin && lesson.authorName && <span>{lesson.authorName}</span>}
                    </p>
                  </div>
                  {lesson.status !== 'ready' && <Chip tone="amber">Qoralama</Chip>}
                  {canDelete(lesson) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null)
                        setToDelete(lesson)
                      }}
                      aria-label={`«${lesson.title}» darsini o‘chirish`}
                      title="Darsni o‘chirish"
                      className="relative z-10 shrink-0 cursor-pointer rounded-lg p-2.5 text-gray-400 transition-colors hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-400/20 dark:hover:text-red-300"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        )}

        {skills.length > 0 && (
          <Card className="p-5">
            <h2 className="font-display text-lg leading-snug font-semibold text-gray-900 dark:text-white">
              Chorak oxirida o‘quvchi biladi
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-gray-700 marker:text-margin dark:text-gray-300">
              {skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      {/* New lesson modal */}
      <Modal
        open={addModal}
        title={`${grade}-sinfga dars qo‘shish`}
        onClose={() => setAddModal(false)}
        size="xl"
      >
        <form onSubmit={submitAdd} className="flex flex-col gap-5">
          <Field label="Mavzu">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Masalan: Scratchda o‘yin va animatsiya yaratish"
              required
              autoFocus
                          />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {ownSubjects.length > 0 ? (
              <Field label="Fan">
                <Select value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)} required>
                  {ownSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <p className="text-sm text-amber-600 dark:text-amber-300">
                Sizga hali fan biriktirilmagan. Dars qo‘shish uchun administratorga murojaat qiling.
              </p>
            )}

            <Field label="Chorak">
              <Select value={newQuarter} onChange={(e) => setNewQuarter(Number(e.target.value))}>
                {QUARTER_NAMES.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Lesson type */}
          <Field label="Dars turi" htmlFor="lesson-type">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" id="lesson-type">
              {LESSON_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setNewLessonType(t.value)}
                  aria-pressed={newLessonType === t.value}
                  className={cn(
                    'cursor-pointer rounded-lg border px-3.5 py-2.5 text-left transition-colors',
                    newLessonType === t.value
                      ? 'border-primary-600 bg-primary-50 outline outline-primary-600 dark:border-chalk dark:bg-chalk/10 dark:outline-chalk'
                      : 'border-gray-300 hover:border-gray-500 dark:border-edge dark:hover:border-gray-500',
                  )}
                >
                  <span className="block text-sm font-medium text-gray-900 dark:text-white">{t.label}</span>
                  <span className="block text-[13px] text-gray-600 dark:text-gray-300">{t.hint}</span>
                </button>
              ))}
            </div>
          </Field>

          <p className="text-sm text-gray-600 dark:text-gray-300">
            Maqsad, nazariya, topshiriqlar va uy vazifasi shablon bilan to‘ldiriladi. Ularni dars sahifasida tahrirlaysiz.
          </p>

          {saveError && (
            <div className="rounded-xl border border-red-500/30 bg-red-50/80 p-3 text-xs font-semibold text-red-700 dark:border-red-500/20 dark:bg-red-950/40 dark:text-red-300">
              {saveError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-edge">
            <Button variant="ghost" type="button" onClick={() => setAddModal(false)}>
              Bekor qilish
            </Button>
            <Button
              type="submit"
              disabled={saving || !ownSubjects.length}
              
            >
              {saving ? 'Qo‘shilmoqda…' : 'Dars qo‘shish'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal open={toDelete !== null} title="Darsni o‘chirish" onClose={() => setToDelete(null)}>
        {toDelete && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Haqiqatan ham <strong className="text-gray-900 dark:text-white">{toDelete.title}</strong> darsini
              o‘chirmoqchimisiz?
            </p>
            {deleteError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{deleteError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setToDelete(null)}>
                Bekor qilish
              </Button>
              <Button variant="danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'O‘chirilmoqda...' : 'O‘chirish'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
