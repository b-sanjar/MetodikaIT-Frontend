import type { BellTime, Schedule, ScheduleSlot, SessionUser } from '../types'

export const SCHOOL_DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']

/** 1 Monday … 7 Sunday */
export const weekdayOf = (date: Date) => date.getDay() || 7

export const toMinutes = (clock: string) => {
  const [h, m] = clock.split(':').map(Number)
  return h * 60 + m
}

export const toClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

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
