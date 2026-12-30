import { useState, type CSSProperties, type FormEvent } from 'react'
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
import Card, { type Tone } from '../components/Card'
import { Field, Input, Select, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import Num from '../components/Num'
import PageHeader from '../components/PageHeader'
import RowActions from '../components/RowActions'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'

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

const COLOR_TONES: Record<string, Tone> = {
  indigo: 'lapis',
  emerald: 'green',
  sky: 'sky',
  amber: 'gold',
  blue: 'sky',
  rose: 'pink',
  teal: 'teal',
  orange: 'orange',
  purple: 'violet',
  violet: 'violet',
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
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-4 xl:min-h-[min(calc(100dvh-12rem),42rem)] xl:auto-rows-fr">
          {subjects.map((sub, i) => {
            const Icon = ICON_MAP[sub.icon] || BookOpen
            return (
              <li key={sub.id} className="tile-in" style={{ '--i': i } as CSSProperties}>
                <article className={`tile card-hover on-hero group relative isolate flex h-full min-h-48 flex-col overflow-hidden rounded-2xl p-5 tone-${COLOR_TONES[sub.color] ?? 'lapis'}`}>
                  <Icon size={150} strokeWidth={1.1} aria-hidden className="absolute -right-6 -bottom-7 -z-10 opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-8" />
                  <div className="flex items-start gap-3">
                    <h2 className="min-w-0 flex-1 font-display text-2xl leading-tight font-extrabold">{sub.name}</h2>
                    {isAdmin && (
                      <span className="tile-actions -mt-1">
                        <RowActions
                          name={sub.name}
                          onEdit={() => openEdit(sub)}
                          onDelete={() => {
                            setRemoving(sub)
                            setActionError(null)
                          }}
                        />
                      </span>
                    )}
                  </div>
                  {sub.description && <p className="mt-1.5 max-w-[34ch] text-sm leading-snug">{sub.description}</p>}
                  <p className="mt-auto flex gap-6 pt-5">
                    <span>
                      <Num value={sub.lessonCount ?? 0} className="text-3xl" /> dars
                    </span>
                    <span>
                      <Num value={sub.teacherCount ?? 0} className="text-3xl" /> o‘qituvchi
                    </span>
                  </p>
                </article>
              </li>
            )
          })}
        </ul>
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
