import { useEffect, useState } from 'react'
import { AlertCircle, Check, Clock3, FileCheck, UserCheck, X } from 'lucide-react'
import Button from '../Button'
import Modal from '../Modal'
import { Input } from '../Field'
import type { Attendance, JournalEntry } from '../../types'
import { cn } from '../../utils/cn'
import { formatDateShort } from '../../utils/format'
import { GRADE_TEXT } from './grades'

export interface CellTarget {
  studentId: string
  studentName: string
  columnId: string
  date: string
  lessonTitle: string
  isControl: boolean
  entry?: JournalEntry
}

export interface CellValues {
  grade: number | null
  attendance: Attendance
  needsWork: boolean
  note: string
}

interface Props {
  target: CellTarget
  classLabel: string
  onClose: () => void
  onSave: (values: CellValues) => void
}

const ABSENT: Attendance[] = ['kelmadi', 'sababli', 'sababsiz']

/** Grade, attendance and "needs work" note for one student in one held lesson. Mount it with a key per cell. */
export default function CellEditor({ target, classLabel, onClose, onSave }: Props) {
  const [grade, setGrade] = useState(target.entry?.grade ? String(target.entry.grade) : '')
  const [attendance, setAttendance] = useState<Attendance>(target.entry?.attendance ?? 'keldi')
  const [needsWork, setNeedsWork] = useState(target.entry?.needsWork ?? false)
  const [note, setNote] = useState(target.entry?.note ?? '')
  const isAbsent = ABSENT.includes(attendance)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isAbsent || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') return
      if (['2', '3', '4', '5'].includes(e.key)) setGrade(e.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isAbsent])

  const save = () =>
    onSave({
      grade: !isAbsent && grade ? Number(grade) : null,
      attendance,
      needsWork,
      note: note.trim(),
    })

  return (
    <Modal
      open
      title={target.studentName}
      subtitle={`${classLabel} sinf, ${formatDateShort(target.date)}`}
      onClose={onClose}
      size="lg"
    >
    <div className="flex flex-col gap-4">
      <p className="text-sm text-gray-700 dark:text-gray-200">
        {target.lessonTitle}
        {target.isControl && (
          <span className="mt-1 flex items-center gap-1.5 text-purple-600 dark:text-purple-300">
            <FileCheck size={15} aria-hidden /> Oraliq nazorat, chorak bahosida ikki baravar hisoblanadi
          </span>
        )}
      </p>

      <div>
        <p className="mb-1.5 block text-[13px] font-medium text-gray-700 dark:text-gray-300">
          Davomat
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            {
              value: 'keldi',
              label: 'Keldi',
              icon: Check,
              activeClass:
                'border-emerald-600 bg-emerald-100 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-400/20 dark:text-emerald-200',
            },
            {
              value: 'kechikdi',
              label: 'Kechikdi',
              icon: Clock3,
              activeClass:
                'border-amber-600 bg-amber-100 text-amber-800 dark:border-amber-400 dark:bg-amber-400/20 dark:text-amber-200',
            },
            {
              value: 'sababli',
              label: 'Sababli kelmadi',
              icon: UserCheck,
              activeClass:
                'border-sky-600 bg-sky-100 text-sky-800 dark:border-sky-400 dark:bg-sky-400/20 dark:text-sky-200',
            },
            {
              value: 'sababsiz',
              label: 'Sababsiz kelmadi',
              icon: X,
              activeClass:
                'border-red-600 bg-red-100 text-red-800 dark:border-red-400 dark:bg-red-400/20 dark:text-red-200',
            },
          ].map((item) => {
            const Icon = item.icon
            const isSelected =
              attendance === item.value ||
              (item.value === 'sababsiz' && attendance === 'kelmadi')
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  const newAtt = item.value as Attendance
                  setAttendance(newAtt)
                  if (newAtt === 'sababli' || newAtt === 'sababsiz' || newAtt === 'kelmadi') {
                    setGrade('')
                  }
                }}
                className={cn(
                  'flex h-14 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-left transition-colors',
                  isSelected
                    ? item.activeClass
                    : 'border-gray-300 bg-white text-gray-600 hover:border-gray-500 dark:border-edge dark:bg-surface-2 dark:text-gray-300 dark:hover:border-gray-500',
                )}
              >
                <Icon size={18} className="shrink-0" aria-hidden />
                <span className="text-sm leading-tight font-medium">{item.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Sababli kelmagan bo'lsa izoh */}
      {attendance === 'sababli' && (
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 dark:bg-sky-500/10">
          <label className="block text-xs font-semibold text-sky-800 dark:text-sky-200 mb-1.5">
            Sababini belgilash / izoh
          </label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Masalan: Kasallik tufayli, Shifokor ma'lumotnomasi, Musobaqada..."
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['Kasallik / Shifokor', 'Oila sababli', 'Musobaqa / Tadbir', 'Ariza asosida'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setNote(preset)}
                className="rounded-md border border-sky-200 bg-white px-2 py-0.5 text-xs text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800 dark:bg-surface dark:text-sky-300 cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Baho qo'yish tugmalari */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[13px] font-medium text-gray-700 dark:text-gray-300">
            Baho
          </p>
          {grade && !isAbsent && (
            <button
              type="button"
              onClick={() => setGrade('')}
              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
            >
              <X size={12} />
              <span>Bahoni tozalash</span>
            </button>
          )}
        </div>

        {isAbsent ? (
          <div className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-3.5 text-center text-xs text-gray-500 dark:border-edge dark:bg-surface-2 dark:text-gray-400">
            <AlertCircle size={14} className="text-amber-500 shrink-0" />
            <span>O‘quvchi darsga kelmagan deb belgilanganda baho qo‘yilmaydi.</span>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {[
              {
                val: '5',
                title: 'A’lo',
                pts: '+15 ball',
                tone: GRADE_TEXT[5],
                active: 'border-transparent bg-emerald-700 text-white',
              },
              {
                val: '4',
                title: 'Yaxshi',
                pts: '+10 ball',
                tone: GRADE_TEXT[4],
                active: 'border-transparent bg-primary-600 text-white',
              },
              {
                val: '3',
                title: 'Qoniqarli',
                pts: '+5 ball',
                tone: GRADE_TEXT[3],
                active: 'border-transparent bg-amber-700 text-white',
              },
              {
                val: '2',
                title: 'Qoniqarsiz',
                pts: '-10 ball',
                tone: GRADE_TEXT[2],
                active: 'border-transparent bg-red-600 text-white',
              },
            ].map((gradeBtn) => {
              const isSelected = grade === gradeBtn.val
              return (
                <button
                  key={gradeBtn.val}
                  type="button"
                  onClick={() => setGrade(isSelected ? '' : gradeBtn.val)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex cursor-pointer flex-col items-center rounded-lg border py-2.5 transition-colors select-none',
                    isSelected
                      ? gradeBtn.active
                      : 'border-gray-300 bg-white hover:border-gray-500 dark:border-edge dark:bg-surface-2 dark:hover:border-gray-500',
                  )}
                >
                  <span className={cn('font-display text-3xl leading-none font-semibold', !isSelected && gradeBtn.tone)}>
                    {gradeBtn.val}
                  </span>
                  <span className={cn('mt-1.5 text-[13px]', !isSelected && 'text-gray-700 dark:text-gray-200')}>
                    {gradeBtn.title}
                  </span>
                  <span className={cn('text-xs', !isSelected && 'text-gray-500 dark:text-gray-400')}>{gradeBtn.pts}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Kamchilik bor / Keyingi darsda so'ralsin */}
      <div className="border-t border-gray-200 pt-4 dark:border-edge">
        <label className="flex cursor-pointer items-center gap-2.5 select-none">
          <input
            type="checkbox"
            checked={needsWork}
            onChange={(e) => setNeedsWork(e.target.checked)}
            className="h-4.5 w-4.5 accent-primary-600 dark:accent-chalk"
          />
          <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
            Kamchilik bor, keyingi darsda so‘ralsin
          </span>
        </label>

        {needsWork && (
          <div className="mt-3 flex flex-col gap-2">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Kamchilik yoki topshiriq izohi (masalan: Daftari yo‘q, 3-mashqni qayta yozadi...)"
            />
            <div className="flex flex-wrap gap-1.5">
              {['Daftar yo‘q', 'Vazifa chala', 'Qayta so‘rash', 'Mavzuni tushunmagan', 'Darslik yo‘q'].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNote(preset)}
                    className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600 transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-edge dark:bg-surface dark:text-gray-300 cursor-pointer"
                  >
                    {preset}
                  </button>
                ),
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <p className="mr-auto hidden text-[13px] text-gray-500 sm:block dark:text-gray-400">
          Klaviatura: 2–5 baho qo‘yadi, Enter saqlaydi
        </p>
        <Button variant="ghost" onClick={onClose}>
          Bekor qilish
        </Button>
        <Button onClick={save} data-autofocus>
          Saqlash
        </Button>
      </div>
    </div>
    </Modal>
  )
}
