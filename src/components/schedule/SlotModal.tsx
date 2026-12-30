import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import type { BellTime, ClassGroup, ScheduleSlot, Subject, Teacher } from '../../types'
import { classLabel } from '../../utils/classes'
import { SCHOOL_DAYS } from '../../utils/timetable'
import Button from '../Button'
import { Field, Input, Select } from '../Field'
import Modal from '../Modal'

interface Props {
  /** A lesson being added has no id yet */
  slot: Partial<ScheduleSlot>
  bells: BellTime[]
  classes: ClassGroup[]
  subjects: Subject[]
  /** Only an administrator picks the teacher */
  teachers: Teacher[] | null
  onClose: () => void
  onSave: (slot: Partial<ScheduleSlot>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

/** Adds a lesson to the timetable or changes one. Mount it fresh for each use. */
export default function SlotModal({ slot, bells, classes, subjects, teachers, onClose, onSave, onDelete }: Props) {
  const [form, setForm] = useState(slot)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<ScheduleSlot>) => setForm((f) => ({ ...f, ...patch }))

  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await job()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlab bo‘lmadi')
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(() => onSave(form))
  }

  return (
    <Modal open title={slot.id ? 'Jadvaldagi dars' : 'Jadvalga dars qo‘shish'} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Sinf">
          <Select value={form.classId ?? ''} onChange={(e) => set({ classId: e.target.value })} required>
            <option value="" disabled>
              Sinfni tanlang
            </option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {classLabel(c)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kun">
            <Select value={form.weekday} onChange={(e) => set({ weekday: Number(e.target.value) })}>
              {SCHOOL_DAYS.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Soat">
            <Select value={form.lesson} onChange={(e) => set({ lesson: Number(e.target.value) })}>
              {bells.map((b, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}-dars, {b.start}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Fan">
          <Select value={form.subjectId ?? ''} onChange={(e) => set({ subjectId: e.target.value || null })}>
            <option value="">Belgilanmagan</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          {teachers && (
            <Field label="O‘qituvchi">
              <Select value={form.teacherId ?? ''} onChange={(e) => set({ teacherId: e.target.value || null })}>
                <option value="">Belgilanmagan</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Xona">
            <Input value={form.room ?? ''} maxLength={20} onChange={(e) => set({ room: e.target.value })} placeholder="12" />
          </Field>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="mt-1 flex justify-end gap-2">
          {slot.id && (
            <Button type="button" variant="danger" className="mr-auto" disabled={busy} onClick={() => run(() => onDelete(slot.id!))}>
              <Trash2 size={16} aria-hidden /> Olib tashlash
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={busy || !form.classId}>
            {busy ? 'Saqlanmoqda…' : 'Saqlash'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
