import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, FileDown, Pencil, Presentation, Trash2 } from 'lucide-react'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { cn } from '../utils/cn'
import { formatDateLong, todayISO } from '../utils/format'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import { Field, Input, Select, Textarea } from '../components/Field'
import { ErrorState, PageState, Spinner } from '../components/States'
import type { Lesson, LessonStatus, LessonType } from '../types'
import type { ReactNode } from 'react'

interface EditState {
  title: string
  objective: string
  theory: string
  practice: string
  homework: string
  equipment: string
  outcomes: string
  durationMin: string
  status: LessonStatus
  lessonType: LessonType
}

const toLines = (arr: string[]) => arr.join('\n')
const fromLines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

function editStateFrom(lesson: Lesson): EditState {
  return {
    title: lesson.title,
    objective: lesson.objective,
    theory: toLines(lesson.theory),
    practice: toLines(lesson.practice),
    homework: lesson.homework,
    equipment: toLines(lesson.equipment),
    outcomes: toLines(lesson.outcomes),
    durationMin: String(lesson.durationMin),
    status: lesson.status,
    lessonType: lesson.lessonType || 'standard',
  }
}

const MARK = 'rounded-md bg-white/16 px-2 py-0.5 text-sm font-semibold text-white'

/** The lesson plan on paper: the browser's "Save as PDF" renders this layout. Empty parts are left out. */
function PrintDoc({ lesson }: { lesson: Lesson }) {
  const parts: [string, ReactNode][] = []
  if (lesson.objective) parts.push(['Dars maqsadi', <p>{lesson.objective}</p>])
  if (lesson.equipment.length) parts.push(['Kerakli jihozlar', <p>{lesson.equipment.join(', ')}</p>])
  if (lesson.theory.length) parts.push(['Nazariy qism', lesson.theory.map((p, i) => <p key={i}>{p}</p>)])
  if (lesson.practice.length)
    parts.push([
      'Amaliy topshiriqlar',
      <ol>
        {lesson.practice.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ol>,
    ])
  if (lesson.homework) parts.push(['Uy vazifasi', <p>{lesson.homework}</p>])
  if (lesson.outcomes.length)
    parts.push([
      'Kutilgan natijalar',
      <ul>
        {lesson.outcomes.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>,
    ])

  return (
    <article className="print-doc hidden print:block">
      <header>
        <div className="pd-top">
          <span>Maktab Metodikasi</span>
          <span>{formatDateLong(todayISO())}</span>
        </div>
        <h1>{lesson.title}</h1>
        <p className="pd-facts">
          {[
            `${lesson.grade}-sinf`,
            lesson.subjectName,
            `${QUARTER_NAMES[lesson.quarter - 1]}, ${lesson.order}-dars`,
            `${lesson.durationMin} daqiqa`,
            lesson.lessonType === 'control' ? 'Oraliq nazorat' : lesson.lessonType === 'practical' ? 'Amaliy ish' : '',
            lesson.authorName && `Muallif: ${lesson.authorName}`,
          ]
            .filter(Boolean)
            .map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
        </p>
      </header>
      {parts.map(([title, body]) => (
        <section key={title}>
          <h2>{title}</h2>
          <div>{body}</div>
        </section>
      ))}
    </article>
  )
}

/** The player's address for a YouTube link, so the video plays on the page itself. */
function youtubeEmbed(url: string): string | null {
  const id = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)?.[1]
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null
}

/** `aside`: a short part in a card of its own */
function Section({ title, empty, aside, children }: { title: string; empty?: boolean; aside?: boolean; children: ReactNode }) {
  return (
    <section
      className={cn(
        'grid gap-x-8 gap-y-2',
        !aside && 'border-b border-gray-200 py-6 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[11rem_1fr] dark:border-edge',
      )}
    >
      <h2 className="star-title font-display text-lg leading-snug font-bold text-gray-900 dark:text-white">{title}</h2>
      <div className="max-w-[70ch] text-[15px] leading-relaxed text-gray-700 dark:text-gray-200">
        {empty ? <p className="text-gray-500 dark:text-gray-400">Hali yozilmagan</p> : children}
      </div>
    </section>
  )
}

export default function LessonPage() {
  const params = useParams()
  const id = params.id || params.slug
  const navigate = useNavigate()
  const { isAdmin, user } = useAuth()
  const { data: lesson, loading, error, reload, setData } = useFetch(() => api.getLesson(id!), [id])

  const [videoModal, setVideoModal] = useState(false)
  const [videoInput, setVideoInput] = useState('')
  const [edit, setEdit] = useState<EditState | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [deleteModal, setDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (loading) return <PageState><Spinner /></PageState>
  if (error || !lesson) return <PageState><ErrorState message={error ?? 'Dars topilmadi'} onRetry={reload} /></PageState>

  const embed = youtubeEmbed(lesson.videoUrl)

  const canDelete = isAdmin || user?.id === lesson.authorId
  // The author, or any teacher of the same subject
  const canEdit = canDelete || (!!lesson.subjectId && (user?.subjectIds ?? []).includes(lesson.subjectId))

  const confirmDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await api.deleteLesson(lesson.id)
      navigate(`/lessons/${lesson.grade}`)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'O‘chirishda xatolik')
      setDeleting(false)
    }
  }

  // Print in light theme regardless of the current mode, then restore.
  // The browser dialog's "Save as PDF" destination produces the PDF file.
  const printLesson = () => {
    const wasDark = document.documentElement.classList.contains('dark')
    if (wasDark) document.documentElement.classList.remove('dark')
    window.print()
    if (wasDark) document.documentElement.classList.add('dark')
  }

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!edit) return
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await api.updateLesson(lesson.id, {
        title: edit.title.trim(),
        objective: edit.objective.trim(),
        theory: fromLines(edit.theory),
        practice: fromLines(edit.practice),
        homework: edit.homework.trim(),
        equipment: fromLines(edit.equipment),
        outcomes: fromLines(edit.outcomes),
        durationMin: Math.max(1, Number(edit.durationMin) || 45),
        status: edit.status,
        lessonType: edit.lessonType,
      })
      setData(() => updated)
      setEdit(null)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  const saveVideo = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await api.updateLesson(lesson.id, { videoUrl: videoInput.trim() })
      setData(() => updated)
      setVideoModal(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="print:animate-none">
      <PrintDoc lesson={lesson} />

      <div className="print:hidden">
      <PageHeader
        back={{ to: `/lessons/${lesson.grade}`, label: `${lesson.grade}-sinf darslari` }}
        title={lesson.title}
        subtitle={
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>
              {QUARTER_NAMES[lesson.quarter - 1]}, {lesson.order}-dars
            </span>
            <span>{lesson.durationMin} daqiqa</span>
            {lesson.subjectName && <span>{lesson.subjectName}</span>}
            {isAdmin && lesson.authorName && <span>Muallif: {lesson.authorName}</span>}
            {lesson.lessonType === 'control' && <span className={MARK}>Oraliq nazorat</span>}
            {lesson.lessonType === 'practical' && <span className={MARK}>Amaliy ish</span>}
            {lesson.status !== 'ready' && <span className={MARK}>Qoralama</span>}
          </p>
        }
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="gold" onClick={() => navigate(`/lessons/${lesson.id}/presentation`)}>
            <Presentation size={17} aria-hidden /> Taqdimotni boshlash
          </Button>
          {canEdit && (
            <Button
              variant="glass"
              onClick={() => {
                setEdit(editStateFrom(lesson))
                setSaveError(null)
              }}
            >
              <Pencil size={16} aria-hidden /> Tahrirlash
            </Button>
          )}
          <Button variant="glass" onClick={printLesson} title="Ochilgan oynada «PDF sifatida saqlash»ni tanlang">
            <FileDown size={17} aria-hidden /> PDF saqlash
          </Button>
          {canDelete && (
            <Button
              variant="glass"
              onClick={() => {
                setDeleteError(null)
                setDeleteModal(true)
              }}
            >
              <Trash2 size={16} aria-hidden /> O‘chirish
            </Button>
          )}
        </div>
      </PageHeader>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)]">
        <Card className="p-5 sm:p-8">
            <Section title="Dars maqsadi" empty={!lesson.objective}>
              <p>{lesson.objective}</p>
            </Section>

            <Section title="Nazariy qism" empty={!lesson.theory.length}>
              <div className="space-y-3">
                {lesson.theory.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Section>

            <Section title="Amaliy topshiriqlar" empty={!lesson.practice.length}>
              <ol className="list-decimal space-y-2 pl-5 marker:font-bold marker:text-primary-600 dark:marker:text-primary-300">
                {lesson.practice.map((p, i) => (
                  <li key={i} className="pl-1.5">
                    {p}
                  </li>
                ))}
              </ol>
            </Section>
        </Card>
        <div className="grid gap-5 md:max-xl:grid-cols-2">
          <Card className="tone-violet p-5">
            <Section aside title="Video">
              {embed && (
                <iframe
                  src={embed}
                  title={`${lesson.title}: video`}
                  loading="lazy"
                  allow="fullscreen; picture-in-picture"
                  className="mb-3 aspect-video w-full rounded-xl"
                />
              )}
              {lesson.videoUrl ? (
                <a
                  href={lesson.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block font-medium break-all text-primary-600 underline underline-offset-3 hover:text-primary-700 dark:text-primary-300"
                >
                  {lesson.videoUrl}
                </a>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">Video biriktirilmagan</p>
              )}
              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    setVideoInput(lesson.videoUrl)
                    setSaveError(null)
                    setVideoModal(true)
                  }}
                >
                  {lesson.videoUrl ? 'Havolani o‘zgartirish' : 'Video biriktirish'}
                </Button>
              )}
            </Section>
          </Card>
          <Card className="tone-teal p-5">
            <Section aside title="Kerakli jihozlar" empty={!lesson.equipment.length}>
              <p>{lesson.equipment.join(', ')}</p>
            </Section>
          </Card>
          <Card className="tone-orange p-5">
            <Section aside title="Uy vazifasi" empty={!lesson.homework}>
              <p>{lesson.homework}</p>
            </Section>
          </Card>
          <Card className="tone-green p-5">
            <Section aside title="Kutilgan natijalar" empty={!lesson.outcomes.length}>
              <ul className="space-y-2">
                {lesson.outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2.5">
                    <Check size={17} className="mt-1 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden /> {o}
                  </li>
                ))}
              </ul>
            </Section>
          </Card>
        </div>
      </div>

      <Modal
        open={edit !== null}
        title="Darsni tahrirlash"
        onClose={() => setEdit(null)}
        size="2xl"
      >
        {edit && (
          <form onSubmit={saveEdit} className="flex flex-col gap-4">
            <Field label="Dars mavzusi">
              <Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required />
            </Field>
            <Field label="Dars maqsadi">
              <Textarea
                value={edit.objective}
                onChange={(e) => setEdit({ ...edit, objective: e.target.value })}
                required
              />
            </Field>
            <Field label="Nazariy qism, har bir abzats alohida qatorda">
              <Textarea
                value={edit.theory}
                onChange={(e) => setEdit({ ...edit, theory: e.target.value })}
                className="min-h-40"
                required
              />
            </Field>
            <Field label="Amaliy topshiriqlar, har biri alohida qatorda">
              <Textarea
                value={edit.practice}
                onChange={(e) => setEdit({ ...edit, practice: e.target.value })}
                required
              />
            </Field>
            <Field label="Uy vazifasi">
              <Textarea
                value={edit.homework}
                onChange={(e) => setEdit({ ...edit, homework: e.target.value })}
                required
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Kerakli jihozlar, har biri alohida qatorda">
                <Textarea
                  value={edit.equipment}
                  onChange={(e) => setEdit({ ...edit, equipment: e.target.value })}
                />
              </Field>
              <Field label="Kutilgan natijalar, har biri alohida qatorda">
                <Textarea
                  value={edit.outcomes}
                  onChange={(e) => setEdit({ ...edit, outcomes: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Dars davomiyligi (daqiqa)">
                <Input
                  type="number"
                  min={1}
                  max={90}
                  value={edit.durationMin}
                  onChange={(e) => setEdit({ ...edit, durationMin: e.target.value })}
                />
              </Field>
              <Field label="Dars turi">
                <Select
                  value={edit.lessonType}
                  onChange={(e) => setEdit({ ...edit, lessonType: e.target.value as LessonType })}
                >
                  <option value="standard">Oddiy dars</option>
                  <option value="control">Oraliq nazorat (BSB/ChSB)</option>
                  <option value="practical">Amaliy mashg‘ulot</option>
                </Select>
              </Field>
              <Field label="Holati">
                <Select
                  value={edit.status}
                  onChange={(e) => setEdit({ ...edit, status: e.target.value as LessonStatus })}
                >
                  <option value="ready">Tayyor ishlanma</option>
                  <option value="draft">Qoralama</option>
                </Select>
              </Field>
            </div>
            {saveError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{saveError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" type="button" onClick={() => setEdit(null)}>
                Bekor qilish
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Saqlash'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={videoModal} title="Video biriktirish" onClose={() => setVideoModal(false)}>
        <form onSubmit={saveVideo} className="flex flex-col gap-4">
          <Field label="Video havolasi">
            <Input
              value={videoInput}
              onChange={(e) => setVideoInput(e.target.value)}
              placeholder="https://..."
              type="url"
            />
          </Field>
          {saveError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{saveError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={() => setVideoModal(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteModal} title="Darsni o‘chirish" onClose={() => setDeleteModal(false)}>
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            «{lesson.title}» darsini butunlay o‘chirmoqchimisiz? Bu amalni qaytarib bo‘lmaydi.
          </p>
          {deleteError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{deleteError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={() => setDeleteModal(false)}>
              Bekor qilish
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deleting}>
              <Trash2 size={15} /> {deleting ? 'O‘chirilmoqda...' : 'O‘chirish'}
            </Button>
          </div>
        </div>
      </Modal>
      </div>
    </div>
  )
}
