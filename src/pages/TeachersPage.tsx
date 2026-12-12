import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import * as api from '../services/api'
import type { Teacher } from '../types'
import Avatar from '../components/Avatar'
import Button from '../components/Button'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import { Field, Input, Select } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import RowActions from '../components/RowActions'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'

interface FormState {
  id?: string
  name: string
  phone: string
  email: string
  classIds: string[]
  login: string
  password: string
  subjectIds: string[]
}

const CHOICE = 'h-9 cursor-pointer rounded-lg border px-3 text-sm transition-colors'
const CHOICE_ON = `${CHOICE} border-primary-600 bg-primary-600 text-white dark:border-primary-400 dark:bg-primary-500 dark:text-white`
const CHOICE_OFF = `${CHOICE} border-gray-300 bg-white text-gray-700 hover:border-gray-500 dark:border-edge dark:bg-surface-2 dark:text-gray-200`

function subjectIdsOf(t: Teacher): string[] {
  if (t.subjectIds?.length) return t.subjectIds
  return t.subjectId ? [t.subjectId] : []
}

export default function TeachersPage() {
  const { isAdmin } = useAuth()
  const [form, setForm] = useState<FormState | null>(null)
  const [removing, setRemoving] = useState<Teacher | null>(null)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [selectedSubject, setSelectedSubject] = useState<string>('all')

  const { data, loading, error, reload } = useFetch(async () => {
    const [teachers, classes, subjects] = await Promise.all([
      api.getTeachers(),
      api.getClasses(),
      api.getSubjects(),
    ])
    return { teachers, classes, subjects }
  })

  if (loading) return <PageState><Spinner /></PageState>
  if (error || !data) return <PageState><ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} /></PageState>

  const subjectNames = (t: Teacher) =>
    subjectIdsOf(t)
      .map((id) => data.subjects.find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ') || 'Fan biriktirilmagan'

  const toggleClass = (id: string) => {
    if (!form) return
    setForm({
      ...form,
      classIds: form.classIds.includes(id) ? form.classIds.filter((c) => c !== id) : [...form.classIds, id],
    })
  }

  const toggleSubject = (id: string) => {
    if (!form) return
    setForm({
      ...form,
      subjectIds: form.subjectIds.includes(id)
        ? form.subjectIds.filter((s) => s !== id)
        : [...form.subjectIds, id],
    })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return

    if (!form.subjectIds.length) {
      setActionError('Kamida bitta fanni tanlang')
      return
    }

    setSaving(true)
    setActionError(null)
    try {
      await api.saveTeacher({
        id: form.id,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        classIds: form.classIds,
        login: form.login.trim(),
        password: form.password || undefined,
        subjectIds: form.subjectIds,
        subjectId: form.subjectIds[0] || null,
      })
      await reload()
      setForm(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!removing) return
    setSaving(true)
    setActionError(null)
    try {
      await api.deleteTeacher(removing.id)
      await reload()
      setRemoving(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'O‘chirishda xatolik')
    } finally {
      setSaving(false)
    }
  }

  const filteredTeachers = data.teachers.filter(
    (t) => selectedSubject === 'all' || subjectIdsOf(t).includes(selectedSubject),
  )

  return (
    <div>
      <PageHeader
        title="O‘qituvchilar"
        subtitle="Maktab fanlari o‘qituvchilari va ularning sinflari"
        actions={
          isAdmin && (
            <Button
              variant="gold"
              onClick={() => {
                setForm({
                  name: '',
                  phone: '',
                  email: '',
                  classIds: [],
                  login: '',
                  password: '',
                  subjectIds: data.subjects[0] ? [data.subjects[0].id] : [],
                })
                setActionError(null)
              }}
            >
              <Plus size={18} aria-hidden /> O‘qituvchi qo‘shish
            </Button>
          )
        }
      >
        {data.subjects.length > 0 && (
          <Select
            aria-label="Fan bo‘yicha saralash"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="sm:w-64!"
          >
            <option value="all">Barcha fanlar ({data.teachers.length})</option>
            {data.subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name} ({data.teachers.filter((t) => subjectIdsOf(t).includes(sub.id)).length})
              </option>
            ))}
          </Select>
        )}
      </PageHeader>

      {!filteredTeachers.length ? (
        <Card>
          <EmptyState
            title={selectedSubject === 'all' ? 'Hali o‘qituvchi yo‘q' : 'Bu fanda hali o‘qituvchi yo‘q'}
            hint="«O‘qituvchi qo‘shish» tugmasi bilan kiriting."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul>
            {filteredTeachers.map((t) => (
              <li key={t.id} className="flex items-start gap-3.5 py-4 pr-2 pl-4 sm:gap-5 sm:pr-3 sm:pl-5 border-b border-gray-200 last:border-0 dark:border-edge">
                <Avatar name={t.name} photo={t.photo} size="md" />
                <div className="grid min-w-0 flex-1 gap-x-6 gap-y-1.5 text-sm md:grid-cols-[1.3fr_1fr_1fr]">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t.name}</h2>
                    <p className="text-gray-600 dark:text-gray-300">{subjectNames(t)}</p>
                  </div>
                  <div className="min-w-0 text-gray-600 dark:text-gray-300">
                    {t.phone && <p>{t.phone}</p>}
                    {t.email && <p className="break-words">{t.email}</p>}
                    {isAdmin && (
                      <p className="break-words">
                        <span className="text-gray-500 dark:text-gray-400">Login</span> {t.login}
                      </p>
                    )}
                  </div>
                  <p className="flex flex-wrap items-start gap-1.5">
                    {t.classIds.length ? (
                      data.classes
                        .filter((c) => t.classIds.includes(c.id))
                        .map((c) => <ClassBadge key={c.id} klass={c} className="h-8 min-w-14 px-2 text-[13px]" />)
                    ) : (
                      <span className="text-gray-500 dark:text-gray-400">Sinf biriktirilmagan</span>
                    )}
                  </p>
                </div>
                {isAdmin && (
                  <RowActions
                    name={t.name}
                    onEdit={() => {
                      setForm({ ...t, password: '', subjectIds: subjectIdsOf(t) })
                      setActionError(null)
                    }}
                    onDelete={() => {
                      setRemoving(t)
                      setActionError(null)
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Add / edit */}
      <Modal
        open={form !== null}
        title={form?.id ? 'O‘qituvchini tahrirlash' : 'O‘qituvchi qo‘shish'}
        onClose={() => setForm(null)}
        size="xl"
      >
        {form && (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field label="Familiya va ism">
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Karimov Anvar"
                required
                autoFocus
              />
            </Field>

            {/* Multi-subject selection */}
            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-gray-700 dark:text-gray-400">
                O‘qitadigan fanlari
              </span>
              <div className="flex flex-wrap gap-2">
                {data.subjects.map((sub) => {
                  const active = form.subjectIds.includes(sub.id)
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => toggleSubject(sub.id)}
                      aria-pressed={active}
                      className={
                        active
                          ? CHOICE_ON
                          : CHOICE_OFF
                      }
                    >
                      {sub.name}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Telefon">
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+998 90 123 45 67"
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="a.karimov@maktab.uz"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-lg bg-gray-100 p-4 sm:grid-cols-2 dark:bg-surface-2">
              <Field label="Login">
                <Input
                  value={form.login}
                  onChange={(e) => setForm({ ...form, login: e.target.value })}
                  placeholder="karimov"
                  required
                  autoComplete="off"
                />
              </Field>
              <Field label={form.id ? 'Yangi parol (ixtiyoriy)' : 'Parol'}>
                <Input
                  type="text"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={form.id ? 'Bo‘sh qolsa, o‘zgarmaydi' : ''}
                  required={!form.id}
                  autoComplete="off"
                />
              </Field>
              <p className="text-[13px] text-gray-600 sm:col-span-2 dark:text-gray-300">
                O‘qituvchi shu login va parol bilan kiradi.
              </p>
            </div>
            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-gray-700 dark:text-gray-400">
                Biriktirilgan sinflar
              </span>
              <div className="flex flex-wrap gap-2">
                {data.classes.map((c) => {
                  const active = form.classIds.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleClass(c.id)}
                      aria-pressed={active}
                      className={
                        active
                          ? CHOICE_ON
                          : CHOICE_OFF
                      }
                    >
                      {c.grade}-«{c.letter}»
                    </button>
                  )
                })}
              </div>
            </div>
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

      {/* Delete confirm */}
      <Modal open={removing !== null} title="O‘qituvchini o‘chirish" onClose={() => setRemoving(null)}>
        {removing && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Haqiqatan ham <strong className="text-gray-900 dark:text-white">{removing.name}</strong> hisobini
              o‘chirmoqchimisiz?
            </p>
            {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{actionError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRemoving(null)}>
                Bekor qilish
              </Button>
              <Button variant="danger" onClick={remove} disabled={saving}>
                {saving ? 'O‘chirilmoqda…' : 'O‘chirish'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
