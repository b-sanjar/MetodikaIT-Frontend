import { useMemo, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarPlus, CalendarX, Check, ClipboardList, GraduationCap, Layers, School, Star, TrendingDown, TriangleAlert, Users } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import ActivityCalendar from '../components/ActivityCalendar'
import Button from '../components/Button'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import ClassTiles from '../components/ClassTiles'
import Num from '../components/Num'
import PageHeader from '../components/PageHeader'
import RankGem from '../components/RankGem'
import { Stars } from '../components/Sky'
import TodayLessons from '../components/schedule/TodayLessons'
import { GRADE_BAR } from '../components/journal/grades'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { teachesClass } from '../utils/access'
import { byClass, classLabel } from '../utils/classes'
import { cn } from '../utils/cn'
import { rankFor } from '../utils/gamification'
import { formatDateShort, todayISO, weekday } from '../utils/format'
import { dayTime } from '../utils/sections'

const H2 = 'star-title font-display text-lg font-bold text-gray-900 dark:text-white'
const QUARTERS = ['I', 'II', 'III', 'IV']
const GRADES = [5, 4, 3, 2] as const
/** Beside the other panels the list scrolls and holds more; under them it is a short one */
const TOP = 30
const TOP_SHORT = 10
const GREETINGS = { dawn: 'Xayrli tong', day: 'Assalomu alaykum', sunset: 'Xayrli kech', night: 'Xayrli kech' }

