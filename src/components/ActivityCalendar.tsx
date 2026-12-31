import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { JournalOverview } from '../types'
import { cn } from '../utils/cn'
import { formatDateShort, todayISO, weekday } from '../utils/format'

type Day = JournalOverview['activity'][number]

const WEEKDAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
/** More lessons on a day than this are not counted in dots */
const MAX_DOTS = 4

const monthOf = (iso: string) => iso.slice(0, 7)
const shift = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + by, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** The quarter's lessons on an ordinary month calendar: a day with lessons is filled, a dot for each of them. */
export default function ActivityCalendar({ days }: { days: Day[] }) {
  const today = todayISO()
  const dates = days.map((d) => d.date).sort()
  const last = dates[dates.length - 1]
  const [month, setMonth] = useState(monthOf(last))
  const [picked, setPicked] = useState(last)

  const byDate = new Map(days.map((d) => [d.date, d]))
  const [y, m] = month.split('-').map(Number)
  const before = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const length = new Date(y, m, 0).getDate()
  const inMonth = days.filter((d) => monthOf(d.date) === month)
  const day = byDate.get(picked)

  const step = (by: number) => {
    const next = shift(month, by)
    setMonth(next)
    setPicked(dates.filter((d) => monthOf(d) === next).pop() ?? '')
  }
  const arrow = (by: number, label: string, disabled: boolean) => (
    <button
      type="button"
      onClick={() => step(by)}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent dark:text-gray-300 dark:hover:bg-surface-3"
    >
      {by < 0 ? <ChevronLeft size={19} aria-hidden /> : <ChevronRight size={19} aria-hidden />}
    </button>
  )

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="font-display text-base font-bold text-gray-900 dark:text-white">
          {MONTHS[m - 1]}
          <span className="ml-2 font-sans text-[13px] font-medium text-gray-500 dark:text-gray-400">
            {inMonth.length ? `${inMonth.reduce((n, d) => n + d.lessons, 0)} ta dars o‘tilgan` : 'dars o‘tilmagan'}
          </span>
        </p>
        <span className="-mr-2 flex">
          {arrow(-1, 'Oldingi oy', month <= monthOf(dates[0]))}
          {arrow(1, 'Keyingi oy', month >= (monthOf(last) > monthOf(today) ? monthOf(last) : monthOf(today)))}
        </span>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((name) => (
          <span key={name} className="py-1 text-xs text-gray-500 dark:text-gray-400">
            {name}
          </span>
        ))}
        {Array.from({ length }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, '0')}`
          const held = byDate.get(date)
          const isToday = date === today && 'ring-2 ring-primary-500 ring-inset dark:ring-gold'
          const style = i === 0 ? { gridColumnStart: before + 1 } : undefined
          return held ? (
            <button
              key={date}
              type="button"
              style={style}
              onClick={() => setPicked(date)}
              aria-pressed={picked === date}
              aria-label={`${formatDateShort(date)}, ${held.lessons} ta dars`}
              className={cn(
                'tone-fill flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-sm leading-none font-bold text-white shadow-none! transition-transform hover:scale-108',
                picked === date && 'outline-2 outline-offset-1 outline-gray-900 dark:outline-white',
                isToday,
              )}
            >
              {i + 1}
              <span aria-hidden className="flex gap-0.5">
                {Array.from({ length: Math.min(held.lessons, MAX_DOTS) }, (_, n) => (
                  <i key={n} className="h-1 w-1 rounded-full bg-white" />
                ))}
              </span>
            </button>
          ) : (
            <span key={date} style={style} className={cn('flex h-10 items-center justify-center rounded-lg text-sm text-gray-500 dark:text-gray-400', isToday)}>
              {i + 1}
            </span>
          )
        })}
      </div>
      <p aria-live="polite" className="mt-3 rounded-lg bg-[color-mix(in_srgb,var(--tone)_11%,transparent)] px-3.5 py-2.5 text-sm text-gray-700 dark:text-gray-200">
        {day ? (
          <>
            <strong className="text-gray-900 dark:text-white">
              {formatDateShort(day.date)}, {weekday(day.date)}
            </strong>
            <span className="block text-[13px]">
              {day.lessons} ta dars, {day.grades} ta baho, {day.absences ? `${day.absences} kishi kelmagan` : 'hamma kelgan'}
            </span>
          </>
        ) : (
          'Bu oyda hali dars o‘tilmagan'
        )}
      </p>
    </div>
  )
}
