import type { CSSProperties } from 'react'
import { CalendarX, ClipboardList, Star } from 'lucide-react'
import type { ClassGroup, JournalOverview, Student } from '../types'
import { cn } from '../utils/cn'
import Card from './Card'
import ClassOverviewCard from './ClassOverviewCard'
import Num from './Num'

/** How many equal columns n tiles take, so that the last row lacks as few as possible */
function columns(n: number, least: number, most: number): number {
  return Math.max(least, Math.ceil(n / Math.ceil(n / most)))
}

interface Props {
  classes: ClassGroup[]
  students: Student[]
  overview: JournalOverview
  quarterName: string
}

/** The classes in tiles of one size; what is left of the last row holds the quarter's totals. */
export default function ClassTiles({ classes, students, overview, quarterName }: Props) {
  const n = classes.length
  const cols = { phone: 2, tablet: columns(n, 3, 3), wide: columns(n, 4, 5) }
  const left = (c: number) => (c - (n % c)) % c
  const totals = [
    { icon: ClipboardList, label: 'dars o‘tilgan', key: 'lessons' },
    { icon: Star, label: 'baho qo‘yilgan', key: 'grades' },
    { icon: CalendarX, label: 'marta kelinmagan', key: 'absences' },
  ] as const

  return (
    <ul
      className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(var(--tablet),minmax(0,1fr))] sm:gap-4 xl:grid-cols-[repeat(var(--wide),minmax(0,1fr))]"
      style={{ '--tablet': cols.tablet, '--wide': cols.wide, '--tablet-left': left(cols.tablet), '--wide-left': left(cols.wide) } as CSSProperties}
    >
      {classes.map((c, i) => (
        <li key={c.id} className="tile-in min-w-0" style={{ '--i': i } as CSSProperties}>
          <ClassOverviewCard
            klass={c}
            studentCount={students.filter((s) => s.classId === c.id).length}
            overview={overview.classes.find((o) => o.classId === c.id)}
          />
        </li>
      ))}
      <li
        className={cn(
          'tile-in min-w-0 sm:[grid-column:span_var(--tablet-left)] xl:[grid-column:span_var(--wide-left)]',
          !left(cols.phone) && 'max-sm:hidden',
          !left(cols.tablet) && 'sm:max-xl:hidden',
          !left(cols.wide) && 'xl:hidden',
        )}
        style={{ '--i': n } as CSSProperties}
      >
        <Card className="tone-gold @container flex h-full flex-col rounded-2xl! p-4 sm:p-5">
          <h2 className="star-title font-display text-lg leading-tight font-bold text-gray-900 dark:text-white">{quarterName} natijasi</h2>
          <dl className="flex flex-1 flex-col justify-evenly gap-1.5 pt-3 @md:flex-row @md:items-center @md:gap-4">
            {totals.map(({ icon: Icon, label, key }) => (
              <div key={key} className="flex items-center gap-2.5 @md:flex-1 @md:gap-4">
                <span className="tone-fill flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white @max-[11rem]:hidden @md:h-12 @md:w-12 @md:rounded-xl">
                  <Icon size={18} aria-hidden />
                </span>
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 leading-tight @md:block">
                  <dd>
                    <Num value={overview.activity.reduce((sum, d) => sum + d[key], 0)} className="text-2xl leading-none @md:text-4xl" />
                  </dd>
                  <dt className="text-[13px] text-gray-600 dark:text-gray-300">{label}</dt>
                </div>
              </div>
            ))}
          </dl>
        </Card>
      </li>
    </ul>
  )
}
