import type { CSSProperties, PointerEvent } from 'react'
import { BookOpen, DoorOpen } from 'lucide-react'
import type { ClassGroup, ScheduleSlot, Subject, Teacher } from '../../types'
import { classLabel, classPattern, classTone } from '../../utils/classes'
import { cn } from '../../utils/cn'
import { SUBJECT_ICONS, subjectTone } from '../../utils/subjects'
import { inWords } from '../../utils/timetable'

interface Props {
  slot: ScheduleSlot
  klass: ClassGroup
  subject: Subject | undefined
  /** Named only where lessons of several teachers are shown */
  teacher: Teacher | undefined
  /** One class is shown, so the subject is what tells its lessons apart */
  bySubject: boolean
  /** The lesson going on: how much of it has passed and the minutes left */
  live: { passed: number; left: number } | null
  /** Another class is being looked at */
  dim?: boolean
  dragged?: boolean
  onPointerDown?: (e: PointerEvent<HTMLButtonElement>) => void
  /** Missing when the lesson is someone else's */
  onClick?: () => void
}

/** A lesson on the timetable: a glazed tile in the colour and pattern of its class. */
export default function LessonTile({ slot, klass, subject, teacher, bySubject, live, dim, dragged, onPointerDown, onClick }: Props) {
  const Icon = SUBJECT_ICONS[subject?.icon ?? ''] ?? BookOpen
  const subjectFirst = bySubject && !!subject
  const label = classLabel(klass)
  const about = [live ? `${inWords(live.left)} qoldi` : subjectFirst ? '' : subject?.name, teacher?.name].filter(Boolean)
  return (
    <button
      type="button"
      disabled={!onClick}
      data-dragged={dragged || undefined}
      data-now={live ? '' : undefined}
      onPointerDown={onPointerDown}
      onClick={onClick}
      title={[`${label} sinf`, subject?.name, teacher?.name, slot.room && `${slot.room}-xona`].filter(Boolean).join(', ')}
      style={{ '--i': slot.weekday + slot.lesson } as CSSProperties}
      className={cn(
        `tile lesson-tile tile-in tone-${subjectFirst ? subjectTone(subject) : classTone(klass)} group/tile relative isolate flex min-w-0 flex-1 basis-full items-center lg:basis-28 gap-3 overflow-hidden rounded-xl px-3 py-2 text-left leading-tight`,
        onPointerDown ? 'touch-none select-none enabled:cursor-grab' : 'enabled:cursor-pointer',
        dim && 'opacity-25!',
      )}
    >
      <span aria-hidden className={`koshin koshin-${classPattern(klass)} absolute inset-0 -z-10`} />
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/20 transition-transform duration-300 group-enabled/tile:group-hover/tile:-rotate-8 group-enabled/tile:group-hover/tile:scale-110 lg:max-xl:hidden">
        <Icon size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn('min-w-0 flex-1 font-display font-extrabold', subjectFirst ? 'line-clamp-2 text-base leading-tight' : 'truncate text-xl')}>{subjectFirst ? subject.name : label}</span>
          {slot.room && (
            <span className="flex max-w-16 items-center gap-1 rounded-md bg-black/25 px-1.5 py-0.5 text-[13px] font-bold lg:max-xl:hidden">
              <DoorOpen size={14} aria-hidden className="shrink-0" /> <span className="truncate">{slot.room}</span>
            </span>
          )}
        </span>
        {about.map((line) => (
          <span key={line} className="mt-0.5 block truncate text-[13px] font-medium text-white/95">
            {line}
          </span>
        ))}
      </span>
      {live && (
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-black/30">
          <span className="block h-full origin-left bg-gold transition-transform duration-1000" style={{ transform: `scaleX(${live.passed})` }} />
        </span>
      )}
    </button>
  )
}
