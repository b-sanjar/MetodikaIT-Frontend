import { useState } from 'react'
import Button from '../Button'
import Modal from '../Modal'
import { cn } from '../../utils/cn'
import { CONTROL_WEIGHT } from '../../utils/quarterGrade'
import { GRADE_TONES, type StudentQuarterGrade } from './grades'

interface Props {
  studentName: string
  quarter: number
  value: StudentQuarterGrade
  canEdit: boolean
  onClose: () => void
  onSave: (grade: number | null) => Promise<void>
}

/** Shows how the quarter grade was computed and lets the teacher set their own. */
export default function QuarterGradeModal({ studentName, quarter, value, canEdit, onClose, onSave }: Props) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { computed, override, carried } = value

  const save = async (grade: number | null) => {
    setSaving(true)
    setError(null)
    try {
      await onSave(grade)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlab bo‘lmadi')
      setSaving(false)
    }
  }

  return (
    <Modal open title={`${quarter}-chorak bahosi`} subtitle={studentName} onClose={onClose} size="sm">
      <div className="flex flex-col gap-4 text-sm">
        <div className="rounded-lg bg-gray-100 p-3.5 dark:bg-surface-2">
          {computed ? (
            <>
              <p className="text-gray-700 dark:text-gray-200">
                Hisoblangan baho: <strong className="text-gray-900 dark:text-white">{computed.grade}</strong>{' '}
                <span className="tabular-nums text-gray-500 dark:text-gray-400">(o‘rtacha {computed.average.toFixed(2)})</span>
              </p>
              <p className="mt-1 text-[13px] text-gray-600 dark:text-gray-300">
                {computed.count} ta baho asosida. Oraliq nazorat bahosi {CONTROL_WEIGHT} baravar hisoblanadi; o‘rtacha
                yarimdan boshlab yuqoriga yaxlitlanadi (3,5 → 4, 4,5 → 5).
                {carried > 0 && ` ${carried} tasi oldingi sinfda qo‘yilgan.`}
              </p>
            </>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">Bu chorakda hali baho qo‘yilmagan.</p>
          )}
        </div>

        {canEdit && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
              {override ? 'O‘qituvchi qo‘ygan chorak bahosi' : 'O‘zingiz chorak bahosi qo‘yish'}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[5, 4, 3, 2].map((g) => (
                <button
                  key={g}
                  type="button"
                  disabled={saving}
                  onClick={() => save(g)}
                  aria-pressed={override === g}
                  className={cn(
                    'h-12 cursor-pointer rounded-lg font-display text-xl font-semibold transition-shadow',
                    GRADE_TONES[g],
                    override === g ? 'ring-2 ring-current' : 'hover:ring-1 hover:ring-current',
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          {canEdit && override !== null && (
            <Button variant="ghost" disabled={saving} onClick={() => save(null)}>
              Hisoblanganiga qaytarish
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Yopish
          </Button>
        </div>
      </div>
    </Modal>
  )
}
