import { useState, type FormEvent } from 'react'
import {
  Atom,
  BookOpen,
  Calculator,
  Code,
  Dna,
  FlaskConical,
  GraduationCap,
  Landmark,
  Languages,
  Layers,
  Plus,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import * as api from '../services/api'
import type { Subject } from '../types'
import Button from '../components/Button'
import Card from '../components/Card'
import { Field, Input, Select, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import RowActions from '../components/RowActions'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { cn } from '../utils/cn'

const ICON_MAP: Record<string, LucideIcon> = {
  Code,
  Calculator,
  Atom,
  BookOpen,
  Languages,
  FlaskConical,
  Dna,
  Landmark,
  Layers,
  GraduationCap,
}

const COLOR_CLASSES: Record<string, string> = {
  indigo: 'text-primary-600 dark:text-primary-300',
  emerald: 'text-emerald-700 dark:text-emerald-300',
  sky: 'text-sky-700 dark:text-sky-300',
  amber: 'text-amber-700 dark:text-amber-300',
  blue: 'text-blue-700 dark:text-blue-300',
  rose: 'text-rose-700 dark:text-rose-300',
  teal: 'text-teal-700 dark:text-teal-300',
  orange: 'text-orange-700 dark:text-orange-300',
  purple: 'text-purple-700 dark:text-purple-300',
  violet: 'text-violet-700 dark:text-violet-300',
}

interface FormState {
  id?: string
  name: string
  code: string
  description: string
  color: string
  icon: string
  order: number
}

const EMPTY_FORM: FormState = {
  name: '',
  code: '',
  description: '',
  color: 'indigo',
  icon: 'BookOpen',
  order: 1,
}

export default function SubjectsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const { data: subjects, loading, error, reload } = useFetch(() => api.getSubjects())

  const [form, setForm] = useState<FormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState<Subject | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const openAdd = () => {
    setForm({ ...EMPTY_FORM, order: (subjects?.length ?? 0) + 1 })
    setActionError(null)
  }

  const openEdit = (sub: Subject) => {
    setForm({
      id: sub.id,
      name: sub.name,
      code: sub.code || '',
      description: sub.description || '',
      color: sub.color || 'indigo',
      icon: sub.icon || 'BookOpen',
      order: sub.order || 1,
    })
    setActionError(null)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!form || !form.name.trim()) return

    setSaving(true)
    setActionError(null)
    try {
      await api.saveSubject(form)
      await reload()
      setForm(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Fanni saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!removing) return
    setSaving(true)
    setActionError(null)
    try {
      await api.deleteSubject(removing.id)
      await reload()
      setRemoving(null)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Fanni o‘chirishda xatolik')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <PageState><Spinner /></PageState>
  if (error) return <PageState><ErrorState message={error} onRetry={reload} /></PageState>

  return (
    <div>
      <PageHeader
        title="Fanlar"
        subtitle="Maktabda o‘qitiladigan fanlar"
        actions={
          isAdmin && (
            <Button variant="gold" onClick={openAdd}>
              <Plus size={18} aria-hidden /> Fan qo‘shish
            </Button>
          )
        }
      />

      {!subjects?.length ? (
        <Card>
          <EmptyState title="Hali fan qo‘shilmagan" hint="«Fan qo‘shish» tugmasi bilan birinchi fanni kiriting." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul>
            {subjects.map((sub) => {
              const Icon = ICON_MAP[sub.icon] || BookOpen
              return (
                <li key={sub.id} className="flex items-center gap-3.5 py-3 pr-2 pl-4 sm:gap-5 sm:pr-3 sm:pl-5 border-b border-gray-200 last:border-0 dark:border-edge">
                  <span
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-surface-3',
                      COLOR_CLASSES[sub.color] ?? COLOR_CLASSES.indigo,
                    )}
                  >
                    <Icon size={24} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold text-gray-900 dark:text-white">{sub.name}</h2>
                    {sub.description && (
                      <p className="line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{sub.description}</p>
                    )}
                    <p className="mt-0.5 text-sm text-gray-500 sm:hidden dark:text-gray-400">
                      {sub.teacherCount ?? 0} o‘qituvchi, {sub.lessonCount ?? 0} dars
                    </p>
                  </div>
                  <span className="hidden w-24 text-right text-sm text-gray-600 tabular-nums sm:block dark:text-gray-300">
                    {sub.teacherCount ?? 0} o‘qituvchi
                  </span>
                  <span className="hidden w-16 text-right text-sm text-gray-600 tabular-nums sm:block dark:text-gray-300">
                    {sub.lessonCount ?? 0} dars
                  </span>
                  {isAdmin && (
                    <RowActions
                      name={sub.name}
                      onEdit={() => openEdit(sub)}
                      onDelete={() => {
                        setRemoving(sub)
                        setActionError(null)
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      {/* Add / Edit Subject Modal */}
      {form && (
        <Modal
          open={form !== null}
          title={form.id ? 'Fanni tahrirlash' : 'Fan qo‘shish'}
          onClose={() => setForm(null)}
          size="lg"
        >
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <Field label="Fan nomi">
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Masalan: Biologiya, Robototexnika"
                required
                autoFocus
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Qisqa kodi">
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="Masalan: BIO"
                  maxLength={6}
                />
              </Field>
              <Field label="Tartib raqami">
                <Input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 1 })}
                  min={1}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Rangi">
                <Select
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                >
                  <option value="indigo">To‘q ko‘k</option>
                  <option value="emerald">Yashil</option>
                  <option value="sky">Havorang</option>
                  <option value="amber">Sariq</option>
                  <option value="blue">Ko‘k</option>
                  <option value="rose">Qizil</option>
                  <option value="teal">Moviy-yashil</option>
                  <option value="orange">To‘q sariq</option>
                  <option value="purple">Binafsha</option>
                  <option value="violet">Siyohrang</option>
                </Select>
              </Field>

              <Field label="Belgisi">
                <Select
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                >
                  <option value="BookOpen">Kitob</option>
                  <option value="Code">Dasturlash</option>
                  <option value="Calculator">Kalkulyator</option>
                  <option value="Atom">Atom</option>
                  <option value="Languages">Tillar</option>
                  <option value="FlaskConical">Kolba</option>
                  <option value="Dna">DNK</option>
                  <option value="Landmark">Tarixiy bino</option>
                  <option value="Layers">Qatlamlar</option>
                  <option value="GraduationCap">Bitiruvchi qalpog‘i</option>
                </Select>
              </Field>
            </div>

            <Field label="Qisqa tavsifi">
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>

            {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{actionError}</p>}

            <div className="mt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setForm(null)}>
                Bekor qilish
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saqlanmoqda…' : 'Saqlash'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Subject Confirmation Modal */}
      {removing && (
        <Modal open={removing !== null} title="Fanni o‘chirish" onClose={() => setRemoving(null)}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Haqiqatan ham <strong className="text-gray-900 dark:text-white">«{removing.name}»</strong> fanini o‘chirmoqchimisiz?
            </p>
            {removing.teacherCount && removing.teacherCount > 0 ? (
              <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">
                Diqqat: Ushbu fanga {removing.teacherCount} nafar o‘qituvchi biriktirilgan. Fanni o‘chirish uchun avval ularni boshqa fanga o‘tkazishingiz kerak.
              </p>
            ) : null}
            {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{actionError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRemoving(null)}>
                Bekor qilish
              </Button>
              <Button variant="danger" onClick={handleDelete} disabled={saving}>
                {saving ? 'O‘chirilmoqda…' : 'O‘chirish'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
