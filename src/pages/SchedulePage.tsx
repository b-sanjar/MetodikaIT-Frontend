import { Fragment, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Bell, CalendarPlus, GripVertical, Plus, Soup, X } from 'lucide-react'
import * as api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { useNow } from '../hooks/useNow'
import { loadSchedule, updateSchedule, useSchedule } from '../hooks/useSchedule'
import Button from '../components/Button'
import Card from '../components/Card'
import { Select } from '../components/Field'
import PageHeader from '../components/PageHeader'
import BellsModal from '../components/schedule/BellsModal'
import HourStar from '../components/schedule/HourStar'
import LessonTile from '../components/schedule/LessonTile'
import SlotModal from '../components/schedule/SlotModal'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import type { ClassGroup, ScheduleSlot } from '../types'
import { teachesClass } from '../utils/access'
import { byClass, classLabel, classPattern, classTone } from '../utils/classes'
import { cn } from '../utils/cn'
import { startDrag } from '../utils/drag'
import { formatDateShort } from '../utils/format'
import { hourNow, inWords, schoolNow, SCHOOL_DAYS, slotsOf, toMinutes, weekdayOf } from '../utils/timetable'

const DAYS = SCHOOL_DAYS.map((name, i) => ({ value: i + 1, label: name, short: name.slice(0, 2) }))

/** A break at least this long gets a line of its own on the board */
const LONG_BREAK = 25

