import { useMemo, useState } from 'react'
import { ArrowRightLeft, Award, Check, Copy, Link2 } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useCountUp } from '../hooks/useCountUp'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import { currentSchoolYear } from '../utils/schoolYear'
import Avatar from './Avatar'
import Button from './Button'
import { Field, Select } from './Field'
import Modal from './Modal'
import RankBadge from './RankBadge'
import StudentQuarterChart from './StudentQuarterChart'
import {
  computeStats,
  evaluateAchievements,
  rankProgress,
} from '../utils/gamification'
import { cn } from '../utils/cn'
import { formatDateShort } from '../utils/format'
import type { BadgeDef, ClassGroup, Student } from '../types'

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
  const [allClasses, setAllClasses] = useState<ClassGroup[]>([])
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

  const points = useCountUp(activeStudent?.points ?? 0)
  const [copiedPin, setCopiedPin] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  // Journal statistics and achievements count the school year shown, never earlier years.
  const stats = useMemo(() => computeStats(year.data?.entries ?? []), [year.data])
  const history = historyQuery.data ?? []

  if (!activeStudent) return null

  const { rank, next, pct, remaining } = rankProgress(activeStudent.points)
  const achievements = evaluateAchievements(activeStudent, stats, position)
  const unlockedCount = achievements.filter((a) => a.unlocked).length
  const ownBadges = (activeStudent.badges || [])
    .map((id) => badgeDefs.find((d) => d.id === id))
    .filter((d): d is BadgeDef => Boolean(d))

  const copy = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const openTransfer = async () => {
    setTransferOpen(true)
    setTransferError(null)
    setSelectedNewClassId(activeStudent.classId)
    if (allClasses.length === 0) setAllClasses(await api.getClasses().catch(() => []))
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
        <section className="grid gap-5 sm:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_320px]">
          <Avatar name={activeStudent.name} size="xl" className="hidden sm:inline-flex" />
          <div className="flex flex-col justify-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <RankBadge rank={rank} />
              {position > 0 && (
                <span className="text-sm text-gray-600 dark:text-gray-300">Reytingda {position}-o‘rin</span>
              )}
            </div>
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
              {(isAdmin || user?.role === 'teacher') && (
                <Button variant="outline" size="sm" onClick={openTransfer}>
                  <ArrowRightLeft size={14} aria-hidden /> Sinfni ko‘chirish
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center sm:col-span-2 lg:col-span-1">
            <p className="flex items-baseline gap-1.5">
              <span className="font-display text-4xl leading-none font-semibold text-gray-900 tabular-nums dark:text-white">
                {points}
              </span>
              <span className="text-sm text-gray-600 dark:text-gray-300">ball</span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-sm bg-gray-200 dark:bg-surface-4">
              <div className={cn('h-full', rank.bar)} style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1.5 text-[13px] text-gray-600 dark:text-gray-300">
              {next ? `«${next.name}» unvoniga ${remaining} ball qoldi` : 'Eng yuqori unvon olingan'}
            </p>
          </div>
        </section>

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
          <div className="grid grid-cols-1 gap-8 border-t border-gray-200 pt-6 lg:grid-cols-2 dark:border-edge">
            <section>
              <h3 className="font-display text-lg font-semibold text-gray-900 dark:text-white">Yutuqlar</h3>
              <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">
                {achievements.length} tadan {unlockedCount} tasi olingan
              </p>

              {ownBadges.length > 0 && (
                <ul className="mt-4 flex flex-col gap-2">
                  {ownBadges.map((b) => (
                    <li key={b.id} className="flex items-start gap-2.5 text-sm">
                      <Award size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
                      <span>
                        <span className="font-medium text-gray-900 dark:text-white">{b.name}</span>
                        <span className="text-gray-600 dark:text-gray-300"> nishoni: {b.description}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <ul className="mt-4 divide-y divide-gray-200 border-y border-gray-200 dark:divide-edge dark:border-edge">
                {achievements.map((a) => {
                  const Icon = a.def.icon
                  return (
                    <li key={a.def.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 py-2.5">
                      <Icon
                        size={18}
                        aria-hidden
                        className={a.unlocked ? a.def.tone : 'text-gray-300 dark:text-surface-4'}
                      />
                      <span className="min-w-0">
                        <span
                          className={cn(
                            'block text-sm font-medium',
                            a.unlocked ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300',
                          )}
                        >
                          {a.def.name}
                        </span>
                        <span className="block text-[13px] text-gray-500 dark:text-gray-400">{a.def.description}</span>
                      </span>
                      {a.unlocked ? (
                        <span className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-600 dark:text-emerald-300">
                          <Check size={14} aria-hidden /> Olindi
                        </span>
                      ) : (
                        <span className="text-[13px] text-gray-500 tabular-nums dark:text-gray-400">
                          {Math.min(a.value, a.def.target)} / {a.def.target}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>

            <section>
              <h3 className="font-display text-lg font-semibold text-gray-900 dark:text-white">Ballar tarixi</h3>
              {history.length ? (
                <>
                  <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">Oxirgi {history.length} ta yozuv</p>
                  <ul className="mt-4 divide-y divide-gray-200 border-y border-gray-200 dark:divide-edge dark:border-edge">
                    {history.map((e) => {
                      const badge = e.badgeId ? badgeDefs.find((d) => d.id === e.badgeId) : null
                      return (
                        <li key={e.id} className="grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-3 py-2.5 text-sm">
                          <span className="text-[13px] text-gray-500 dark:text-gray-400">{formatDateShort(e.date)}</span>
                          <span className="min-w-0 text-gray-800 dark:text-gray-100">
                            {e.reason}
                            {badge && <span className="text-amber-600 dark:text-amber-300"> («{badge.name}» nishoni)</span>}
                          </span>
                          <span
                            className={cn(
                              'font-semibold tabular-nums',
                              e.delta >= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-red-600 dark:text-red-300',
                            )}
                          >
                            {e.delta >= 0 ? `+${e.delta}` : `−${Math.abs(e.delta)}`}
                          </span>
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
          </div>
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
    </Modal>
  )
}
