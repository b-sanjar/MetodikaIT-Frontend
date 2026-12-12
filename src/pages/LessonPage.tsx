import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, FileDown, Pencil, Presentation, Trash2 } from 'lucide-react'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { formatDateLong, todayISO } from '../utils/format'
import Button from '../components/Button'
import Card from '../components/Card'
import Chip from '../components/Chip'
import Modal from '../components/Modal'
import { Field, Input, Select, Textarea } from '../components/Field'
import { ErrorState, Spinner } from '../components/States'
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

/** Print-only lesson document — the browser's "Save as PDF" renders this layout. */
function PrintDoc({ lesson }: { lesson: Lesson }) {
  const sections: { num: string; title: string; body: ReactNode }[] = [
    {
      num: '01',
      title: 'Dars maqsadi',
      body: (
        <div className="pd-callout">
          <p>{lesson.objective}</p>
        </div>
      ),
    },
    {
      num: '02',
      title: 'Nazariy qism',
      body: (
        <div className="pd-prose">
          {lesson.theory.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      ),
    },
    {
      num: '03',
      title: 'Amaliy topshiriqlar',
      body: (
        <ol className="pd-list">
          {lesson.practice.map((p, i) => (
            <li key={i}>
              <span className="pd-num">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      ),
    },
    {
      num: '04',
      title: 'Uy vazifasi',
      body: (
        <div className="pd-callout pd-callout--amber">
          <p>{lesson.homework}</p>
        </div>
      ),
    },
  ]

  return (
    <article className="print-doc hidden print:block">
      <header>
        <div className="pd-brand">
          <span className="pd-logo">{lesson.subjectName ? lesson.subjectName.slice(0, 2).toUpperCase() : 'MET'}</span>
          <div>
            <p className="pd-brand-name">Maktab Metodikasi</p>
            <p className="pd-brand-sub">{lesson.subjectName ? `${lesson.subjectName} fanidan dars ishlanmasi` : 'Dars ishlanmasi'}</p>
          </div>
          <span className="pd-date">{formatDateLong(todayISO())}</span>
        </div>
        <h1 className="pd-title">{lesson.title}</h1>
        <div className="pd-meta">
          {[
            ['Sinf', `${lesson.grade}-sinf`],
            ['Chorak', QUARTER_NAMES[lesson.quarter - 1]],
            ['Dars tartibi', `${lesson.order}-dars`],
            ['Davomiyligi', `${lesson.durationMin} daqiqa`],
            ['Muallif', lesson.authorName],
            ['Holati', lesson.status === 'ready' ? 'Tayyor ishlanma' : 'Qoralama'],
          ].map(([label, value]) => (
            <div key={label} className="pd-meta-cell">
              <p className="pd-meta-label">{label}</p>
              <p className="pd-meta-value">{value}</p>
            </div>
          ))}
        </div>
      </header>

      {sections.map((s) => (
        <section key={s.num} className="pd-section">
          <div className="pd-sec-head">
            <span className="pd-sec-num">{s.num}</span>
            <h2 className="pd-sec-title">{s.title}</h2>
          </div>
          {s.body}
        </section>
      ))}

      <div className="pd-cols">
        <div className="pd-panel">
          <h3 className="pd-panel-title">Kerakli jihozlar</h3>
          <ul className="pd-list">
            {lesson.equipment.map((e) => (
              <li key={e}>
                <span className="pd-dot" />
                <span>{e}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="pd-panel">
          <h3 className="pd-panel-title">Kutilgan natijalar</h3>
          <ul className="pd-list">
            {lesson.outcomes.map((o) => (
              <li key={o}>
                <span className="pd-check">✓</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="pd-foot">
        <span>Metodika IT platformasida tayyorlandi</span>
        <span>
          {lesson.grade}-sinf · {QUARTER_NAMES[lesson.quarter - 1]} · {lesson.order}-dars
        </span>
      </footer>
    </article>
  )
}

function Section({ title, empty, children }: { title: string; empty?: boolean; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-2 border-b border-gray-200 py-6 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[10rem_1fr] dark:border-edge">
      <h2 className="font-display text-lg leading-snug font-semibold text-gray-900 dark:text-white">{title}</h2>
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
  const { canTeach, isAdmin, user } = useAuth()
  const { data: lesson, loading, error, reload, setData } = useFetch(() => api.getLesson(id!), [id])

  const [videoModal, setVideoModal] = useState(false)
  const [videoInput, setVideoInput] = useState('')
  const [edit, setEdit] = useState<EditState | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [deleteModal, setDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (loading) return <Spinner />
  if (error || !lesson) return <ErrorState message={error ?? 'Dars topilmadi'} onRetry={reload} />

  const canDelete = isAdmin || user?.id === lesson.authorId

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
      <Link
        to={`/lessons/${lesson.grade}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-300"
      >
        <ArrowLeft size={15} /> {lesson.grade}-sinf darslari
      </Link>

      <header className="mb-6">
        <h1 className="max-w-3xl font-display text-[28px] leading-tight font-semibold text-gray-900 sm:text-4xl dark:text-white">
          {lesson.title}
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[15px] text-gray-600 dark:text-gray-300">
          <span>
            {QUARTER_NAMES[lesson.quarter - 1]}, {lesson.order}-dars
          </span>
          <span>{lesson.durationMin} daqiqa</span>
          {lesson.subjectName && <span>{lesson.subjectName}</span>}
          {isAdmin && lesson.authorName && <span>Muallif: {lesson.authorName}</span>}
          {lesson.lessonType === 'control' && <Chip tone="purple">Oraliq nazorat</Chip>}
          {lesson.lessonType === 'practical' && <Chip tone="primary">Amaliy ish</Chip>}
          {lesson.status !== 'ready' && <Chip tone="amber">Qoralama</Chip>}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => navigate(`/lessons/${lesson.id}/presentation`)}>
            <Presentation size={17} aria-hidden /> Taqdimotni boshlash
          </Button>
          {canTeach && (
            <Button
              variant="outline"
              onClick={() => {
                setEdit(editStateFrom(lesson))
                setSaveError(null)
              }}
            >
              <Pencil size={16} aria-hidden /> Tahrirlash
            </Button>
          )}
          <Button variant="outline" onClick={printLesson} title="Ochilgan oynada «PDF sifatida saqlash»ni tanlang">
            <FileDown size={17} aria-hidden /> PDF saqlash
          </Button>
          {canDelete && (
            <Button
              variant="ghost"
              onClick={() => {
                setDeleteError(null)
                setDeleteModal(true)
              }}
            >
              <Trash2 size={16} aria-hidden /> O‘chirish
            </Button>
          )}
        </div>
      </header>

      <Card className="p-5 sm:p-8">
        <Section title="Dars maqsadi" empty={!lesson.objective}>
          <p>{lesson.objective}</p>
        </Section>

        <Section title="Kerakli jihozlar" empty={!lesson.equipment.length}>
          <p>{lesson.equipment.join(', ')}</p>
        </Section>

        <Section title="Nazariy qism" empty={!lesson.theory.length}>
          <div className="space-y-3">
            {lesson.theory.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Section>

        <Section title="Video">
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
          {canTeach && (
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

        <Section title="Amaliy topshiriqlar" empty={!lesson.practice.length}>
          <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-gray-500">
            {lesson.practice.map((p, i) => (
              <li key={i} className="pl-1.5">
                {p}
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Uy vazifasi" empty={!lesson.homework}>
          <p>{lesson.homework}</p>
        </Section>

        <Section title="Kutilgan natijalar" empty={!lesson.outcomes.length}>
          <ul className="space-y-2">
            {lesson.outcomes.map((o) => (
              <li key={o} className="flex items-start gap-2.5">
                <Check size={17} className="mt-1 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden /> {o}
              </li>
            ))}
          </ul>
        </Section>
      </Card>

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
