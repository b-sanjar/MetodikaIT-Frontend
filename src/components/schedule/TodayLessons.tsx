import { useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarPlus, Check } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { rememberJournalClass } from '../../hooks/useJournalBoard'
import { useNow } from '../../hooks/useNow'
import { useSchedule } from '../../hooks/useSchedule'
import type { ClassGroup } from '../../types'
import { classLabel, classTone } from '../../utils/classes'
import { cn } from '../../utils/cn'
import { lessonsOfDay, SCHOOL_DAYS, slotsOf, toMinutes, weekdayOf, type DayLesson } from '../../utils/timetable'
import Button from '../Button'
import Card from '../Card'

const inWords = (minutes: number) =>
  minutes < 60 ? `${minutes} daqiqa` : `${Math.floor(minutes / 60)} soat${minutes % 60 ? ` ${minutes % 60} daqiqa` : ''}`

/** More classes at once than this are counted, not named */
const MANY = 3

interface Props {
  classes: ClassGroup[]
  /** Classes whose journal already has today's lesson; undefined until the server is updated */
  heldToday: string[] | undefined
}

/** The home page's line of today's lessons: which one is on now, what comes next, whose journal is still empty. */
export default function TodayLessons({ classes, heldToday }: Props) {
  const { user, canTeach } = useAuth()
  const navigate = useNavigate()
  const now = useNow()
  const { data } = useSchedule()
  if (!data) return null

  const mine = slotsOf(data.slots, user).filter((s) => classes.some((c) => c.id === s.classId))
  if (!mine.length) {
    if (!canTeach || !classes.length) return null
    return (
      <Card className="tone-gold flex flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:px-5">
        <span className="tone-fill flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white">
          <CalendarPlus size={21} aria-hidden />
        </span>
        <p className="min-w-0 flex-1 basis-60 text-sm text-gray-700 dark:text-gray-200">
          <strong className="block text-base text-gray-900 dark:text-white">Dars jadvalini kiriting</strong>
          Shunda bu yerda hozirgi va keyingi dars chiqadi, jurnal esa kerakli sinfda o‘zi ochiladi.
        </p>
        <Button onClick={() => navigate('/schedule')}>Jadval tuzish</Button>
      </Card>
    )
  }

  const today = weekdayOf(now)
  const lessons = lessonsOfDay(data, mine, today, now)
  const current = lessons.filter((l) => l.state === 'now')
  const next = lessons.find((l) => l.state === 'next')
  const minute = now.getHours() * 60 + now.getMinutes()
  const klassOf = (l: DayLesson) => classes.find((c) => c.id === l.slot.classId)!

  // The next school day that has lessons, for the evening and the weekend.
  const following = [1, 2, 3, 4, 5, 6, 7]
    .map((n) => ((today - 1 + n) % 7) + 1)
    .map((day) => ({ day, lessons: lessonsOfDay(data, mine, day, now) }))
    .find((d) => d.lessons.length)

  const open = (l: DayLesson) => {
    rememberJournalClass(l.slot.classId)
    const empty = l.state === 'now' && heldToday && !heldToday.includes(l.slot.classId)
    navigate('/journal', { state: empty ? { newLesson: true } : null })
  }

  const title = current.length
    ? current.length > MANY
      ? `Hozir ${current.length} ta sinfda dars`
      : `Hozir ${current.map((l) => classLabel(klassOf(l))).join(', ')}`
    : next
      ? `Keyingi dars ${classLabel(klassOf(next))}`
      : lessons.length
        ? 'Bugungi darslar tugadi'
        : 'Bugun dars yo‘q'
  const hint = current.length
    ? `${current[0].slot.lesson}-dars, tugashiga ${inWords(toMinutes(current[0].bell.end) - minute)}`
    : next
      ? `${next.bell.start} da, ${inWords(toMinutes(next.bell.start) - minute)}dan keyin`
      : following
        ? `${following.day === (today % 7) + 1 ? 'Ertaga' : SCHOOL_DAYS[following.day - 1]} ${following.lessons.length} ta dars, birinchisi ${following.lessons[0].bell.start} da`
        : ''

  return (
    <section aria-label="Bugungi darslar" className="flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-card lg:flex-row lg:items-stretch dark:border dark:border-edge dark:bg-surface">
      <button
        type="button"
        onClick={() => (current.length || next ? open(current[0] ?? next!) : navigate('/schedule'))}
        className={cn(
          'tile group flex shrink-0 cursor-pointer items-center gap-4 rounded-xl px-5 py-3.5 text-left lg:min-w-72',
          `tone-${current.length || next ? classTone(klassOf(current[0] ?? next!)) : 'violet'}`,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-display text-xl leading-tight font-extrabold">{title}</span>
          <span className="mt-0.5 block text-sm">{hint}</span>
        </span>
        <ArrowRight size={22} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1" />
      </button>
      {lessons.length > 0 && (
        <ol className="flex min-w-0 flex-1 gap-2 overflow-x-auto p-0.5 max-lg:-mx-3 max-lg:px-3.5">
          {lessons.map((l) => {
            const klass = klassOf(l)
            const held = heldToday?.includes(klass.id)
            const progress = (minute - toMinutes(l.bell.start)) / (toMinutes(l.bell.end) - toMinutes(l.bell.start))
            return (
              <li key={l.slot.id} className="min-w-31 flex-1">
                <button
                  type="button"
                  onClick={() => open(l)}
                  aria-current={l.state === 'now' ? 'time' : undefined}
                  className={cn(
                    `tone-${classTone(klass)} relative isolate flex h-full w-full cursor-pointer flex-col justify-center overflow-hidden rounded-xl px-3.5 py-2.5 text-left transition-transform hover:-translate-y-0.5`,
                    'bg-[color-mix(in_srgb,var(--tone)_13%,transparent)]',
                    l.state === 'now' && 'ring-2 ring-(--tone)',
                    l.state === 'done' && 'opacity-75',
                  )}
                >
                  {l.state === 'now' && (
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 origin-left bg-[color-mix(in_srgb,var(--tone)_20%,transparent)]"
                      style={{ transform: `scaleX(${progress})` }}
                    />
                  )}
                  <span className="text-[13px] text-gray-600 dark:text-gray-300">
                    {l.slot.lesson}-dars, {l.bell.start}
                  </span>
                  <span className="flex items-center gap-1.5 font-display text-lg leading-tight font-extrabold text-gray-900 dark:text-white">
                    {classLabel(klass)}
                    {held && <Check size={17} className="text-emerald-600 dark:text-emerald-300" aria-label="jurnalga yozilgan" />}
                  </span>
                  {l.state === 'done' && held === false && (
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-300">jurnalga yozilmagan</span>
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
