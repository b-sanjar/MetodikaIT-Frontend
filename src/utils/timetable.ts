import type { BellTime, Schedule, ScheduleSlot, SessionUser } from '../types'

export const SCHOOL_DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma']

/** The most lessons a day can have */
export const MAX_LESSONS = 8

/** 1 Monday … 7 Sunday */
export const weekdayOf = (date: Date) => date.getDay() || 7

export const toMinutes = (clock: string) => {
  const [h, m] = clock.split(':').map(Number)
  return h * 60 + m
}

export const toClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

export const inWords = (minutes: number) =>
  minutes < 60 ? `${minutes} daqiqa` : `${Math.floor(minutes / 60)} soat${minutes % 60 ? ` ${minutes % 60} daqiqa` : ''}`

const minuteOf = (date: Date) => date.getHours() * 60 + date.getMinutes()

/** The lesson hour going on, whether or not the user has a lesson in it */
export function hourNow(bells: BellTime[], now: Date) {
  const minute = minuteOf(now)
  const i = weekdayOf(now) > SCHOOL_DAYS.length ? -1 : bells.findIndex((b) => toMinutes(b.start) <= minute && minute < toMinutes(b.end))
  if (i < 0) return null
  const [start, end] = [toMinutes(bells[i].start), toMinutes(bells[i].end)]
  return { lesson: i + 1, passed: (minute - start) / (end - start), left: end - minute }
}

/** What the school is doing now, in a few words */
export function schoolNow(bells: BellTime[], now: Date): string {
  if (weekdayOf(now) > SCHOOL_DAYS.length) return `Dushanba ${bells[0].start} da boshlanadi`
  const hour = hourNow(bells, now)
  if (hour) return `${hour.lesson}-dars, tugashiga ${inWords(hour.left)}`
  const minute = minuteOf(now)
  const next = bells.findIndex((b) => toMinutes(b.start) > minute)
  if (next < 0) return 'Bugungi darslar tugadi'
  if (next === 0) return `1-dars ${bells[0].start} da boshlanadi`
  return `Tanaffus, ${next + 1}-dars ${inWords(toMinutes(bells[next].start) - minute)}dan keyin`
}

/** A teacher's own lessons; an administrator sees everyone's. */
export function slotsOf(slots: ScheduleSlot[], user: SessionUser | null): ScheduleSlot[] {
  return user?.role === 'teacher' ? slots.filter((s) => s.teacherId === user.id) : slots
}

export interface DayLesson {
  slot: ScheduleSlot
  bell: BellTime
  state: 'done' | 'now' | 'next' | 'later'
}

/** One day's lessons in order; `next` is the first one that has not begun. */
export function lessonsOfDay(schedule: Schedule, slots: ScheduleSlot[], weekday: number, now: Date): DayLesson[] {
  const minute = weekday === weekdayOf(now) ? now.getHours() * 60 + now.getMinutes() : -1
  const day = slots
    .filter((s) => s.weekday === weekday && schedule.bells[s.lesson - 1])
    .sort((a, b) => a.lesson - b.lesson)
    .map((slot) => ({ slot, bell: schedule.bells[slot.lesson - 1] }))
  const upcoming = day.find(({ bell }) => toMinutes(bell.start) > minute)?.slot.lesson
  return day.map(({ slot, bell }) => ({
    slot,
    bell,
    state:
      toMinutes(bell.end) <= minute ? 'done' : toMinutes(bell.start) <= minute ? 'now' : slot.lesson === upcoming ? 'next' : 'later',
  }))
}

/** The lesson the user is giving at this moment, when it is a single one. */
export function teachingNow(schedule: Schedule | null, user: SessionUser | null, now = new Date()) {
  if (!schedule) return null
  const current = lessonsOfDay(schedule, slotsOf(schedule.slots, user), weekdayOf(now), now).filter((l) => l.state === 'now')
  if (current.length !== 1) return null
  const { slot, bell } = current[0]
  return { slot, bell, startedAt: new Date(now).setHours(0, toMinutes(bell.start), 0, 0) }
}
