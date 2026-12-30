import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Link2, Pencil, Plus, Search } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Button from '../components/Button'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import NameInput from '../components/NameInput'
import RankGem from '../components/RankGem'
import Segmented from '../components/Segmented'
import StudentCard from '../components/StudentCard'
import StudentEditModal from '../components/StudentEditModal'
import StudentProfileModal from '../components/StudentProfileModal'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { positionOf, rankFor } from '../utils/gamification'
import type { Student } from '../types'
import { byClass, classLabel } from '../utils/classes'

const VIEW_KEY = 'mit:students_view'
type View = 'cards' | 'list'

interface FormState {
  name: string
  classId: string
}

const COPY_BUTTON =
  'inline-flex h-9 cursor-pointer items-center rounded-lg px-2 align-middle text-gray-600 tabular-nums transition-colors hover:bg-primary-100 hover:text-primary-700 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white'

export default function StudentsPage() {
  const { isAdmin, user } = useAuth()
  // The open profile (and the class to start with) are in the address, so the quick search and the home page can link to it.
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState(() => params.get('class') ?? 'all')
  const [view, setView] = useState<View>(() => {
    const saved = localStorage.getItem(VIEW_KEY)
    if (saved === 'cards' || saved === 'list') return saved
    // On a phone the cards of a whole school are a long way to scroll
    return window.innerWidth < 640 ? 'list' : 'cards'
  })
  const [form, setForm] = useState<FormState | null>(null)
  const [editing, setEditing] = useState<Student | null>(null)
  const viewingId = params.get('student')
  const setViewingId = (id: string | null) => setParams(id ? { student: id } : {}, { replace: true })
  const [copied, setCopied] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, loading, error, reload, setData } = useFetch(async () => {
    const [students, classes, badgeDefs] = await Promise.all([
      api.getStudents(),
      api.getClasses(),
      api.getBadgeDefs(),
    ])
    return { students, classes, badgeDefs }
  })

  const filtered = useMemo(() => {
    if (!data) return []
    return data.students
      .filter((s) => (classFilter === 'all' ? true : s.classId === classFilter))
      .filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [data, query, classFilter])

  if (loading) return <PageState><Spinner /></PageState>
  if (error || !data) return <PageState><ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} /></PageState>

  // Permission check: only admin, class teacher (rahbar) or tutor can manage students of a class
  const canManageClass = (classId: string) => {
    if (isAdmin) return true
    const c = data.classes.find((k) => k.id === classId)
    return c?.teacherId === user?.id || c?.tutorId === user?.id
  }

  const manageableClasses = data.classes.filter(
    (c) => isAdmin || c.teacherId === user?.id || c.tutorId === user?.id
  )
  const canAddStudent = manageableClasses.length > 0

  const copy = (key: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  const isLeader = (s: Student) => data.classes.some((c) => c.id === s.classId && c.leaderId === s.id)

  const classOf = (id: string) => data.classes.find((k) => k.id === id)
  const className = (id: string) => {
    const c = classOf(id)
    return c ? `${c.grade}-«${c.letter}»` : '—'
  }

  const groups = [...[...data.classes].sort(byClass), undefined].flatMap((klass) => {
    const students = filtered.filter((s) => (klass ? s.classId === klass.id : !classOf(s.classId)))
    return students.length ? [{ klass, students }] : []
  })

  const viewing = data.students.find((s) => s.id === viewingId) ?? null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    setSaving(true)
    setActionError(null)
    try {
      const saved = await api.saveStudent({ name: form.name.trim(), classId: form.classId })
      setData((prev) => ({
        ...prev,
        students: [...prev.students, saved],
      }))
      setForm(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="O‘quvchilar"
        subtitle={`${data.students.length} o‘quvchi`}
        actions={
          canAddStudent && (
            <Button
              variant="gold"
              onClick={() => {
                setForm({ name: '', classId: manageableClasses[0]?.id ?? '' })
                setActionError(null)
              }}
            >
              <Plus size={18} aria-hidden /> O‘quvchi qo‘shish
            </Button>
          )
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 lg:max-w-xl">
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-gray-400" aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="O‘quvchini qidirish"
              placeholder="Ism bo‘yicha qidirish"
              className="pl-10.5"
            />
          </div>
          <Segmented
            label="Ko‘rinish"
            value={view}
            onChange={(v) => {
              localStorage.setItem(VIEW_KEY, v)
              setView(v)
            }}
            options={[
              { value: 'cards', label: 'Kartalar' },
              { value: 'list', label: 'Ro‘yxat' },
            ]}
            className="max-sm:order-last"
          />
          <Select aria-label="Sinf" value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="sm:w-52!">
            <option value="all">Barcha sinflar</option>
            {user?.role === 'teacher' && manageableClasses.length > 0 ? (
              <>
                <optgroup label="Mening sinflarim">
                  {manageableClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.grade}-«{c.letter}» sinf
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Boshqa sinflar">
                  {data.classes
                    .filter((c) => !manageableClasses.some((m) => m.id === c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.grade}-«{c.letter}» sinf
                      </option>
                    ))}
                </optgroup>
              </>
            ) : (
              data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.grade}-«{c.letter}» sinf
                </option>
              ))
            )}
          </Select>
        </div>
      </PageHeader>

      {view === 'cards' && filtered.length > 0 ? (
        <div className="flex flex-col gap-6">
          {groups.map(({ klass, students }) => (
            <section key={klass?.id ?? 'none'} aria-label={klass ? `${classLabel(klass)} sinf` : 'Sinfsiz'}>
              <h2 className="relative mb-3 flex w-fit items-center gap-3 rounded-xl bg-white py-1.5 pr-4 pl-1.5 shadow-card dark:bg-surface-2">
                {klass && <ClassBadge klass={klass} className="h-9 min-w-15 px-2.5 text-base" />}
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{students.length} o‘quvchi</span>
              </h2>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))] gap-3">
                {students.map((s) => (
                  <li key={s.id}>
                    <StudentCard
                      student={s}
                      klass={klass}
                      copied={copied}
                      onCopy={copy}
                      onOpen={() => setViewingId(s.id)}
                      onEdit={canManageClass(s.classId) ? () => setEditing(s) : undefined}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : !filtered.length ? (
        <Card>
          <EmptyState title="O‘quvchi topilmadi" hint="Ismni yoki sinfni o‘zgartirib ko‘ring." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="border-b border-gray-200 text-left text-[13px] text-gray-600 dark:border-edge dark:text-gray-300">
                <th className="py-2.5 pr-2 pl-4 font-medium sm:pl-5">O‘quvchi</th>
                <th className="hidden px-2 py-2.5 font-medium sm:table-cell">Sinf</th>
                <th className="hidden px-2 py-2.5 font-medium sm:table-cell">Ota-ona kodi</th>
                <th className="px-2 py-2.5 text-right font-medium">Ball</th>
                {canAddStudent && (
                  <th className="w-14">
                    <span className="sr-only">Tahrirlash</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setViewingId(s.id)}
                  className="cursor-pointer transition-colors hover:bg-primary-50 dark:hover:bg-surface-2 border-b border-gray-200 last:border-0 dark:border-edge"
                >
                  <td className="py-2 pr-2 pl-4 sm:pl-5">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} size="sm" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          className="cursor-pointer text-left font-semibold text-gray-900 dark:text-white"
                          onClick={(e) => {
                            e.stopPropagation()
                            setViewingId(s.id)
                          }}
                        >
                          {s.name}
                        </button>
                        <p className="text-[13px] text-gray-600 dark:text-gray-300">
                          <span className="sm:hidden">{className(s.classId)} sinf</span>
                          {isLeader(s) && <span className="text-amber-600 max-sm:ml-2 dark:text-amber-300">sinf sardori</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-2 py-2 sm:table-cell">
                    {classOf(s.classId) && <ClassBadge klass={classOf(s.classId)!} className="h-8 min-w-14 px-2 text-[13px]" />}
                  </td>
                  <td className="hidden px-2 py-2 whitespace-nowrap sm:table-cell" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => copy(`${s.id}-code`, s.code || s.id)}
                      title="Kodni nusxalash"
                      className={COPY_BUTTON}
                    >
                      {copied === `${s.id}-code` ? 'Nusxalandi' : s.code || s.id}
                    </button>
                    <button
                      type="button"
                      onClick={() => copy(`${s.id}-link`, `${window.location.origin}/parents?code=${s.code || s.id}`)}
                      aria-label={`${s.name}: ota-ona havolasini nusxalash`}
                      title="Ota-ona havolasini nusxalash"
                      className={COPY_BUTTON}
                    >
                      {copied === `${s.id}-link` ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
                    </button>
                  </td>
                  <td className="px-2 py-2 tone-text text-right font-display text-lg font-extrabold tabular-nums">
                    <span className="inline-flex items-center gap-2" title={rankFor(s.points).name}>
                      {s.points}
                      <RankGem rank={rankFor(s.points)} size={26} />
                    </span>
                  </td>
                  {canAddStudent && (
                    <td className="py-2 pr-2 text-right" onClick={(e) => e.stopPropagation()}>
                      {canManageClass(s.classId) && (
                        <button
                          type="button"
                          onClick={() => setEditing(s)}
                          aria-label={`Tahrirlash: ${s.name}`}
                          title="Tahrirlash yoki o‘chirish"
                          className="cursor-pointer rounded-lg p-2.5 text-gray-400 transition-colors hover:bg-primary-100 hover:text-primary-700 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Pencil size={16} aria-hidden />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <StudentProfileModal
        student={viewing}
        position={viewing ? positionOf(viewing, data.students) : 0}
        classLabel={viewing ? className(viewing.classId) : ''}
        badgeDefs={data.badgeDefs}
        onClose={() => setViewingId(null)}
        onStudentUpdated={(updated) => {
          setData((prev) => ({
            ...prev,
            students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
          }))
        }}
      />

      {editing && (
        <StudentEditModal
          student={editing}
          classes={data.classes}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setData((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === saved.id ? saved : s)) }))
            setEditing(null)
          }}
          onDeleted={(id) => {
            setData((prev) => ({ ...prev, students: prev.students.filter((s) => s.id !== id) }))
            setEditing(null)
          }}
        />
      )}

      <Modal open={form !== null} title="O‘quvchi qo‘shish" onClose={() => setForm(null)}>
        {form && (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label="Familiya va ism" htmlFor="new-student-name">
              <NameInput id="new-student-name" value={form.name} onChange={(name) => setForm({ ...form, name })} />
            </Field>
            <Field label="Sinf">
              <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                {manageableClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.grade}-«{c.letter}» sinf
                  </option>
                ))}
              </Select>
            </Field>
            {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{actionError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" type="button" onClick={() => setForm(null)}>
                Bekor qilish
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saqlanmoqda…' : 'Saqlash'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

    </div>
  )
}
