import { useState } from 'react'
import { ArrowRightLeft, Check, Copy, Link2, Printer } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import { currentSchoolYear } from '../utils/schoolYear'
import Achievements from './Achievements'
import Button from './Button'
import { Field, Select } from './Field'
import Modal from './Modal'
import PointsDelta from './PointsDelta'
import ReportModal from './report/ReportModal'
import StudentQuarterChart from './StudentQuarterChart'
import { formatDateShort } from '../utils/format'
import { teachesClass } from '../utils/access'
import type { BadgeDef, Student } from '../types'

interface Props {
  student: Student | null
  /** 1-based leaderboard position, 0 when unknown. */
  position: number
  classLabel: string
  badgeDefs: BadgeDef[]
  onClose: () => void
  onStudentUpdated?: (updated: Student) => void
}

/** A student's report for a school year, with their points, rank and achievements. */
export default function StudentProfileModal({
  student,
  position,
  classLabel,
  badgeDefs,
  onClose,
  onStudentUpdated,
}: Props) {
  const { user, isAdmin } = useAuth()
  const [currentStudent, setCurrentStudent] = useState<Student | null>(student)
  const [transferOpen, setTransferOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const allClasses = useFetch(() => api.getClasses()).data ?? []
  const [selectedNewClassId, setSelectedNewClassId] = useState(student?.classId || '')
  const [transferring, setTransferring] = useState(false)
  const [transferError, setTransferError] = useState<string | null>(null)
  const [transferSuccess, setTransferSuccess] = useState(false)

  // The copy saved after a transfer stands in for the same student only, never for the next one opened.
  const activeStudent = currentStudent && currentStudent.id === student?.id ? currentStudent : student

  const { quarter } = useQuarter()
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear)
  const year = useFetch(
    () => (activeStudent ? api.getStudentYear(activeStudent.id, schoolYear) : Promise.resolve(null)),
    [activeStudent?.id, schoolYear],
  )
  const historyQuery = useFetch(
    () => (activeStudent ? api.getPointsHistory(activeStudent.id) : Promise.resolve(null)),
    [activeStudent?.id],
  )
  const { loading, error } = historyQuery

  const [copiedPin, setCopiedPin] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const history = historyQuery.data ?? []

  if (!activeStudent) return null

  const copy = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const openTransfer = () => {
    setTransferOpen(true)
    setTransferError(null)
    setSelectedNewClassId(activeStudent.classId)
  }

  const handleTransfer = async () => {
    if (!activeStudent || !selectedNewClassId || selectedNewClassId === activeStudent.classId) return
    setTransferring(true)
    setTransferError(null)
    try {
      const updated = await api.saveStudent({
        id: activeStudent.id,
        name: activeStudent.name,
        classId: selectedNewClassId,
      })
      setCurrentStudent(updated)
      onStudentUpdated?.(updated)
      setTransferSuccess(true)
      setTimeout(() => {
        setTransferOpen(false)
        setTransferSuccess(false)
      }, 1000)
    } catch (err) {
      setTransferError(err instanceof Error ? err.message : 'Sinfni ko‘chirishda xatolik yuz berdi')
    } finally {
      setTransferring(false)
    }
  }

  const assignedClass = allClasses.find((c) => c.id === activeStudent.classId)
  const classDisplay = assignedClass
    ? `${assignedClass.grade}-«${assignedClass.letter}» sinf`
    : `${classLabel} sinf`

  return (
    <Modal open title={activeStudent.name} subtitle={`${classDisplay} o‘quvchisi`} onClose={onClose} size="3xl">
      <div className="flex flex-col gap-7">
        {/* Medals count the school year shown, never earlier years. */}
        {year.loading && !year.data && <div className="stage h-140 rounded-xl" />}
        {year.data && (
          <Achievements
            key={`${activeStudent.id}:${year.data.schoolYear}`}
            student={activeStudent}
            entries={year.data.entries}
            schoolYear={year.data.schoolYear}
            badgeDefs={badgeDefs}
            position={position}
          />
        )}

        <div className="flex flex-wrap gap-2">
          {activeStudent.code && (
            <>
              <Button variant="outline" size="sm" onClick={() => copy(activeStudent.code!, setCopiedPin)}>
                {copiedPin ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                {copiedPin ? 'Nusxalandi' : `Ota-ona kodi: ${activeStudent.code}`}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copy(`${window.location.origin}/parents?code=${activeStudent.code}`, setCopiedLink)}
              >
                {copiedLink ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />}
                {copiedLink ? 'Nusxalandi' : 'Portal havolasini nusxalash'}
              </Button>
            </>
          )}
          {assignedClass && teachesClass(user, assignedClass) && (
            <Button variant="outline" size="sm" onClick={() => setReportOpen(true)}>
              <Printer size={14} aria-hidden /> Hisobotni chop etish
            </Button>
          )}
          {(isAdmin || user?.role === 'teacher') && (
            <Button variant="outline" size="sm" onClick={openTransfer}>
              <ArrowRightLeft size={14} aria-hidden /> Sinfni ko‘chirish
            </Button>
          )}
        </div>

        <StudentQuarterChart
          report={year.data}
          loading={year.loading}
          error={year.error}
          onRetry={year.reload}
          schoolYear={schoolYear}
          onYearChange={setSchoolYear}
          defaultQuarter={quarter}
        />

        {!loading && !error && (
          <section className="border-t border-gray-200 pt-6 dark:border-edge">
            <h3 className="star-title font-display text-lg font-bold text-gray-900 dark:text-white">Ballar tarixi</h3>
            {history.length ? (
              <>
                <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">Oxirgi {history.length} ta yozuv</p>
                <ul className="mt-4 divide-y divide-gray-200 border-y border-gray-200 dark:divide-edge dark:border-edge">
                  {history.map((e) => {
                    const badge = e.badgeId ? badgeDefs.find((d) => d.id === e.badgeId) : null
                    return (
                      <li key={e.id} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 py-2.5 text-sm">
                        <span className="text-[13px] text-gray-500 dark:text-gray-400">{formatDateShort(e.date)}</span>
                        <span className="min-w-0 text-gray-800 dark:text-gray-100">
                          {e.reason}
                          {badge && <span className="text-amber-600 dark:text-amber-300"> («{badge.name}» nishoni)</span>}
                        </span>
                        <PointsDelta delta={e.delta} />
                      </li>
                    )
                  })}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                Ball hali yo‘q. Jurnalga qo‘yilgan baho va davomat shu yerda ballga aylanadi.
              </p>
            )}
          </section>
        )}
      </div>

      {/* Transfer to another class */}
      <Modal
        open={transferOpen}
        title="O‘quvchini boshqa sinfga ko‘chirish"
        subtitle={`${activeStudent.name} uchun yangi sinfni belgilash`}
        onClose={() => setTransferOpen(false)}
        size="md"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Ballari, baholari va davomati o‘quvchi bilan birga o‘tadi va yangi sinfdagi chorak bahosida hisobga
            olinadi. Eski sinf jurnalida u ko‘rinmaydi.
          </p>
          <Field label="Yangi sinf">
            <Select value={selectedNewClassId} onChange={(e) => setSelectedNewClassId(e.target.value)}>
              {allClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.grade}-«{c.letter}» sinf{c.id === activeStudent.classId ? ' (hozirgi)' : ''}
                </option>
              ))}
            </Select>
          </Field>

          {transferError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-300">
              {transferError}
            </p>
          )}
          {transferSuccess && (
            <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-300">
              <Check size={16} aria-hidden /> O‘quvchi yangi sinfga ko‘chirildi
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setTransferOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              type="button"
              onClick={handleTransfer}
              disabled={transferring || selectedNewClassId === activeStudent.classId}
            >
              {transferring ? 'Ko‘chirilmoqda...' : 'Sinfni ko‘chirish'}
            </Button>
          </div>
        </div>
      </Modal>

      {reportOpen && assignedClass && (
        <ReportModal
          klass={assignedClass}
          quarter={quarter}
          schoolYear={schoolYear}
          studentId={activeStudent.id}
          onClose={() => setReportOpen(false)}
        />
      )}
    </Modal>
  )
}
