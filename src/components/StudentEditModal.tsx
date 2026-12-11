import { useState, type FormEvent } from 'react'
import { Trash2, UserPen } from 'lucide-react'
import * as api from '../services/api'
import Button from './Button'
import Modal from './Modal'
import { Field, Input, Select } from './Field'
import type { ClassGroup, Student } from '../types'

interface Props {
  student: Student
  classes: ClassGroup[]
  onClose: () => void
  onSaved: (student: Student) => void
  onDeleted: (studentId: string) => void
}

/** Rename a student, move them to another class, or delete them (with a confirmation step). */
export default function StudentEditModal({ student, classes, onClose, onSaved, onDeleted }: Props) {
  const [name, setName] = useState(student.name)
  const [classId, setClassId] = useState(student.classId)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sorted = [...classes].sort((a, b) => a.grade - b.grade || a.letter.localeCompare(b.letter))
  const moving = classId !== student.classId

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Familiya va ismni kiriting')
      return
    }
    setBusy(true)
    setError(null)
    try {
      onSaved(await api.saveStudent({ id: student.id, name: name.trim(), classId }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlab bo‘lmadi')
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.deleteStudent(student.id)
      onDeleted(student.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirib bo‘lmadi')
      setBusy(false)
    }
  }

  if (confirming) {
    return (
      <Modal open title="O‘quvchini o‘chirish" icon={<Trash2 size={20} />} onClose={() => setConfirming(false)}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong className="text-gray-900 dark:text-white">{student.name}</strong> butunlay o‘chiriladi: barcha
            yillardagi baholari, davomati, chorak baholari, ballari va yutuqlari ham. Buni qaytarib bo‘lmaydi.
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            O‘quvchi boshqa sinfga o‘tgan bo‘lsa, o‘chirish o‘rniga sinfini o‘zgartiring — baholari saqlanadi.
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
              Bekor qilish
            </Button>
            <Button variant="danger" onClick={remove} disabled={busy}>
              <Trash2 size={15} /> {busy ? 'O‘chirilmoqda…' : `${student.name}ni o‘chirish`}
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open title="O‘quvchini tahrirlash" subtitle={student.name} icon={<UserPen size={20} />} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-4" noValidate>
        <Field label="Familiya va ism" htmlFor="student-name">
          <Input id="student-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Sinf" htmlFor="student-class">
          <Select id="student-class" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {sorted.map((c) => (
              <option key={c.id} value={c.id}>
                {c.grade}-«{c.letter}» sinf{c.id === student.classId ? ' (hozirgi)' : ''}
              </option>
            ))}
          </Select>
          {moving && (
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
              Baholari, davomati va ballari u bilan birga yangi sinfga o‘tadi.
            </p>
          )}
        </Field>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="danger" onClick={() => setConfirming(true)} disabled={busy}>
            <Trash2 size={15} /> O‘chirish
          </Button>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saqlanmoqda…' : 'Saqlash'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
