import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, FileCheck, FlaskConical, Flower2, Leaf, Play, Plus, Snowflake, Sun, Trash2, X } from 'lucide-react'
import type { Lesson, LessonType } from '../types'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { useSortable, type SortGroups } from '../hooks/useSortable'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import Button from '../components/Button'
import Card, { type Tone } from '../components/Card'
import DragHandle from '../components/DragHandle'
import GradeStrip from '../components/GradeStrip'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Segmented from '../components/Segmented'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { cn } from '../utils/cn'
import { lastSubject, rememberGrade, rememberSubject } from '../utils/lessonChoice'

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

/** Up to this many subjects are side by side; more go into a list */
const MANY_SUBJECTS = 4

/** While a topic is dragged the numbers already show the new order. */
function numberOf(lessons: Lesson[], index: number): number {
  return lessons.slice(0, index + 1).filter((l) => l.subjectId === lessons[index].subjectId).length
}

export default function GradeDetailPage() {
  const params = useParams()
  const gradeParam = params.grade || params.slug
  const grade = Number(gradeParam)
  const navigate = useNavigate()
  const { canTeach, isAdmin, user } = useAuth()
  const { quarter, setQuarter } = useQuarter()
  const [chosenSubject, setChosenSubject] = useState(lastSubject)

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

  const [sortError, setSortError] = useState<string | null>(null)
  const [movedTo, setMovedTo] = useState<{ title: string; quarter: number } | null>(null)

  useEffect(() => rememberGrade(grade), [grade])

  const { data, loading, error, reload, setData } = useFetch(async () => {
    const [lessons, quarters, subjects] = await Promise.all([
      api.getLessonsByGrade(grade),
      api.getQuarterInfos(grade),
      api.getSubjects(),
    ])
    return { grade, lessons, quarters, subjects }
  }, [grade])

  const teacherSubjectIds = user?.subjectIds?.length ? user.subjectIds : user?.subjectId ? [user.subjectId] : []

  // Whoever teaches two subjects works with one at a time; someone else's topics are one more choice away.
  const subjects = data?.subjects ?? []
  const own = subjects.filter((s) => teacherSubjectIds.includes(s.id))
  const others = !own.length || (data?.lessons ?? []).some((l) => !own.some((s) => s.id === l.subjectId))
  const subjectOptions = [
    ...(isAdmin || !own.length ? subjects : own).map((s) => ({ value: s.id, label: s.name })),
    ...(isAdmin || others ? [{ value: 'all', label: 'Barcha fanlar' }] : []),
  ]
  const selectedSubject = subjectOptions.some((o) => o.value === chosenSubject)
    ? chosenSubject!
    : isAdmin || !own.length
      ? 'all'
      : own[0].id
  const chooseSubject = (id: string) => {
    rememberSubject(id)
    setChosenSubject(id)
  }

  const { data: summaries, reload: reloadSummaries } = useFetch(
    () => api.getGradeSummaries(selectedSubject === 'all' ? undefined : selectedSubject),
    [selectedSubject],
  )

  // Topics are numbered within a subject, so the subjects of a quarter follow each other.
  const subjectPlace = (id?: string | null) => data?.subjects.findIndex((s) => s.id === id) ?? -1
  const lessonsOf = (q: number) =>
    (data?.lessons ?? [])
      .filter((l) => l.quarter === q && (selectedSubject === 'all' || l.subjectId === selectedSubject))
      .sort((a, b) => subjectPlace(a.subjectId) - subjectPlace(b.subjectId) || a.order - b.order)

  const saveOrder = async (groups: SortGroups, id: string, group: string) => {
    if (!data) return
    const before = data.lessons
    const moved = before.find((l) => l.id === id)!
    const places = new Map<string, { quarter: number; order: number }>()
    for (const [q, ids] of Object.entries(groups)) {
      ids
        .filter((i) => (before.find((l) => l.id === i)?.subjectId ?? null) === (moved.subjectId ?? null))
        .forEach((i, n) => places.set(i, { quarter: Number(q), order: n + 1 }))
    }
    const show = (lessons: Lesson[]) => setData((d) => ({ ...d, lessons }))
    setSortError(null)
    setMovedTo(null)
    show(before.map((l) => ({ ...l, ...places.get(l.id) })))
    try {
      await api.orderLessons(
        Number(group),
        groups[group].filter((i) => places.has(i)),
      )
      if (Number(group) !== moved.quarter) setMovedTo({ title: moved.title, quarter: Number(group) })
    } catch (err) {
      setSortError(err instanceof Error ? err.message : 'Tartib saqlanmadi')
      show(before)
    }
  }
  const { order, listRef, listProps, dropProps, itemProps, handleProps, draggingId } = useSortable({
    groups: Object.fromEntries([1, 2, 3, 4].map((q) => [q, lessonsOf(q).map((l) => l.id)])),
    onSort: saveOrder,
    grid: true,
    ghostClass: 'rounded-xl bg-white dark:bg-surface-2',
  })

  // A teacher adds lessons only in their own subjects.
  const ownSubjects = isAdmin ? subjects : own

  const severalSubjects = new Set((data?.lessons ?? []).map((l) => l.subjectId)).size > 1

  const openAdd = (q = quarter) => {
    setNewTitle('')
    setNewQuarter(q)
    setNewLessonType('standard')
    setSaveError(null)
    // The chosen subject, or the one this grade's topics are in
    const likely = selectedSubject === 'all' ? data?.lessons.at(-1)?.subjectId : selectedSubject
    setNewSubjectId((ownSubjects.find((s) => s.id === likely) ?? ownSubjects[0])?.id ?? '')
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

  const canSort = (lesson: Lesson) => isAdmin || (canTeach && teacherSubjectIds.includes(lesson.subjectId ?? ''))
  const byId = new Map((data?.lessons ?? []).map((l) => [l.id, l]))

  const canDelete = (lesson: Lesson) => isAdmin || user?.id === lesson.authorId

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await api.deleteLesson(toDelete.id)
      setToDelete(null)
      reload()
      reloadSummaries()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'O‘chirishda xatolik')
    } finally {
      setDeleting(false)
    }
  }

  const topics = order[quarter].flatMap((id) => byId.get(id) ?? [])
  const tone = SEASONS[quarter - 1].tone
  const skills = data?.quarters.find((info) => info.quarter === quarter)?.skills ?? []
  // Another grade was picked and its topics are on the way
  const stale = data !== null && data.grade !== grade

  const subjectChoice =
    subjectOptions.length < 2 ? null : subjectOptions.length <= MANY_SUBJECTS ? (
      <Segmented label="Fan" value={selectedSubject} onChange={chooseSubject} options={subjectOptions} className="overflow-x-auto" />
    ) : (
      <Select aria-label="Fan" value={selectedSubject} onChange={(e) => chooseSubject(e.target.value)} className="sm:w-56!">
        {subjectOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    )

  return (
    <div>
      <PageHeader
        title="Darslar"
        subtitle={<p className="max-sm:hidden">Sinf va chorakni tanlang, mavzular shu yerning o‘zida chiqadi</p>}
        actions={
          <>
            {subjectChoice && <div className="max-sm:hidden">{subjectChoice}</div>}
            {canTeach && (
              <Button variant="gold" onClick={() => openAdd()}>
                <Plus size={18} aria-hidden /> Mavzu qo‘shish
              </Button>
            )}
          </>
        }
      >
        {subjectChoice && <div className="mb-3 sm:hidden">{subjectChoice}</div>}
        <GradeStrip grade={grade} summaries={summaries} />
      </PageHeader>

      {loading ? (
        <PageState>
          <Spinner />
        </PageState>
      ) : error || !data ? (
        <PageState>
          <ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} />
        </PageState>
      ) : (
        <div ref={listRef} className={cn('grid gap-4 transition-opacity lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)] xl:gap-5', stale && 'opacity-50')}>
          {/* The quarters: tabs, and places to drop a topic on */}
          <div role="group" aria-label="Chorak" className="grid grid-cols-4 gap-1 max-lg:sticky max-lg:top-16 max-lg:z-10 max-lg:rounded-2xl max-lg:bg-white max-lg:p-1.5 max-lg:shadow-lift lg:sticky lg:gap-3 max-lg:dark:bg-surface-2 lg:top-4 lg:grid-cols-1 lg:self-start">
            {SEASONS.map(({ tone: seasonTone, icon: Season }, i) => {
              const q = i + 1
              const count = order[q].length
              const ready = order[q].filter((id) => byId.get(id)?.status === 'ready').length
              const active = q === quarter
              const dropping = draggingId !== null && !active && order[q].includes(draggingId)
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setMovedTo(null)
                    setSortError(null)
                    setQuarter(q)
                  }}
                  aria-pressed={active}
                  {...dropProps(String(q))}
                  className={cn(
                    `tone-${seasonTone} relative isolate flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl p-2.5 text-left transition-[transform,box-shadow] sm:p-3.5 lg:rounded-2xl`,
                    active
                      ? 'tile on-hero max-lg:shadow-none!'
                      : 'text-gray-900 lg:bg-white lg:shadow-card lg:hover:translate-x-1 lg:hover:shadow-lift dark:text-white lg:dark:bg-surface lg:dark:shadow-[inset_0_0_0_1px_var(--color-edge)]',
                    dropping && 'scale-104 ring-3 ring-(--tone)',
                  )}
                >
                  {active && <Season size={92} strokeWidth={1.2} aria-hidden className="absolute -top-4 -right-4 -z-10 opacity-20 max-lg:hidden" />}
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl max-lg:hidden', active ? 'bg-white/20' : 'tone-fill text-white')}>
                    <Season size={22} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight max-lg:text-center">
                    <span className="block font-display text-[17px] font-extrabold sm:text-lg">
                      {QUARTER_NAMES[i].split(' ')[0]}
                      <span className="max-sm:sr-only"> chorak</span>
                    </span>
                    <span className={cn('block text-xs sm:text-[13px]', active ? 'text-white/90' : 'text-gray-600 dark:text-gray-300')}>
                      {dropping ? 'Shu yerga' : count ? `${count} mavzu` : 'bo‘sh'}
                    </span>
                    {count > 0 && (
                      <span className={cn('mt-2 block h-1.5 overflow-hidden rounded-full max-lg:hidden', active ? 'bg-black/20' : 'bg-gray-200 dark:bg-surface-3')} title={`${ready} tasi tayyor`}>
                        <span className={cn('block h-full rounded-full', active ? 'bg-white' : 'tone-bar')} style={{ width: `${(ready / count) * 100}%` }} />
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          <section aria-label={QUARTER_NAMES[quarter - 1]} className={cn(`flex min-w-0 flex-col gap-4 tone-${tone}`)}>
            {/* Beside the topics and on screen wherever the page is scrolled to */}
            {sortError && (
              <p role="alert" className="sticky top-38 z-10 lg:top-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 shadow-lift dark:border-red-900 dark:bg-[#3a1420] dark:text-red-200">
                <span className="min-w-0 flex-1">{sortError}</span>
                <button type="button" onClick={() => setSortError(null)} aria-label="Yopish" className="cursor-pointer p-1">
                  <X size={16} aria-hidden />
                </button>
              </p>
            )}
            {movedTo && (
              <p role="status" className="sticky top-38 z-10 lg:top-4 flex items-center gap-3 rounded-xl bg-white px-4 py-2.5 text-sm text-gray-700 shadow-lift dark:bg-surface-2 dark:text-gray-200">
                <Check size={18} aria-hidden className="shrink-0 text-emerald-600 dark:text-emerald-300" />
                <span className="min-w-0 flex-1">
                  «{movedTo.title}» {QUARTER_NAMES[movedTo.quarter - 1]}ka ko‘chirildi.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuarter(movedTo.quarter)
                    setMovedTo(null)
                  }}
                  className="cursor-pointer font-semibold text-primary-700 underline-offset-3 hover:underline dark:text-primary-200"
                >
                  Ko‘rish
                </button>
                <button type="button" onClick={() => setMovedTo(null)} aria-label="Yopish" className="cursor-pointer p-1 text-gray-500">
                  <X size={16} aria-hidden />
                </button>
              </p>
            )}

            {topics.length === 0 && !draggingId ? (
              <Card className="rounded-2xl!">
                <EmptyState
                  title={`${grade}-sinf, ${QUARTER_NAMES[quarter - 1]}: mavzu yo‘q`}
                  hint={canTeach ? 'Birinchi mavzuni qo‘shing, ishlanma shabloni o‘zi to‘ldiriladi.' : 'Boshqa chorak yoki sinfni tanlang.'}
                  action={
                    canTeach && (
                      <Button onClick={() => openAdd()}>
                        <Plus size={18} aria-hidden /> Mavzu qo‘shish
                      </Button>
                    )
                  }
                />
              </Card>
            ) : (
              <ol {...listProps(String(quarter))} key={`${data.grade}-${quarter}-${selectedSubject}`} className="grid auto-rows-fr gap-2.5 sm:gap-3 xl:grid-cols-2">
                {topics.map((lesson, n) => (
                  <li
                    key={lesson.id}
                    {...itemProps(lesson.id)}
                    className="tile-in group relative flex min-h-19 items-center gap-3 rounded-2xl bg-white pr-3 pl-4 shadow-card transition-shadow has-[[data-sort-handle]]:pl-1.5 hover:shadow-[0_10px_28px_color-mix(in_srgb,var(--tone)_26%,transparent)] dark:bg-surface dark:shadow-[inset_0_0_0_1px_var(--color-edge)]"
                    style={{ '--i': Math.min(n, 12) } as CSSProperties}
                  >
                    {canSort(lesson) && <DragHandle name={lesson.title} className="-mr-2 h-12 w-7" {...handleProps(lesson.id)} />}
                    <span className="tone-fill flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-xl font-extrabold text-white tabular-nums">
                      {draggingId ? numberOf(topics, n) : lesson.order}
                    </span>
                    <div className="min-w-0 flex-1 py-3 leading-snug">
                      <Link
                        to={`/lessons/${lesson.id}`}
                        className="line-clamp-2 text-[15px] font-bold text-gray-900 after:absolute after:inset-0 after:rounded-2xl dark:text-white"
                      >
                        {lesson.title}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-gray-500 dark:text-gray-400">
                        {lesson.lessonType === 'control' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-purple-600 dark:text-purple-300">
                            <FileCheck size={14} aria-hidden /> Oraliq nazorat
                          </span>
                        ) : lesson.lessonType === 'practical' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300">
                            <FlaskConical size={14} aria-hidden /> Amaliy ish
                          </span>
                        ) : (
                          <span>Oddiy dars</span>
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
                        title="Mavzuni o‘chirish"
                        className="relative z-10 -mr-1 shrink-0 cursor-pointer rounded-lg p-2.5 text-gray-400 transition hover:bg-red-100 hover:text-red-600 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 dark:hover:bg-red-400/20 dark:hover:text-red-300"
                      >
                        <Trash2 size={17} aria-hidden />
                      </button>
                    )}
                    <Link
                      to={`/lessons/${lesson.id}/presentation`}
                      aria-label={`«${lesson.title}»: ekranda ko‘rsatish`}
                      title="Ekranda ko‘rsatish"
                      className="tone-text relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--tone)_14%,transparent)] transition-colors hover:bg-[color-mix(in_srgb,var(--tone)_30%,transparent)] max-sm:hidden"
                    >
                      <Play size={17} aria-hidden className="ml-0.5 fill-current" />
                    </Link>
                  </li>
                ))}
                {canTeach && !draggingId && (
                  <li>
                    <button
                      type="button"
                      onClick={() => openAdd()}
                      className="flex h-full min-h-19 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 text-[15px] font-semibold text-gray-600 transition-colors hover:border-(--tone) hover:bg-white hover:text-gray-900 dark:border-edge dark:text-gray-300 dark:hover:bg-surface dark:hover:text-white"
                    >
                      <Plus size={19} aria-hidden /> {QUARTER_NAMES[quarter - 1]}ka mavzu qo‘shish
                    </button>
                  </li>
                )}
              </ol>
            )}

            {skills.length > 0 && (
              <Card className="rounded-2xl! p-5">
                <h2 className="star-title font-display text-base font-bold text-gray-900 dark:text-white">Chorak oxirida o‘quvchi biladi</h2>
                <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm text-gray-700 sm:grid-cols-2 dark:text-gray-200">
                  {skills.map((s) => (
                    <li key={s} className="flex gap-2.5">
                      <Check size={17} aria-hidden className="tone-text mt-0.5 shrink-0" /> {s}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </section>
        </div>
      )}

      {/* New lesson modal */}
      <Modal
        open={addModal}
        title={`${grade}-sinfga mavzu qo‘shish`}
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
              {saving ? 'Qo‘shilmoqda…' : 'Mavzu qo‘shish'}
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
