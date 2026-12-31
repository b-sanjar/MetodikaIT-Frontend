import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Bell, CalendarPlus, DoorOpen, GripVertical, Plus, X } from 'lucide-react'
import * as api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { useNow } from '../hooks/useNow'
import { loadSchedule, updateSchedule, useSchedule } from '../hooks/useSchedule'
import Button from '../components/Button'
import Card from '../components/Card'
import { Select } from '../components/Field'
import PageHeader from '../components/PageHeader'
import Segmented from '../components/Segmented'
import BellsModal from '../components/schedule/BellsModal'
import SlotModal from '../components/schedule/SlotModal'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import type { ClassGroup, ScheduleSlot } from '../types'
import { teachesClass } from '../utils/access'
import { byClass, classLabel, classTone } from '../utils/classes'
import { cn } from '../utils/cn'
import { startDrag } from '../utils/drag'
import { formatDateShort } from '../utils/format'
import { SCHOOL_DAYS, slotsOf, toMinutes, weekdayOf } from '../utils/timetable'

const DAYS = SCHOOL_DAYS.map((name, i) => ({ value: i + 1, label: name, short: name.slice(0, 2) }))

/** The date of a weekday in the week of `now` */
function dateIn(now: Date, weekday: number): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + weekday - weekdayOf(now))
  return formatDateShort(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`)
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
  const [day, setDay] = useState(today > 6 ? 1 : today)
  const [form, setForm] = useState<Partial<ScheduleSlot> | null>(null)
  const [bellsOpen, setBellsOpen] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [over, setOver] = useState<Cell | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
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
  const severalSubjects = new Set(slots.map((s) => s.subjectId)).size > 1
  const hours = bells.map((bell, i) => ({ bell, lesson: i + 1 }))
  const minute = now.getHours() * 60 + now.getMinutes()
  const lessonNow = hours.find(({ bell }) => toMinutes(bell.start) <= minute && minute < toMinutes(bell.end))?.lesson
  const bellNow = lessonNow === undefined ? null : bells[lessonNow - 1]
  const progress = bellNow ? (minute - toMinutes(bellNow.start)) / (toMinutes(bellNow.end) - toMinutes(bellNow.start)) : 0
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

  const chip = (s: ScheduleSlot, wide = false) => {
    const klass = klassOf(s.classId)!
    const subject = subjectOf(s.subjectId)
    const about = [
      severalSubjects && subject ? subject.name : '',
      filter !== 'mine' && s.teacherId !== filter && teachers.length > 1 ? (teacherOf(s.teacherId)?.name ?? '') : '',
    ].filter(Boolean)
    const isNow = s.weekday === today && s.lesson === lessonNow
    const editable = mayEdit(s)
    return (
      <button
        key={s.id}
        type="button"
        disabled={!editable}
        data-dragged={draggedId === s.id || undefined}
        onPointerDown={wide || !editable ? undefined : (e) => drag(e, s.id, (cell) => moveSlot(s, cell))}
        onClick={() => setForm(s)}
        title={[`${classLabel(klass)} sinf`, subject?.name, teacherOf(s.teacherId)?.name, s.room && `${s.room}-xona`].filter(Boolean).join(', ')}
        className={cn(
          `tile tone-${classTone(klass)} group/chip relative isolate flex min-w-0 flex-1 basis-20 flex-col justify-center overflow-hidden rounded-xl px-3.5 py-2 text-left leading-tight shadow-none! transition-[filter,box-shadow] enabled:cursor-grab enabled:hover:brightness-110`,
          isNow && 'ring-3 ring-gold',
          !wide && 'touch-none select-none',
          wide && 'enabled:cursor-pointer',
        )}
      >
        <span className="flex w-full items-center justify-between gap-2">
          <span className="font-display text-[19px] font-extrabold">{classLabel(klass)}</span>
          {s.room && (
            <span className="flex min-w-0 items-center gap-1 text-[13px] font-semibold text-white/95">
              <DoorOpen size={14} aria-hidden className="shrink-0 lg:max-xl:hidden" /> <span className="truncate">{s.room}</span>
            </span>
          )}
        </span>
        {about.length > 0 && <span className="mt-0.5 max-w-full truncate text-[13px] text-white/90">{about.join(', ')}</span>}
        {isNow && (
          <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-black/25" title="Dars ketmoqda">
            <span className="block h-full rounded-full bg-gold" style={{ width: `${progress * 100}%` }} />
          </span>
        )}
      </button>
    )
  }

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
          <Segmented className="lg:hidden" label="Kun" value={day} onChange={setDay} options={DAYS} />
          <p className="text-sm text-white/90 max-lg:hidden">Haftasiga {shown.length} ta dars</p>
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
              {hours.map(({ bell, lesson }) => {
                const lessons = at(day, lesson)
                const isNow = day === today && lesson === lessonNow
                return (
                  <li key={lesson} className={cn('flex min-h-18 items-stretch gap-3 p-3', isNow && 'bg-gold/12')}>
                    <div className={cn('flex w-14 shrink-0 flex-col items-center justify-center rounded-xl leading-tight', isNow ? NOW : 'bg-gray-100 text-gray-900 dark:bg-surface-2 dark:text-white')}>
                      <span className="font-display text-xl font-extrabold">{lesson}</span>
                      <span className={cn('text-[13px]', !isNow && 'text-gray-600 dark:text-gray-300')}>{isNow ? 'hozir' : bell.start}</span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                      {lessons.map((s) => chip(s, true))}
                      {canTeach && (!lessons.length || filter === 'all') && (
                        <button
                          type="button"
                          onClick={() => openNew({ weekday: day, lesson })}
                          aria-label={`${SCHOOL_DAYS[day - 1]}, ${lesson}-darsga qo‘shish`}
                          className={cn(
                            'flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-gray-300 text-gray-400 dark:border-edge',
                            lessons.length ? 'w-12' : 'flex-1',
                          )}
                        >
                          <Plus size={19} aria-hidden />
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          </Card>

          {/* The week, a board to arrange */}
          <Card className="-mx-6 flex flex-1 flex-col overflow-hidden rounded-none! rounded-t-2xl! max-lg:hidden">
            {canTeach && myClasses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 px-4 py-2.5 dark:border-edge">
                <span className="mr-1 text-sm text-gray-600 dark:text-gray-300">Sinfni ushlab, katakka tashlang</span>
                {myClasses.map((c) => (
                  <span
                    key={c.id}
                    data-dragged={draggedId === c.id || undefined}
                    onPointerDown={(e) => drag(e, c.id, (cell) => dropClass(c, cell))}
                    className={`tone-fill tone-${classTone(c)} flex h-9 cursor-grab touch-none items-center gap-1 rounded-lg pr-3 pl-1.5 font-bold text-white select-none hover:brightness-110`}
                  >
                    <GripVertical size={15} aria-hidden className="opacity-75" /> {classLabel(c)}
                  </span>
                ))}
              </div>
            )}
            <table className="h-full w-full flex-1 table-fixed border-separate border-spacing-1.5 p-1.5">
              <thead>
                <tr>
                  <th className="w-20">
                    <span className="sr-only">Dars soati</span>
                  </th>
                  {DAYS.map(({ value: weekday, label }) => {
                    const count = shown.filter((s) => s.weekday === weekday).length
                    const isToday = weekday === today
                    return (
                      <th
                        key={weekday}
                        scope="col"
                        aria-current={isToday ? 'date' : undefined}
                        className={cn(
                          'h-14 rounded-xl px-3.5 text-left leading-tight',
                          isToday ? NOW : 'bg-gray-100 text-gray-900 dark:bg-surface-2 dark:text-white',
                        )}
                      >
                        <span className="block font-display text-base font-bold">{label}</span>
                        <span className={cn('block truncate text-[13px] font-medium', isToday ? 'text-gold-ink/85' : 'text-gray-600 dark:text-gray-300')}>
                          {dateIn(now, weekday)}
                          {count > 0 && <span className="max-xl:hidden">, {count} ta dars</span>}
                        </span>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {hours.map(({ bell, lesson }) => (
                  <tr key={lesson} className="h-20">
                    <th
                      scope="row"
                      className={cn(
                        'rounded-xl text-center leading-tight',
                        lesson === lessonNow ? NOW : 'bg-gray-100 text-gray-900 dark:bg-surface-2 dark:text-white',
                      )}
                    >
                      <span className="block font-display text-2xl font-extrabold">{lesson}</span>
                      <span className={cn('block text-xs font-medium', lesson !== lessonNow && 'text-gray-600 dark:text-gray-300')}>
                        {bell.start}
                        <br />
                        {bell.end}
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
                            !lessons.length &&
                              (weekday === today ? 'bg-gold/14 dark:bg-gold/8' : 'bg-gray-50 dark:bg-white/3'),
                            draggedId && !lessons.length && 'shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--tone)_35%,transparent)]',
                            isOver && 'bg-primary-100! shadow-[inset_0_0_0_2.5px_var(--color-primary-500)]! dark:bg-primary-400/25!',
                          )}
                        >
                          <div className={cn('flex h-full min-h-17 flex-wrap items-stretch gap-1.5', isOver && lessons.length > 0 && 'p-1.5')}>
                            {lessons.map((s) => chip(s))}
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
