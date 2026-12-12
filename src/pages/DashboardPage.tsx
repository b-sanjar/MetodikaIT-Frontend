import { useMemo, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarPlus, ClipboardList, GraduationCap, Layers, School, Users } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import Button from '../components/Button'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import ClassOverviewCard from '../components/ClassOverviewCard'
import Num from '../components/Num'
import PageHeader from '../components/PageHeader'
import RankGem from '../components/RankGem'
import { Stars } from '../components/Sky'
import StatCard from '../components/StatCard'
import { GRADE_BAR } from '../components/journal/grades'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { teachesClass } from '../utils/access'
import { byClass, classLabel } from '../utils/classes'
import { cn } from '../utils/cn'
import { rankFor } from '../utils/gamification'
import { formatDateShort, todayISO, weekday } from '../utils/format'

const H2 = 'star-title font-display text-lg font-bold text-gray-900 dark:text-white'
const QUARTERS = ['I', 'II', 'III', 'IV']
const GRADES = [5, 4, 3, 2] as const

export default function DashboardPage() {
  const { user } = useAuth()
  const { quarter } = useQuarter()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useFetch(async () => {
    const [overview, classes, students, teachers, subjects] = await Promise.all([
      api.getJournalOverview(quarter),
      api.getClasses(),
      api.getStudents(),
      api.getTeachers(),
      api.getSubjects(),
    ])
    return { overview, classes, students, teachers, subjects }
  }, [quarter])

  const isTeacher = user?.role === 'teacher'
  const myClasses = useMemo(
    () => (data?.classes ?? []).filter((c) => teachesClass(user, c)).sort(byClass),
    [data, user],
  )

  if (loading && !data)
    return (
      <PageState>
        <Spinner />
      </PageState>
    )
  if (error || !data)
    return (
      <PageState>
        <ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} />
      </PageState>
    )

  const today = todayISO()
  const { week, recent } = data.overview
  const overviewOf = (id: string) => data.overview.classes.find((c) => c.classId === id)
  const classIds = new Set(myClasses.map((c) => c.id))
  const students = isTeacher ? data.students.filter((s) => classIds.has(s.classId)) : data.students
  const top = students.filter((s) => s.points > 0).sort((a, b) => b.points - a.points).slice(0, 7)
  const graded = myClasses.filter((c) => Object.values(overviewOf(c.id)?.counts ?? {}).some((n) => n > 0))

  return (
    <div>
      <PageHeader
        title={`Assalomu alaykum, ${user?.name ?? ''}`}
        subtitle={
          <p>
            <span className="inline-block first-letter:uppercase">{weekday(today)}</span>, {formatDateShort(today)}.{' '}
            {week.lessons
              ? `So‘nggi 7 kunda ${week.lessons} ta dars o‘tildi, ${week.grades} ta baho qo‘yildi.`
              : `Hozir ${QUARTERS[quarter - 1]} chorak.`}
          </p>
        }
        actions={
          myClasses.length > 0 && (
            <>
              <Button variant="glass" onClick={() => navigate('/journal')}>
                <ClipboardList size={18} aria-hidden /> Jurnal
              </Button>
              <Button variant="gold" onClick={() => navigate('/journal', { state: { newLesson: true } })}>
                <CalendarPlus size={18} aria-hidden /> Dars o‘tish
              </Button>
            </>
          )
        }
      />

      <div className="flex flex-col gap-5">
        {myClasses.length > 0 ? (
          <ul className={cn('grid gap-4 sm:grid-cols-2 sm:gap-5', myClasses.length !== 2 && 'xl:grid-cols-3')}>
            {myClasses.map((c) => (
              <li key={c.id} className="sm:max-xl:last:odd:col-span-2">
                <ClassOverviewCard
                  klass={c}
                  studentCount={data.students.filter((s) => s.classId === c.id).length}
                  overview={overviewOf(c.id)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Card>
            <EmptyState
              title={isTeacher ? 'Sizga hali sinf biriktirilmagan' : 'Hali sinf ochilmagan'}
              hint={
                isTeacher
                  ? 'Administrator biriktirgach, sinflaringiz va ularning natijalari shu yerda chiqadi.'
                  : 'Birinchi sinfni qo‘shing, keyin unga o‘quvchi va o‘qituvchi biriktirasiz.'
              }
              action={!isTeacher && <Button onClick={() => navigate('/classes')}>Sinf qo‘shish</Button>}
            />
          </Card>
        )}

        {!isTeacher && (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:max-lg:grid-cols-4 xl:grid-cols-4">
            <StatCard to="/students" label="o‘quvchi" value={data.students.length} icon={Users} tone="lapis" />
            <StatCard to="/teachers" label="o‘qituvchi" value={data.teachers.length} icon={GraduationCap} tone="teal" />
            <StatCard to="/classes" label="sinf" value={data.classes.length} icon={School} tone="orange" />
            <StatCard to="/subjects" label="fan" value={data.subjects.length} icon={Layers} tone="pink" />
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-5">
            <Card className="tone-violet p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
                <h2 className={H2}>Baholar taqsimoti, {QUARTERS[quarter - 1]} chorak</h2>
                <ul className="flex gap-4 text-[13px] text-gray-600 dark:text-gray-300">
                  {GRADES.map((g) => (
                    <li key={g} className="flex items-center gap-1.5">
                      <span className={cn('h-2.5 w-2.5 rounded-[3px]', GRADE_BAR[g])} aria-hidden />«{g}»
                    </li>
                  ))}
                </ul>
              </div>
              {graded.length === 0 ? (
                <p className="py-8 text-sm text-gray-500 dark:text-gray-400">
                  Bu chorakda hali baho qo‘yilmagan. Birinchi baholardan keyin sinflarni shu yerda solishtirasiz.
                </p>
              ) : (
                <ul className="mt-5 flex flex-col gap-3">
                  {graded.map((c) => {
                    const counts = overviewOf(c.id)!.counts
                    const total = GRADES.reduce((sum, g) => sum + counts[g], 0)
                    return (
                      <li key={c.id} className="flex items-center gap-3">
                        <span className="w-14 shrink-0 font-bold text-gray-900 dark:text-white">{classLabel(c)}</span>
                        <span
                          role="img"
                          aria-label={GRADES.map((g) => `«${g}» baho ${counts[g]} ta`).join(', ')}
                          className="flex h-9 flex-1 gap-0.75"
                        >
                          {GRADES.filter((g) => counts[g] > 0).map((g) => (
                            <span
                              key={g}
                              title={`«${g}» baho: ${counts[g]} ta`}
                              className={cn(
                                'flex min-w-1.5 items-center justify-center overflow-hidden rounded-md text-[13px] font-bold tabular-nums',
                                GRADE_BAR[g],
                                g === 3 ? 'text-gray-950' : 'text-white dark:text-gray-950',
                              )}
                              style={{ flexGrow: counts[g], flexBasis: 0 }}
                            >
                              {counts[g] / total >= 0.08 && counts[g]}
                            </span>
                          ))}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            {recent.length > 0 && (
              <Card className="tone-sky p-5 sm:p-6">
                <h2 className={H2}>Oxirgi darslar</h2>
                <ul className="mt-2 divide-y divide-gray-200 dark:divide-edge">
                  {recent.map((r) => {
                    const klass = data.classes.find((c) => c.id === r.classId)
                    return (
                      <li key={r.id} className="flex items-center gap-x-4 py-3 text-sm">
                        <span className="w-20 shrink-0 text-[13px] text-gray-500 max-sm:hidden dark:text-gray-400">{formatDateShort(r.date)}</span>
                        {klass && <ClassBadge klass={klass} className="h-9 min-w-14 px-2 text-[13px]" />}
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-gray-800 sm:line-clamp-1 dark:text-gray-100">{r.lessonTitle}</span>
                          <span className="block text-[13px] text-gray-500 dark:text-gray-400">
                            <span className="sm:hidden">{formatDateShort(r.date)}. </span>
                            {r.lessonType === 'control' && <span className="font-semibold text-purple-600 dark:text-purple-300">Oraliq nazorat. </span>}
                            {r.absent ? `${r.absent} o‘quvchi kelmagan` : 'Hamma qatnashgan'}
                          </span>
                        </span>
                        <span className="shrink-0 text-right leading-tight">
                          <Num value={r.average} decimals={2} className="ml-auto block text-xl" />
                          <span className="text-xs text-gray-500 dark:text-gray-400">o‘rtacha</span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            )}
          </div>

          <section className="stage on-hero relative isolate overflow-hidden rounded-xl p-5 text-white sm:p-6">
            <Stars count={14} />
            <div className="relative flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-bold">Faol o‘quvchilar</h2>
              <Link to="/leaderboard" className="text-sm font-semibold text-[#ffd465] underline-offset-3 hover:underline">
                Reyting
              </Link>
            </div>
            {top.length === 0 ? (
              <p className="relative py-6 text-sm text-white/85">O‘quvchilar jurnalda baho olgach, shu yerda ko‘rinadi.</p>
            ) : (
              <ol className="relative mt-3 flex flex-col gap-1">
                {top.map((s, i) => {
                  const klass = data.classes.find((c) => c.id === s.classId)
                  const rank = rankFor(s.points)
                  return (
                    <li key={s.id} className="medal-in" style={{ '--i': i, '--glow': rank.gem[1] } as CSSProperties}>
                      <Link
                        to={`/students?student=${s.id}`}
                        className={cn(
                          'medal flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/14',
                          i === 0 && 'bg-white/12',
                        )}
                      >
                        <span className="w-4 shrink-0 text-center text-sm font-bold tabular-nums">{i + 1}</span>
                        <span className="relative">
                          <span aria-hidden className="medal-glow absolute -inset-2 rounded-full" />
                          <RankGem rank={rank} size={i === 0 ? 46 : 36} alive={i === 0} className="medal-tilt" />
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-sm font-semibold">{s.name}</span>
                          <span className="text-[13px] text-white/80">
                            {klass ? `${classLabel(klass)} sinf, ` : ''}
                            <span className="lit font-semibold">{rank.name.toLowerCase()}</span>
                          </span>
                        </span>
                        <Num value={s.points} className="num-gold text-xl" />
                      </Link>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
