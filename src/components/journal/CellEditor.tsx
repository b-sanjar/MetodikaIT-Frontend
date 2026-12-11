import { useState } from 'react'
import { AlertCircle, BookOpen, Check, Clock3, FileCheck, UserCheck, X } from 'lucide-react'
import Button from '../Button'
import Chip from '../Chip'
import Modal from '../Modal'
import { Input } from '../Field'
import type { Attendance, JournalEntry } from '../../types'
import { cn } from '../../utils/cn'
import { formatDateShort } from '../../utils/format'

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
      title={`${target.studentName} · ${formatDateShort(target.date)}`}
      subtitle={`${classLabel} sinf`}
      onClose={onClose}
      size="lg"
    >
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="primary">
          <BookOpen size={12} /> {target.lessonTitle}
        </Chip>
        {target.isControl && (
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2 py-0.5 text-xs font-semibold text-purple-700 dark:text-purple-300">
            <FileCheck size={12} aria-hidden /> Oraliq nazorat · chorak bahosida 2 baravar
          </span>
        )}
      </div>

      {/* Attendance Selection Buttons */}
      <div>
        <p className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-200">
          Davomat holati
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            {
              value: 'keldi',
              label: 'Keldi',
              desc: 'Darsda qatnashdi',
              icon: Check,
              activeClass:
                'border-emerald-500 bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500/40 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300',
            },
            {
              value: 'kechikdi',
              label: 'Kechikdi',
              desc: 'Kechikib keldi',
              icon: Clock3,
              activeClass:
                'border-amber-500 bg-amber-500/15 text-amber-700 ring-2 ring-amber-500/40 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-300',
            },
            {
              value: 'sababli',
              label: 'Sababli',
              desc: 'Kelmadi (sababli)',
              icon: UserCheck,
              activeClass:
                'border-sky-500 bg-sky-500/15 text-sky-700 ring-2 ring-sky-500/40 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300',
            },
            {
              value: 'sababsiz',
              label: 'Sababsiz',
              desc: 'Kelmadi (sababsiz)',
              icon: X,
              activeClass:
                'border-red-500 bg-red-500/15 text-red-700 ring-2 ring-red-500/40 dark:border-red-400 dark:bg-red-500/20 dark:text-red-300',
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
                  'flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all cursor-pointer',
                  isSelected
                    ? item.activeClass
                    : 'border-gray-200 bg-white/60 text-gray-600 hover:border-gray-300 hover:bg-gray-50 dark:border-edge dark:bg-surface-2 dark:text-gray-400 dark:hover:border-gray-600 dark:hover:bg-surface-3',
                )}
              >
                <Icon size={18} className="mb-1" />
                <span className="text-xs font-bold leading-tight">{item.label}</span>
                <span className="text-[10px] opacity-75">{item.desc}</span>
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
                className="rounded-md border border-sky-200 bg-white/90 px-2 py-0.5 text-xs text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800 dark:bg-surface dark:text-sky-300 cursor-pointer"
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
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">
            Darsdagi bahosi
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
          <div className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-3.5 text-center text-xs text-gray-500 dark:border-edge dark:bg-surface-2 dark:text-gray-400">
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
                tone: 'border-emerald-500 text-emerald-600 dark:text-emerald-300',
                bg: 'bg-emerald-500/10 hover:bg-emerald-500/20',
                active: 'bg-emerald-500 text-white ring-2 ring-emerald-500/50 shadow-md shadow-emerald-500/30',
              },
              {
                val: '4',
                title: 'Yaxshi',
                pts: '+10 ball',
                tone: 'border-primary-500 text-primary-600 dark:text-primary-300',
                bg: 'bg-primary-500/10 hover:bg-primary-500/20',
                active: 'bg-primary-500 text-white ring-2 ring-primary-500/50 shadow-md shadow-primary-500/30',
              },
              {
                val: '3',
                title: 'Qoniqarli',
                pts: '+5 ball',
                tone: 'border-amber-500 text-amber-600 dark:text-amber-300',
                bg: 'bg-amber-500/10 hover:bg-amber-500/20',
                active: 'bg-amber-500 text-white ring-2 ring-amber-500/50 shadow-md shadow-amber-500/30',
              },
              {
                val: '2',
                title: 'Qoniqarsiz',
                pts: '-10 ball',
                tone: 'border-red-500 text-red-600 dark:text-red-300',
                bg: 'bg-red-500/10 hover:bg-red-500/20',
                active: 'bg-red-500 text-white ring-2 ring-red-500/50 shadow-md shadow-red-500/30',
              },
            ].map((gradeBtn) => {
              const isSelected = grade === gradeBtn.val
              return (
                <button
                  key={gradeBtn.val}
                  type="button"
                  onClick={() => setGrade(isSelected ? '' : gradeBtn.val)}
                  className={cn(
                    'relative flex flex-col items-center justify-center rounded-xl border p-3 transition-all cursor-pointer select-none',
                    isSelected
                      ? gradeBtn.active
                      : cn('border-gray-200 dark:border-edge bg-white/70 dark:bg-surface-2', gradeBtn.bg),
                  )}
                >
                  <span className={cn('text-2xl font-black leading-none', !isSelected && gradeBtn.tone)}>
                    {gradeBtn.val}
                  </span>
                  <span className={cn('mt-1 text-xs font-semibold', isSelected ? 'text-white' : 'text-gray-700 dark:text-gray-200')}>
                    {gradeBtn.title}
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-medium',
                      isSelected ? 'text-white/80' : 'text-gray-400 dark:text-gray-500',
                    )}
                  >
                    {gradeBtn.pts}
                  </span>
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-emerald-600 shadow-xs">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Kamchilik bor / Keyingi darsda so'ralsin */}
      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 dark:bg-amber-500/10">
        <label className="flex cursor-pointer items-center gap-2.5 select-none">
          <input
            type="checkbox"
            checked={needsWork}
            onChange={(e) => setNeedsWork(e.target.checked)}
            className="h-4 w-4 rounded border-amber-300 text-amber-500 focus:ring-amber-400"
          />
          <span className="flex items-center gap-1.5 text-sm font-semibold text-amber-800 dark:text-amber-200">
            <AlertCircle size={15} /> Kamchilik bor / Keyingi darsda so‘ralsin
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
                    className="rounded-md border border-gray-200 bg-white/80 px-2 py-0.5 text-xs text-gray-600 transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-edge dark:bg-surface/80 dark:text-gray-300 cursor-pointer"
                  >
                    {preset}
                  </button>
                ),
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>
          Bekor qilish
        </Button>
        {/* Instant Save with 0ms delay */}
        <Button onClick={save}>
          Saqlash
        </Button>
      </div>
    </div>
    </Modal>
  )
}
