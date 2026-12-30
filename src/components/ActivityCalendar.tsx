import type { JournalOverview } from '../types'
import { formatDateShort, todayISO } from '../utils/format'
import { cn } from '../utils/cn'

type Day = JournalOverview['activity'][number]

const WEEKDAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh']
const MIN_WEEKS = 10

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const plus = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const monday = (d: Date) => plus(d, -((d.getDay() + 6) % 7))

/** The quarter's teaching days, a column a week: the more lessons on a day, the stronger its colour. */
export default function ActivityCalendar({ days }: { days: Day[] }) {
  const today = todayISO()
  const byDate = new Map(days.map((d) => [d.date, d]))
  const dates = days.map((d) => d.date).sort()
  const start = monday(parse(dates[0]))
  const end = monday(parse(dates[dates.length - 1]))
  const weekCount = Math.max(MIN_WEEKS, Math.round((end.getTime() - start.getTime()) / 6048e5) + 1)
  const weeks = Array.from({ length: weekCount }, (_, w) => plus(start, w * 7))
  const most = Math.max(...days.map((d) => d.lessons))

  return (
    <div
      role="img"
      aria-label={`Chorakda ${days.length} kun dars o‘tilgan`}
      className="grid gap-1 text-[11px] text-gray-500 dark:text-gray-400"
      style={{ gridTemplateColumns: `1.5rem repeat(${weekCount}, minmax(0, 1fr))` }}
    >
      <span />
      {weeks.map((w, i) => (
        <span key={i} className="h-4 whitespace-nowrap">
          {(i === 0 || w.getMonth() !== weeks[i - 1].getMonth()) && formatDateShort(iso(w)).split('-')[1].slice(0, 3)}
        </span>
      ))}
      {WEEKDAYS.map((name, row) => [
        <span key={name} className="self-center">
          {name}
        </span>,
        ...weeks.map((w) => {
          const date = iso(plus(w, row))
          const day = byDate.get(date)
          return (
            <span
              key={date}
              title={day ? `${formatDateShort(date)}: ${day.lessons} dars, ${day.grades} baho, ${day.absences} kishi kelmagan` : formatDateShort(date)}
              className={cn(
                'day flex h-7 items-center justify-center rounded-md text-xs font-bold tabular-nums transition-transform hover:scale-115 sm:h-8',
                day ? 'text-white' : 'bg-gray-100 text-transparent dark:bg-surface-2',
                date === today && 'ring-2 ring-primary-500 ring-offset-2 dark:ring-gold dark:ring-offset-surface',
              )}
              style={day && { backgroundColor: `color-mix(in srgb, var(--tone-2), var(--tone) ${Math.round((day.lessons / most) * 100)}%)`, backgroundImage: 'linear-gradient(rgb(0 0 0 / .28), rgb(0 0 0 / .28))' }}
            >
              {day?.lessons}
            </span>
          )
        }),
      ])}
    </div>
  )
}
