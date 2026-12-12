import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import * as api from '../services/api'
import { GRADES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import Modal from '../components/Modal'
import Num from '../components/Num'
import PageHeader from '../components/PageHeader'
import RowActions from '../components/RowActions'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import type { ClassGroup } from '../types'
import { byClass, classLabel, classTone } from '../utils/classes'
import { cn } from '../utils/cn'

interface FormState {
  id?: string
  grade: number
  letter: string
  teacherId: string
  tutorId: string
}

export default function ClassesPage() {
  const { isAdmin } = useAuth()
  const [form, setForm] = useState<FormState | null>(null)
  const [removing, setRemoving] = useState<ClassGroup | null>(null)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, loading, error, reload, setData } = useFetch(async () => {
    const [classes, teachers, students] = await Promise.all([
      api.getClasses(),
      api.getTeachers(),
      api.getStudents(),
    ])
    return { classes, teachers, students }
  })

  if (loading) return <PageState><Spinner /></PageState>
  if (error || !data) return <PageState><ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} /></PageState>

  const teacherName = (id: string | null | undefined) => (id ? data.teachers.find((t) => t.id === id)?.name : null)
  const studentCount = (id: string) => data.students.filter((s) => s.classId === id).length

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    setSaving(true)
    setActionError(null)
    try {
      const saved = await api.saveClass({
        id: form.id,
        grade: form.grade,
        letter: form.letter.trim().toUpperCase(),
        teacherId: form.teacherId || null,
        tutorId: form.tutorId || null,
      })
      setData((prev) => ({
        ...prev,
        classes: form.id ? prev.classes.map((c) => (c.id === saved.id ? saved : c)) : [...prev.classes, saved],
      }))
      setForm(null)
      reload()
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
      await api.deleteClass(removing.id)
      setData((prev) => ({ ...prev, classes: prev.classes.filter((c) => c.id !== removing.id) }))
      setRemoving(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'O‘chirishda xatolik')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Sinflar"
        subtitle={`Maktabda ${data.classes.length} ta sinf bor`}
        actions={
          isAdmin && (
            <Button
              variant="gold"
              onClick={() => {
                setForm({
                  grade: 1,
                  letter: 'A',
                  teacherId: data.teachers[0]?.id ?? '',
                  tutorId: '',
                })
                setActionError(null)
              }}
            >
              <Plus size={18} aria-hidden /> Sinf qo‘shish
            </Button>
          )
        }
      />

      {!data.classes.length ? (
        <Card>
          <EmptyState title="Hali sinf ochilmagan" hint="Birinchi sinfni qo‘shing, keyin unga o‘quvchi va o‘qituvchi biriktirasiz." />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {[...data.classes].sort(byClass).map((c) => {
            const label = classLabel(c)
            return (
              <li key={c.id}>
                <Card tone={classTone(c)} className="p-5">
                  <div className="flex items-center gap-3">
                    <h2>
                      <ClassBadge klass={c} />
                    </h2>
                    <p className="flex min-w-0 flex-1 items-baseline gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                      <Num value={studentCount(c.id)} className="text-3xl leading-none" /> o‘quvchi
                    </p>
                    {isAdmin && (
                      <RowActions
                        name={`${label} sinf`}
                        onEdit={() => {
                          setForm({
                            id: c.id,
                            grade: c.grade,
                            letter: c.letter,
                            teacherId: c.teacherId ?? '',
                            tutorId: c.tutorId ?? '',
                          })
                          setActionError(null)
                        }}
                        onDelete={() => {
                          setRemoving(c)
                          setActionError(null)
                        }}
                      />
                    )}
                  </div>
                  <dl className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm dark:border-edge">
                    {[
                      ['Rahbari', c.teacherName || teacherName(c.teacherId)],
                      ['Tyutori', c.tutorName || teacherName(c.tutorId)],
                    ].map(([term, value]) => (
                      <div key={term} className="flex justify-between gap-4">
                        <dt className="text-gray-500 dark:text-gray-400">{term}</dt>
                        <dd
                          className={cn(
                            'text-right',
                            value ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400',
                          )}
                        >
                          {value || 'belgilanmagan'}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {/* Add / edit */}
      <Modal
        open={form !== null}
        title={form?.id ? 'Sinfni tahrirlash' : 'Sinf qo‘shish'}
        onClose={() => setForm(null)}
        size="lg"
      >
        {form && (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sinf">
                <Select value={form.grade} onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}-sinf
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Harfi">
                <Input
                  value={form.letter}
                  onChange={(e) => setForm({ ...form, letter: e.target.value })}
                  placeholder="A"
                  maxLength={2}
                  required
                />
              </Field>
            </div>
            <Field label="Sinf rahbari">
              <Select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
                <option value="">Rahbar belgilanmagan</option>
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}{t.subjectName ? ` (${t.subjectName})` : ''}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sinf tyutori">
              <Select value={form.tutorId} onChange={(e) => setForm({ ...form, tutorId: e.target.value })}>
                <option value="">Tyutor belgilanmagan</option>
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}{t.subjectName ? ` (${t.subjectName})` : ''}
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

      {/* Delete confirm */}
      <Modal open={removing !== null} title="Sinfni o‘chirish" onClose={() => setRemoving(null)}>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          <strong>
            {removing?.grade}-«{removing?.letter}» sinf
          </strong>{' '}
          ro‘yxatdan o‘chirilsinmi? Sinf jurnali ham o‘chadi.
        </p>
        {removing && studentCount(removing.id) > 0 && (
          <p className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-300">
            Bu sinfda {studentCount(removing.id)} o‘quvchi bor. Avval ularni boshqa sinfga o‘tkazish kerak.
          </p>
        )}
        {actionError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-300">{actionError}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRemoving(null)}>
            Bekor qilish
          </Button>
          <Button variant="danger" onClick={remove} disabled={saving || (removing !== null && studentCount(removing.id) > 0)}>
            {saving ? 'O‘chirilmoqda…' : 'O‘chirish'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