const REASONS = {
  low: { text: 'o‘rtachasi past', icon: TriangleAlert, tone: 'bg-red-100 text-red-700 dark:bg-red-400/20 dark:text-red-200' },
  falling: { text: 'bahosi tushyapti', icon: TrendingDown, tone: 'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200' },
  absent: { text: 'ko‘p dars qoldirgan', icon: CalendarX, tone: 'bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200' },
}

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
  const { week, recent, activity } = data.overview
  const attention = data.overview.attention.flatMap((a) => {
    const student = data.students.find((s) => s.id === a.studentId)
    return student ? [{ ...a, student, klass: data.classes.find((c) => c.id === a.classId) }] : []
  })
  const overviewOf = (id: string) => data.overview.classes.find((c) => c.classId === id)
  const classIds = new Set(myClasses.map((c) => c.id))
  const students = isTeacher ? data.students.filter((s) => classIds.has(s.classId)) : data.students
  const top = students.filter((s) => s.points > 0).sort((a, b) => b.points - a.points).slice(0, TOP)
  const graded = myClasses.filter((c) => Object.values(overviewOf(c.id)?.counts ?? {}).some((n) => n > 0))

  const counters = isTeacher
    ? [
        { to: '/journal', label: 'dars (7 kun)', value: week.lessons, icon: ClipboardList },
        { to: '/journal', label: 'baho (7 kun)', value: week.grades, icon: Star },
        { to: '/students', label: 'o‘quvchi', value: students.length, icon: Users },
      ]
    : [
        { to: '/students', label: 'o‘quvchi', value: data.students.length, icon: Users },
        { to: '/teachers', label: 'o‘qituvchi', value: data.teachers.length, icon: GraduationCap },
        { to: '/classes', label: 'sinf', value: data.classes.length, icon: School },
        { to: '/subjects', label: 'fan', value: data.subjects.length, icon: Layers },
      ]

  return (
    <div>
      <PageHeader
        large
        title={`${GREETINGS[dayTime()]}, ${user?.name ?? ''}`}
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
      >
        <ul className="flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-2">
          {counters.map(({ to, label, value, icon: Icon }) => (
            <li key={label}>
              <Link
                to={to}
                className="flex items-center gap-3 rounded-xl whitespace-nowrap max-sm:gap-2 bg-[color-mix(in_srgb,var(--sky-1)_78%,transparent)] py-2 pr-4 pl-3 transition-colors hover:bg-(--sky-1)"
              >
                <Icon size={20} className="text-gold" aria-hidden />
                <Num value={value} className="num-white text-2xl" />
                <span className="text-sm max-sm:text-[13px]">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageHeader>

      <div className="flex flex-col gap-4 sm:gap-5">
        <TodayLessons classes={myClasses} heldToday={data.overview.heldToday} />
        {myClasses.length > 0 ? (
          <ClassTiles classes={myClasses} students={data.students} overview={data.overview} quarterName={`${QUARTERS[quarter - 1]} chorak`} />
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

        <div className="grid gap-4 sm:gap-5 lg:grid-cols-2 2xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)]">
          <Card className="tone-orange p-5">
            <h2 className={H2}>E’tibor kerak</h2>
            <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">Bahosi pasaygan yoki ko‘p dars qoldirgan o‘quvchilar</p>
            {attention.length === 0 ? (
              <p className="flex items-center gap-3 py-8 text-sm text-gray-600 dark:text-gray-300">
                <span className="tone-fill tone-green flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white">
                  <Check size={20} aria-hidden />
                </span>
                {graded.length ? 'Hammasi joyida: bu chorakda ogohlantirish yo‘q.' : 'Baho va davomat yig‘ilgach, shu yerda chiqadi.'}
              </p>
            ) : (
              <ul className="mt-2">
                {attention.map(({ student, klass, average, absences, reasons }) => {
                  const { icon: Icon, tone } = REASONS[reasons[0]]
                  return (
                    <li key={student.id}>
                      <Link
                        to={`/students?student=${student.id}`}
                        className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-gray-100 dark:hover:bg-surface-2"
                      >
                        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', tone)}>
                          <Icon size={18} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{student.name}</span>
                          <span className="text-[13px] text-gray-500 dark:text-gray-400">
                            {klass && `${classLabel(klass)} sinf, `}
                            {reasons.map((r) => (r === 'absent' ? `${absences} dars qoldirgan` : REASONS[r].text)).join(', ')}
                          </span>
                        </span>
                        {average !== null && (
                          <span className="font-display text-lg font-extrabold text-gray-900 tabular-nums dark:text-white">{average.toFixed(2)}</span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card className="tone-violet flex flex-col p-5">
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
              <ul className="mt-5 flex flex-1 flex-col gap-3">
                {graded.map((c) => {
                  const counts = overviewOf(c.id)!.counts
                  const total = GRADES.reduce((sum, g) => sum + counts[g], 0)
                  return (
                    <li key={c.id} className="flex max-h-28 min-h-9 flex-1 items-center gap-3">
                      <span className="w-14 shrink-0 font-bold text-gray-900 dark:text-white">{classLabel(c)}</span>
                      <span
                        role="img"
                        aria-label={GRADES.map((g) => `«${g}» baho ${counts[g]} ta`).join(', ')}
                        className="flex h-full flex-1 gap-0.75"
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

          <section
            className={cn(
              'stage on-hero relative isolate flex flex-col overflow-hidden rounded-xl p-5 text-white lg:max-2xl:order-last lg:max-2xl:col-span-2',
              top.length > 0 && '2xl:row-span-2 2xl:min-h-120',
            )}
          >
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
              // As tall as the panels beside it, whatever they hold; the rest of the list scrolls
              <div className="relative mt-3 2xl:min-h-0 2xl:flex-1">
                <ol className="-mx-2 flex flex-col gap-1 lg:max-2xl:grid lg:max-2xl:grid-cols-2 2xl:absolute 2xl:inset-0 2xl:overflow-y-auto">
                  {top.map((s, i) => {
                    const klass = data.classes.find((c) => c.id === s.classId)
                    const rank = rankFor(s.points)
                    return (
                      <li key={s.id} className={cn('medal-in', i >= TOP_SHORT && 'max-2xl:hidden')} style={{ '--i': i, '--glow': rank.gem[1] } as CSSProperties}>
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
                            <span className="block truncate text-[13px] text-white/80">
                              {klass ? `${classLabel(klass)}, ` : ''}
                              <span className="lit font-semibold">{rank.name.toLowerCase()}</span>
                            </span>
                          </span>
                          <Num value={s.points} className="num-gold text-xl" />
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </section>

          {activity.length > 0 && (
            <Card className="tone-teal p-5">
              <h2 className={H2}>Dars kalendari</h2>
              <p className="mt-0.5 mb-3 text-[13px] text-gray-500 dark:text-gray-400">
                Bo‘yalgan kunda dars o‘tilgan, har nuqta bitta dars. Kunni bossangiz, natijasi chiqadi.
              </p>
              <ActivityCalendar key={quarter} days={activity} />
            </Card>
          )}

          {recent.length > 0 && (
            <Card className="tone-sky p-5">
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
      </div>
    </div>
  )
}