/** The date of a weekday in this week; at the weekend, in the coming one */
function dateIn(now: Date, weekday: number) {
  const today = weekdayOf(now)
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + weekday - today + (today > DAYS.length ? 7 : 0))
  const [number, month] = formatDateShort(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`).split('-')
  return { number, month }
}

/** Today and the hour going on */
const NOW = 'bg-gold text-gold-ink'

interface Cell {
  weekday: number
  lesson: number
}

const cellUnder = (x: number, y: number): Cell | null => {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell-day]')
  return el ? { weekday: Number(el.dataset.cellDay), lesson: Number(el.dataset.cellLesson) } : null
}

export default function SchedulePage() {
  const { user, isAdmin, canTeach } = useAuth()
  const { data: schedule, error: scheduleError } = useSchedule()
  const people = useFetch(async () => {
    const [classes, subjects, teachers] = await Promise.all([api.getClasses(), api.getSubjects(), api.getTeachers()])
    return { classes: [...classes].sort(byClass), subjects, teachers }
  })
  const now = useNow()
  const today = weekdayOf(now)

  // 'all', 'mine', a class id or a teacher id
  const [filter, setFilter] = useState(user?.role === 'teacher' ? 'mine' : 'all')
  const [day, setDay] = useState(today > DAYS.length ? 1 : today)
  const [form, setForm] = useState<Partial<ScheduleSlot> | null>(null)
  const [bellsOpen, setBellsOpen] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [over, setOver] = useState<Cell | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  // The class whose lessons are lit while the pointer is on its tile
  const [litId, setLitId] = useState<string | null>(null)
  const target = useRef<Cell | null>(null)

  const shown = useMemo(() => {
    if (!schedule) return []
    if (filter === 'all') return schedule.slots
    if (filter === 'mine') return slotsOf(schedule.slots, user)
    return schedule.slots.filter((s) => s.classId === filter || s.teacherId === filter)
  }, [schedule, filter, user])

  if (scheduleError || people.error)
    return (
      <PageState>
        <ErrorState
          message={scheduleError ?? people.error!}
          onRetry={() => {
            loadSchedule()
            people.reload()
          }}
        />
      </PageState>
    )
  if (!schedule || !people.data)
    return (
      <PageState>
        <Spinner />
      </PageState>
    )

  const { classes, subjects, teachers } = people.data
  const { bells, slots } = schedule
  const klassOf = (id: string) => classes.find((c) => c.id === id)
  const subjectOf = (id: string | null) => subjects.find((s) => s.id === id)
  const teacherOf = (id: string | null) => teachers.find((t) => t.id === id)
  const myClasses = classes.filter((c) => teachesClass(user, c))
  const mayEdit = (s: ScheduleSlot) => isAdmin || (canTeach && s.teacherId === user?.id)
  const hour = hourNow(bells, now)
  const lessonNow = hour?.lesson
  const minute = now.getHours() * 60 + now.getMinutes()
  const hours = bells.map((bell, i) => {
    const from = i ? toMinutes(bells[i - 1].end) : 0
    const length = i ? toMinutes(bell.start) - from : 0
    return {
      bell,
      lesson: i + 1,
      pause: length >= LONG_BREAK ? { text: `Katta tanaffus, ${inWords(length)}`, now: today <= DAYS.length && minute >= from && minute < from + length } : null,
    }
  })
  const severalTeachers = new Set(shown.map((s) => s.teacherId)).size > 1
  const at = (weekday: number, lesson: number) =>
    shown.filter((s) => s.weekday === weekday && s.lesson === lesson && klassOf(s.classId)).sort((a, b) => byClass(klassOf(a.classId)!, klassOf(b.classId)!))

  /** The class's own teacher and subject, so that a lesson is usually right as soon as it is dropped. */
  const defaultsFor = (klass: ClassGroup | undefined): Partial<ScheduleSlot> => {
    const earlier = slots.find((s) => s.classId === klass?.id && (isAdmin || s.teacherId === user?.id))
    const teacherId = isAdmin ? (teacherOf(filter)?.id ?? earlier?.teacherId ?? klass?.teacherId ?? null) : user!.id
    const taught = isAdmin ? teacherOf(teacherId)?.subjectId : user!.subjectId
    return { classId: klass?.id, teacherId, subjectId: earlier?.subjectId ?? taught ?? null, room: earlier?.room ?? '' }
  }

  const openNew = (cell: Cell) => setForm({ ...cell, ...defaultsFor(klassOf(filter) ?? (myClasses.length === 1 ? myClasses[0] : undefined)) })

  const change = async (preview: ScheduleSlot[], save: () => Promise<unknown>) => {
    setFailed(null)
    updateSchedule((s) => ({ ...s, slots: preview }))
    try {
      await save()
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'Jadval saqlanmadi')
      updateSchedule((s) => ({ ...s, slots }))
    }
  }

  const moveSlot = (slot: ScheduleSlot, cell: Cell) => {
    if (slot.weekday === cell.weekday && slot.lesson === cell.lesson) return
    // The same class cannot have two lessons at once, so they change places.
    const other = slots.find((s) => s.classId === slot.classId && s.weekday === cell.weekday && s.lesson === cell.lesson)
    const place = { weekday: slot.weekday, lesson: slot.lesson }
    change(
      slots.map((s) => (s.id === slot.id ? { ...s, ...cell } : s.id === other?.id ? { ...s, ...place } : s)),
      () => (other ? api.swapSlots(slot.id, other.id) : api.saveSlot({ id: slot.id, ...cell })),
    )
  }

  const addSlot = async (slot: Partial<ScheduleSlot>) => {
    const saved = await api.saveSlot(slot)
    updateSchedule((s) => ({ ...s, slots: [...s.slots.filter((x) => x.id !== saved.id), saved] }))
  }

  const drag = (e: ReactPointerEvent<HTMLElement>, id: string, onDrop: (cell: Cell) => void) => {
    const finish = () => {
      setOver(null)
      setDraggedId(null)
      target.current = null
    }
    startDrag(e.nativeEvent, e.currentTarget, {
      onStart: () => setDraggedId(id),
      onFrame: (x, y) => {
        const cell = cellUnder(x, y)
        if (cell?.weekday === target.current?.weekday && cell?.lesson === target.current?.lesson) return
        target.current = cell
        setOver(cell)
      },
      onDrop: () => {
        const cell = target.current
        finish()
        if (cell) onDrop(cell)
      },
      onCancel: finish,
    })
  }

  const dropClass = (klass: ClassGroup, cell: Cell) => {
    setFailed(null)
    addSlot({ ...defaultsFor(klass), ...cell }).catch((err: unknown) => setFailed(err instanceof Error ? err.message : 'Dars qo‘shilmadi'))
  }

  const tile = (s: ScheduleSlot, movable: boolean) => {
    const editable = mayEdit(s)
    return (
      <LessonTile
        key={s.id}
        slot={s}
        klass={klassOf(s.classId)!}
        subject={subjectOf(s.subjectId)}
        teacher={severalTeachers ? teacherOf(s.teacherId) : undefined}
        bySubject={filter === s.classId}
        live={hour && s.weekday === today && s.lesson === hour.lesson ? hour : null}
        dim={!!litId && litId !== s.classId}
        dragged={draggedId === s.id}
        onPointerDown={movable && editable ? (e) => drag(e, s.id, (cell) => moveSlot(s, cell)) : undefined}
        onClick={editable ? () => setForm(s) : undefined}
      />
    )
  }

  /** The hours of a day as a row of dashes in the colours of their classes */
  const outline = (weekday: number) => (
    <span aria-hidden className="flex gap-1">
      {hours.map(({ lesson }) => {
        const first = at(weekday, lesson)[0]
        return <span key={lesson} className={cn('h-1.5 flex-1 rounded-full', first ? `tone-bar tone-${classTone(klassOf(first.classId)!)}` : 'bg-current opacity-15')} />
      })}
    </span>
  )

  return (
    <div className="lg:-mb-8 lg:flex lg:min-h-[calc(100dvh-1.75rem)] lg:flex-col">
      <PageHeader
        compact
        title="Jadval"
        actions={
          <>
            {isAdmin && (
              <Button variant="glass" onClick={() => setBellsOpen(true)}>
                <Bell size={18} aria-hidden /> Qo‘ng‘iroqlar
              </Button>
            )}
            {canTeach && myClasses.length > 0 && (
              <Button variant="gold" onClick={() => openNew({ weekday: day, lesson: 1 })}>
                <CalendarPlus size={18} aria-hidden /> Dars qo‘shish
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-3 text-gray-900 lg:flex-row lg:items-center xl:pl-6">
          <Select aria-label="Kimning jadvali" value={filter} onChange={(e) => setFilter(e.target.value)} className="lg:w-64!">
            {user?.role === 'teacher' ? <option value="mine">Mening darslarim</option> : <option value="all">Butun maktab</option>}
            <optgroup label="Sinflar">
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {classLabel(c)}
                </option>
              ))}
            </optgroup>
            {isAdmin && teachers.length > 0 && (
              <optgroup label="O‘qituvchilar">
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
          <div role="group" aria-label="Kun" className="grid grid-cols-5 gap-1.5 lg:hidden">
            {DAYS.map(({ value, label, short }) => {
              const chosen = value === day
              return (
                <button
                  key={value}
                  type="button"
                  aria-label={label}
                  aria-pressed={chosen}
                  onClick={() => setDay(value)}
                  className={cn(
                    'flex cursor-pointer flex-col gap-1.5 rounded-xl px-2 pt-2 pb-2.5 text-center leading-none transition-colors',
                    chosen ? 'bg-white text-gray-900 shadow-lift' : 'bg-night/60 text-white',
                  )}
                >
                  <span className={cn('text-[13px] font-semibold', value === today && !chosen && 'text-gold')}>{value === today ? 'Bugun' : short}</span>
                  <span className="font-display text-xl font-extrabold">{dateIn(now, value).number}</span>
                  {outline(value)}
                </button>
              )
            })}
          </div>
          <p className="flex items-center gap-2.5 self-start rounded-full bg-night/60 whitespace-nowrap lg:self-center py-2 pr-4 pl-3 text-sm font-semibold text-white">
            <span aria-hidden className="relative h-2.5 w-2.5 shrink-0">
              {hour && <span className="live-dot absolute -inset-1 rounded-full bg-gold" />}
              <span className={cn('absolute inset-0 rounded-full', hour ? 'bg-gold' : 'bg-white/60')} />
            </span>
            {schoolNow(bells, now)}
          </p>
        </div>
      </PageHeader>

      {failed && (
        <div role="alert" className="relative mb-3 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-[#3a1420] dark:text-red-200">
          <span className="flex-1">{failed}</span>
          <button type="button" onClick={() => setFailed(null)} aria-label="Yopish" className="shrink-0 cursor-pointer">
            <X size={17} />
          </button>
        </div>
      )}

      {!classes.length ? (
        <Card>
          <EmptyState title="Hali sinf ochilmagan" hint="Avval «Sinflar» bo‘limida sinf qo‘shing, keyin jadval tuzasiz." />
        </Card>
      ) : (
        <>
          {/* Phones and tablets: one day */}
          <Card className="overflow-hidden lg:hidden">
            <ol className="divide-y divide-gray-200 dark:divide-edge">
              {hours.map(({ bell, lesson, pause }) => {
                const lessons = at(day, lesson)
                const isNow = day === today && lesson === lessonNow
                return (
                  <Fragment key={lesson}>
                    {pause && (
                      <li className={cn('flex items-center justify-center gap-2 py-2 text-[13px] font-semibold', pause.now && day === today ? NOW : 'bg-gray-50 text-gray-600 dark:bg-white/3 dark:text-gray-300')}>
                        <Soup size={16} aria-hidden /> {pause.text}
                      </li>
                    )}
                    <li className={cn('flex min-h-22 items-stretch gap-3 p-3', isNow && 'bg-gold/14')}>
                      <div className="flex w-12 shrink-0 flex-col items-center justify-center gap-1 leading-none">
                        <HourStar lesson={lesson} now={isNow} />
                        <span className="text-[13px] font-semibold text-gray-700 dark:text-gray-200">{bell.start}</span>
                      </div>
                      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                        {lessons.map((s) => tile(s, false))}
                        {canTeach && (!lessons.length || filter === 'all') && (
                          <button
                            type="button"
                            onClick={() => openNew({ weekday: day, lesson })}
                            aria-label={`${SCHOOL_DAYS[day - 1]}, ${lesson}-darsga qo‘shish`}
                            className={cn(
                              'flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-gray-300 text-gray-400 dark:border-edge',
                              lessons.length ? 'h-9 w-full' : 'flex-1',
                            )}
                          >
                            <Plus size={19} aria-hidden />
                          </button>
                        )}
                      </div>
                    </li>
                  </Fragment>
                )
              })}
            </ol>
          </Card>

          {/* The week, a board to arrange */}
          <Card className="-mx-6 flex flex-1 flex-col overflow-hidden rounded-none! rounded-t-2xl! max-lg:hidden">
            {canTeach && myClasses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 px-4 py-3 dark:border-edge">
                <span className="mr-2 max-w-36 text-sm leading-snug text-gray-600 dark:text-gray-300">Sinfni ushlab, katakka tashlang</span>
                {myClasses.map((c) => (
                  <span
                    key={c.id}
                    data-class-tile
                    data-dragged={draggedId === c.id || undefined}
                    onPointerEnter={() => setLitId(c.id)}
                    onPointerLeave={() => setLitId(null)}
                    onPointerDown={(e) => {
                      setLitId(null)
                      drag(e, c.id, (cell) => dropClass(c, cell))
                    }}
                    className={`tile lesson-tile tone-${classTone(c)} relative isolate flex h-12 cursor-grab touch-none items-center gap-1.5 overflow-hidden rounded-xl pr-3.5 pl-1.5 leading-tight select-none`}
                  >
                    <span aria-hidden className={`koshin koshin-${classPattern(c)} absolute inset-0 -z-10`} />
                    <GripVertical size={16} aria-hidden className="opacity-75" />
                    <span>
                      <span className="block font-display font-extrabold">{classLabel(c)}</span>
                      <span className="block text-xs font-medium text-white/95">{slots.filter((s) => s.classId === c.id).length} soat</span>
                    </span>
                  </span>
                ))}
              </div>
            )}
            <table className="h-full w-full flex-1 table-fixed border-separate border-spacing-2 p-1">
              <thead>
                <tr>
                  <th className="w-32 max-xl:w-26">
                    <span className="block font-display text-[32px] leading-none font-extrabold text-gray-900 dark:text-white">{shown.length}</span>
                    <span className="mt-1 block text-[13px] leading-tight font-medium text-gray-600 dark:text-gray-300">haftalik dars</span>
                  </th>
                  {DAYS.map(({ value: weekday, label }) => {
                    const count = shown.filter((s) => s.weekday === weekday).length
                    const isToday = weekday === today
                    const { number, month } = dateIn(now, weekday)
                    return (
                      <th
                        key={weekday}
                        scope="col"
                        aria-current={isToday ? 'date' : undefined}
                        className={cn(
                          'rounded-xl px-3.5 pt-2 pb-2.5 text-left leading-tight',
                          isToday ? `${NOW} shadow-[0_6px_20px_rgb(248_192_74/0.4)]` : 'bg-gray-100 text-gray-900 dark:bg-surface-2 dark:text-white',
                        )}
                      >
                        <span className="mb-2 flex items-center gap-3">
                          <span className="font-display text-[32px] leading-none font-extrabold max-xl:hidden">{number}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-base font-bold">{label}</span>
                            <span className={cn('block truncate text-[13px] font-medium', isToday ? 'text-gold-ink/85' : 'text-gray-600 dark:text-gray-300')}>
                              <span className="xl:hidden">
                                {number}-{month}
                              </span>
                              <span className="max-xl:hidden">
                                {isToday ? 'bugun' : month}
                                {count > 0 && `, ${count} ta dars`}
                              </span>
                            </span>
                          </span>
                        </span>
                        {outline(weekday)}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {hours.map(({ bell, lesson, pause }) => (
                  <Fragment key={lesson}>
                    {pause && (
                      <tr>
                        <td colSpan={DAYS.length + 1} className={cn('h-8 rounded-lg text-center text-[13px] font-semibold', pause.now ? NOW : 'bg-gray-50 text-gray-600 dark:bg-white/3 dark:text-gray-300')}>
                          <Soup size={16} aria-hidden className="mr-2 inline-block align-[-3px]" />
                          {pause.text}
                        </td>
                      </tr>
                    )}
                    <tr className="h-20">
                      <th
                        scope="row"
                        className={cn('rounded-xl px-2 text-left font-normal', lesson === lessonNow ? 'bg-gold/25 dark:bg-gold/15' : 'bg-gray-100 dark:bg-surface-2')}
                      >
                        <span className="flex items-center justify-center gap-2.5">
                          <HourStar lesson={lesson} now={lesson === lessonNow} />
                          <span className="text-sm leading-snug text-gray-600 dark:text-gray-300">
                            <span className="block font-display text-base font-extrabold text-gray-900 dark:text-white">{bell.start}</span>
                            {bell.end}
                          </span>
                        </span>
                      </th>
                      {DAYS.map(({ value: weekday, label }) => {
                        const lessons = at(weekday, lesson)
                        const isOver = over?.weekday === weekday && over.lesson === lesson
                        return (
                          <td
                            key={weekday}
                            data-cell-day={weekday}
                            data-cell-lesson={lesson}
                            className={cn(
                              'group/cell relative h-px rounded-xl transition-colors',
                              !lessons.length && 'hour-empty',
                              !lessons.length &&
                                (weekday === today ? 'bg-gold/14 dark:bg-gold/8' : 'bg-gray-50 dark:bg-white/3'),
                              draggedId && !lessons.length && 'shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--tone)_35%,transparent)]',
                              isOver && 'bg-primary-100! shadow-[inset_0_0_0_2.5px_var(--color-primary-500)]! dark:bg-primary-400/25!',
                            )}
                          >
                            <div className={cn('flex h-full min-h-17 flex-wrap items-stretch gap-1.5', isOver && lessons.length > 0 && 'p-1.5')}>
                              {lessons.map((s) => tile(s, true))}
                              {canTeach && !draggedId && (!lessons.length || filter === 'all') && (
                                <button
                                  type="button"
                                  onClick={() => openNew({ weekday, lesson })}
                                  aria-label={`${label}, ${lesson}-darsga qo‘shish`}
                                  className={cn(
                                    'flex cursor-pointer items-center justify-center opacity-0 transition-opacity group-hover/cell:opacity-100 focus-visible:opacity-100',
                                    lessons.length
                                      ? 'absolute -top-1.5 -right-1.5 z-10 h-7 w-7 rounded-full bg-white text-gray-800 shadow-lift'
                                      : 'tone-text flex-1 rounded-xl hover:bg-[color-mix(in_srgb,var(--tone)_16%,transparent)]',
                                  )}
                                >
                                  <Plus size={lessons.length ? 17 : 22} aria-hidden />
                                </button>
                              )}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {form && (
        <SlotModal
          slot={form}
          bells={bells}
          classes={isAdmin ? classes : myClasses}
          subjects={isAdmin ? subjects : subjects.filter((s) => (user?.subjectIds ?? []).includes(s.id))}
          teachers={isAdmin ? teachers : null}
          onClose={() => setForm(null)}
          onSave={async (slot) => {
            await addSlot(slot)
            setForm(null)
          }}
          onDelete={async (id) => {
            await api.deleteSlot(id)
            updateSchedule((s) => ({ ...s, slots: s.slots.filter((x) => x.id !== id) }))
            setForm(null)
          }}
        />
      )}
      {bellsOpen && (
        <BellsModal
          bells={bells}
          used={Math.max(0, ...slots.map((s) => s.lesson))}
          onClose={() => setBellsOpen(false)}
          onSave={async (times) => {
            const saved = await api.saveBells(times)
            updateSchedule((s) => ({ ...s, bells: saved }))
            setBellsOpen(false)
          }}
        />
      )}
    </div>
  )
}
