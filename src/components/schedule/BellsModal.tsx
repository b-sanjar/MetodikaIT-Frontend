import { useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import type { BellTime } from '../../types'
import { MAX_LESSONS, toClock, toMinutes } from '../../utils/timetable'
import Button from '../Button'
import { Input } from '../Field'
import Modal from '../Modal'

const DAY_END = 23 * 60 + 59

interface Props {
  bells: BellTime[]
  /** The last lesson the timetable uses: its hours cannot be removed */
  used: number
  onClose: () => void
  onSave: (times: BellTime[]) => Promise<void>
}

const shift = (clock: string, by: number) => toClock(Math.min(DAY_END, Math.max(0, toMinutes(clock) + by)))

/** The hours of the lessons. Moving one moves every lesson after it, so breaks keep their length. */
export default function BellsModal({ bells, used, onClose, onSave }: Props) {
  const [times, setTimes] = useState(bells)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const change = (i: number, key: 'start' | 'end', value: string) => {
    if (!value) return
    const by = toMinutes(value) - toMinutes(times[i][key])
    setTimes(
      times.map((t, n) => {
        if (n < i) return t
        if (n > i) return { start: shift(t.start, by), end: shift(t.end, by) }
        return key === 'start' ? { start: value, end: shift(t.end, by) } : { ...t, end: value }
      }),
    )
  }

  const add = () => {
    const last = times[times.length - 1]
    const length = toMinutes(last.end) - toMinutes(last.start)
    const pause = times.length > 1 ? toMinutes(last.start) - toMinutes(times[times.length - 2].end) : 5
    const start = shift(last.end, pause)
    setTimes([...times, { start, end: shift(start, length) }])
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSave(times)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlab bo‘lmadi')
      setBusy(false)
    }
  }

  return (
    <Modal open title="Qo‘ng‘iroq vaqtlari" subtitle="Bir darsni sursangiz, undan keyingilari ham suriladi" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ol className="flex flex-col gap-2">
          {times.map((t, i) => {
            const pause = i ? toMinutes(t.start) - toMinutes(times[i - 1].end) : 0
            return (
              <li key={i} className="grid grid-cols-[3.8rem_1fr_1fr_2.5rem] sm:grid-cols-[7rem_1fr_1fr_2.5rem] items-center gap-2">
                <span className="leading-tight font-bold text-gray-900 dark:text-white">
                  {i + 1}-dars
                  {i > 0 && (
                    <span className="block text-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400">
                      {pause >= 0 ? `${pause} daqiqa` : 'ustma-ust'}
                      {pause >= 0 && <span className="max-sm:hidden"> tanaffus</span>}
                    </span>
                  )}
                </span>
                <Input type="time" aria-label={`${i + 1}-dars boshlanishi`} value={t.start} onChange={(e) => change(i, 'start', e.target.value)} />
                <Input type="time" aria-label={`${i + 1}-dars tugashi`} value={t.end} onChange={(e) => change(i, 'end', e.target.value)} />
                {i === times.length - 1 && i + 1 > used && i > 0 && (
                  <button
                    type="button"
                    onClick={() => setTimes(times.slice(0, -1))}
                    aria-label={`${i + 1}-darsni olib tashlash`}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-400/20"
                  >
                    <X size={17} aria-hidden />
                  </button>
                )}
              </li>
            )
          })}
        </ol>
        {times.length < MAX_LESSONS ? (
          <Button type="button" variant="outline" size="sm" className="self-start" onClick={add}>
            <Plus size={16} aria-hidden /> Yana bir dars
          </Button>
        ) : (
          <p className="text-sm text-gray-600 dark:text-gray-300">Bir kunda ko‘pi bilan {MAX_LESSONS} soat dars bo‘ladi.</p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saqlanmoqda…' : 'Saqlash'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
