import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { rememberJournalClass } from '../hooks/useJournalBoard'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import Card from '../components/Card'
import Avatar from '../components/Avatar'
import StatCard from '../components/StatCard'
import { ErrorState, Spinner } from '../components/States'
import { formatDateShort, todayISO, weekday } from '../utils/format'
import { currentSchoolYear, schoolYearLabel } from '../utils/schoolYear'
import { cn } from '../utils/cn'

const SECTION_LINK =
  'text-sm font-medium text-primary-600 underline-offset-3 hover:underline dark:text-primary-300'

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const { quarter } = useQuarter()
  const { data, loading, error, reload } = useFetch(async () => {
    const [grades, classes, students, teachers, subjects] = await Promise.all([
      api.getGradeSummaries(),
      api.getClasses(),
      api.getStudents(),
      api.getTeachers(),
      api.getSubjects(),
    ])
    return { grades, classes, students, teachers, subjects }
  })

  const isTeacher = user?.role === 'teacher'
  const myClasses = useMemo(
    () =>
      (data?.classes ?? [])
        .filter(
          (c) =>
            isAdmin || c.teacherId === user?.id || c.tutorId === user?.id || (user?.classIds ?? []).includes(c.id),
        )
        .sort((a, b) => a.grade - b.grade || a.letter.localeCompare(b.letter)),
    [data, isAdmin, user],
  )

  if (loading) return <Spinner />
  if (error || !data) return <ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} />

  const today = todayISO()
  const classIds = new Set(myClasses.map((c) => c.id))
  const students = isTeacher ? data.students.filter((s) => classIds.has(s.classId)) : data.students
  const top = students.filter((s) => s.points > 0).sort((a, b) => b.points - a.points).slice(0, 6)
  const lessonCount = data.grades.reduce((sum, g) => sum + g.lessonCount, 0)

  return (
    <div className="flex flex-col gap-6">
      {/* The date on the board, the way every lesson starts, and the journals to open today */}
      <section className="board rounded-xl px-5 py-6 sm:px-8 sm:py-8">
        <h1 className="font-display text-[28px] leading-tight font-semibold text-white first-letter:uppercase sm:text-4xl">
          {weekday(today)}, {formatDateShort(today)}
        </h1>
        <p className="mt-2 text-[15px] text-[#cfe0d6]">
          {quarter}-chorak, {schoolYearLabel(currentSchoolYear())} o‘quv yili
        </p>

        {myClasses.length > 0 ? (
          <div className="mt-7">
            <h2 className="text-sm font-medium text-chalk">Sinf jurnalini oching</h2>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {myClasses.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/journal"
                    onClick={() => rememberJournalClass(c.id)}
                    className="flex h-12 items-center rounded-lg border border-white/35 px-4 font-display text-xl font-semibold text-white transition-colors hover:border-chalk hover:text-chalk"
                  >
                    {c.grade}-«{c.letter}»
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-6 max-w-lg text-[15px]">
            {isTeacher
              ? 'Sizga hali sinf biriktirilmagan. Administrator biriktirgach, jurnallaringiz shu yerda chiqadi.'
              : 'Hali sinf ochilmagan. Birinchi sinfni «Sinflar» bo‘limida qo‘shing.'}
          </p>
        )}
      </section>

      {!isTeacher && (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 sm:grid-cols-4 dark:border-edge dark:bg-edge">
          <StatCard to="/classes" label="sinf" value={String(data.classes.length)} />
          <StatCard to="/students" label="o‘quvchi" value={String(data.students.length)} />
          <StatCard to="/teachers" label="o‘qituvchi" value={String(data.teachers.length)} />
          <StatCard to="/subjects" label="fan" value={String(data.subjects.length)} />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-5">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-gray-900 dark:text-white">Dars ishlanmalari</h2>
            <Link to="/lessons" className={SECTION_LINK}>
              Barcha {lessonCount} ta dars
            </Link>
          </div>
          <ul className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 sm:grid-cols-4 dark:border-edge dark:bg-edge">
            {data.grades.map((g) => (
              <li key={g.grade} className="bg-white dark:bg-surface">
                <Link
                  to={`/lessons/${g.grade}`}
                  className={cn(
                    'flex h-full flex-col px-4 py-3.5 transition-colors hover:bg-primary-50 dark:hover:bg-surface-2',
                    g.lessonCount ? 'text-gray-900 dark:text-white' : 'text-gray-400',
                  )}
                >
                  <span className="font-display text-xl font-semibold">{g.grade}-sinf</span>
                  <span className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
                    {g.lessonCount ? `${g.lessonCount} ta dars` : 'Dars yo‘q'}
                  </span>
                </Link>
              </li>
            ))}
            {/* Fills the last cell so the grid stays a complete rectangle */}
            <li aria-hidden className="bg-white dark:bg-surface" />
          </ul>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-gray-900 dark:text-white">Faol o‘quvchilar</h2>
            <Link to="/leaderboard" className={SECTION_LINK}>
              To‘liq reyting
            </Link>
          </div>
          {top.length === 0 ? (
            <p className="py-6 text-sm text-gray-500 dark:text-gray-400">
              O‘quvchilar jurnalda baho olgach, shu yerda ko‘rinadi.
            </p>
          ) : (
            <ol className="divide-y divide-gray-100 dark:divide-edge">
              {top.map((s, i) => {
                const klass = data.classes.find((c) => c.id === s.classId)
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-4 text-right text-sm text-gray-500 tabular-nums">{i + 1}</span>
                    <Avatar name={s.name} size="sm" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">{s.name}</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {klass ? `${klass.grade}-«${klass.letter}» sinf` : ''}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-gray-900 tabular-nums dark:text-gray-100">
                      {s.points} <span className="font-normal text-gray-500 dark:text-gray-400">ball</span>
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </Card>
      </div>
    </div>
  )
}
