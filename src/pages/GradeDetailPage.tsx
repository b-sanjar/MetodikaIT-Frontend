import { useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Flower2, FileCheck, Leaf, Plus, Snowflake, Sun, Trash2 } from 'lucide-react'
import type { Lesson, LessonType } from '../types'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import Button from '../components/Button'
import Card, { type Tone } from '../components/Card'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Segmented from '../components/Segmented'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { cn } from '../utils/cn'

const LESSON_TYPES: { value: LessonType; label: string; hint: string }[] = [
  { value: 'standard', label: 'Oddiy dars', hint: 'Nazariya va topshiriqlar' },
  { value: 'control', label: 'Oraliq nazorat', hint: 'BSB yoki ChSB, bahosi 2 baravar' },
  { value: 'practical', label: 'Amaliy ish', hint: 'Laboratoriya va mashqlar' },
]

// The quarters run from autumn to the edge of summer.
const SEASONS: { tone: Tone; icon: typeof Leaf }[] = [
  { tone: 'orange', icon: Leaf },
  { tone: 'sky', icon: Snowflake },
  { tone: 'green', icon: Flower2 },
  { tone: 'gold', icon: Sun },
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

  if (loading) return <PageState><Spinner /></PageState>
  if (error || !data) return <PageState><ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} /></PageState>
  if (!data.lessons.length && !canTeach)
    return <PageState><EmptyState title={`${grade}-sinf uchun darslar topilmadi`} hint="Sinf raqamini tekshiring" /></PageState>

  // Determine teacher's assigned subjects
  const teacherSubjectIds = Array.isArray(user?.subjectIds) && user.subjectIds.length
    ? user.subjectIds
    : user?.subjectId
      ? [user.subjectId]
      : []

  // A teacher adds lessons only in their own subjects.
  const ownSubjects = isAdmin ? data.subjects : data.subjects.filter((s) => teacherSubjectIds.includes(s.id))

  const lessonsOf = (q: number) =>
    data.lessons.filter((l) => l.quarter === q && (selectedSubject === 'all' || l.subjectId === selectedSubject))
  const severalSubjects = new Set(data.lessons.map((l) => l.subjectId)).size > 1

  const openAdd = (q = quarter) => {
    setNewTitle('')
    setNewQuarter(q)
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
      <PageHeader
        back={{ to: '/lessons', label: 'Barcha sinflar' }}
        title={`${grade}-sinf darslari`}
        subtitle={`O‘quv yili uchun ${data.lessons.length} ta dars ishlanmasi`}
        actions={
          canTeach && (
            <Button variant="gold" onClick={() => openAdd()}>
              <Plus size={18} aria-hidden /> Dars qo‘shish
            </Button>
          )
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Segmented
            className="xl:hidden"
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
                const count = data.lessons.filter((l) => l.subjectId === sub.id).length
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
      </PageHeader>

      {/* The whole year side by side; narrower screens show one quarter at a time */}
      <div className="grid items-start gap-4 xl:grid-cols-4">
        {SEASONS.map(({ tone, icon: Season }, i) => {
          const q = i + 1
          const lessons = lessonsOf(q)
          const skills = data.quarters.find((info) => info.quarter === q)?.skills ?? []
          return (
            <section
              key={q}
              aria-label={QUARTER_NAMES[i]}
              className={cn(`tile-in tone-${tone}`, q !== quarter && 'max-xl:hidden')}
              style={{ '--i': i } as CSSProperties}
            >
              <Card className="overflow-hidden rounded-2xl!">
                <header className="tile on-hero relative isolate flex items-center gap-3 overflow-hidden px-4 py-3.5 shadow-none!">
                  <Season size={96} strokeWidth={1.2} aria-hidden className="absolute -top-5 right-8 -z-10 opacity-20" />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-xl leading-tight font-extrabold">{QUARTER_NAMES[i]}</h2>
                    <p className="text-[13px]">{lessons.length ? `${lessons.length} ta mavzu` : 'Hali mavzu yo‘q'}</p>
                  </div>
                  {canTeach && (
                    <button
                      type="button"
                      onClick={() => openAdd(q)}
                      aria-label={`${QUARTER_NAMES[i]}ga dars qo‘shish`}
                      title="Shu chorakka dars qo‘shish"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white/20 transition-colors hover:bg-white/35"
                    >
                      <Plus size={20} aria-hidden />
                    </button>
                  )}
                </header>

                {lessons.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                    {selectedSubject === 'all'
                      ? 'Birinchi mavzuni qo‘shing, ishlanma shabloni o‘zi to‘ldiriladi.'
                      : 'Bu fan bo‘yicha mavzu yo‘q.'}
                  </p>
                ) : (
                  <ol>
                    {lessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="group relative flex items-center gap-3 border-b border-gray-200 pr-1.5 pl-3 transition-colors last:border-0 hover:bg-[color-mix(in_srgb,var(--tone)_9%,transparent)] dark:border-edge"
                      >
                        <span className="tone-fill flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[15px] font-extrabold text-white tabular-nums transition-transform group-hover:scale-110">
                          {lesson.order}
                        </span>
                        <div className="min-w-0 flex-1 py-2.5 leading-snug">
                          <Link
                            to={`/lessons/${lesson.id}`}
                            className="text-sm font-semibold text-gray-900 after:absolute after:inset-0 dark:text-white"
                          >
                            {lesson.title}
                          </Link>
                          <p className="flex flex-wrap gap-x-3 text-[13px] text-gray-500 dark:text-gray-400">
                            {lesson.lessonType === 'control' && (
                              <span className="inline-flex items-center gap-1 font-semibold text-purple-600 dark:text-purple-300">
                                <FileCheck size={13} aria-hidden /> Oraliq nazorat
                              </span>
                            )}
                            {lesson.lessonType === 'practical' && (
                              <span className="font-semibold text-cyan-700 dark:text-cyan-300">Amaliy ish</span>
                            )}
                            {severalSubjects && selectedSubject === 'all' && lesson.subjectName && <span>{lesson.subjectName}</span>}
                            {lesson.status !== 'ready' && <span className="font-semibold text-amber-600 dark:text-amber-300">Qoralama</span>}
                          </p>
                        </div>
                        {canDelete(lesson) && (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null)
                              setToDelete(lesson)
                            }}
                            aria-label={`«${lesson.title}» darsini o‘chirish`}
                            title="Darsni o‘chirish"
                            className="relative z-10 shrink-0 cursor-pointer rounded-lg p-2.5 text-gray-400 transition hover:bg-red-100 hover:text-red-600 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 dark:hover:bg-red-400/20 dark:hover:text-red-300"
                          >
                            <Trash2 size={16} aria-hidden />
                          </button>
                        )}
                      </li>
                    ))}
                  </ol>
                )}

                {skills.length > 0 && (
                  <div className="border-t border-gray-200 px-4 py-3.5 dark:border-edge">
                    <h3 className="star-title text-sm font-bold text-gray-900 dark:text-white">Chorak oxirida o‘quvchi biladi</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-gray-600 dark:text-gray-300">
                      {skills.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            </section>
          )
        })}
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
                      ? 'border-primary-600 bg-primary-50 outline outline-primary-600 dark:border-primary-400 dark:bg-primary-400/10 dark:outline-primary-400'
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
            <div className="text-sm text-red-600 dark:text-red-300" role="alert">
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
