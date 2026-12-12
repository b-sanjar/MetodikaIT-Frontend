import { useCallback, useMemo, useState } from 'react'
import Card, { type Tone } from './Card'
import { Select } from './Field'
import { GRADE_BAR, GRADE_TONES } from './journal/grades'
import Num from './Num'
import Segmented from './Segmented'
import { ErrorState, Spinner } from './States'
import type { StudentYearReport, YearEntry } from '../types'
import { cn } from '../utils/cn'
import { formatDateShort } from '../utils/format'
import { computeQuarterGrade } from '../utils/quarterGrade'
import { schoolYearLabel } from '../utils/schoolYear'

type Scope = number | 'year'

interface Props {
  report: StudentYearReport | null
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  schoolYear: number
  onYearChange: (year: number) => void
  /** The quarter shown first (the one selected elsewhere in the app). */
  defaultQuarter: number
  className?: string
}

const QUARTERS = [1, 2, 3, 4]
const ROMAN = ['I', 'II', 'III', 'IV']

const GRADE_FILL: Record<number, string> = {
  5: 'fill-emerald-600 dark:fill-emerald-400',
  4: 'fill-primary-500 dark:fill-primary-400',
  3: 'fill-amber-400 dark:fill-amber-300',
  2: 'fill-red-500 dark:fill-red-400',
}

const ABSENT = new Set(['kelmadi', 'sababli', 'sababsiz'])

function summarize(entries: YearEntry[]) {
  const graded = entries.filter((e) => e.grade != null)
  const count = (g: number) => graded.filter((e) => e.grade === g).length
  const present = entries.filter((e) => !ABSENT.has(e.attendance)).length
  return {
    lessons: entries.length,
    graded: graded.length,
    // Weighted like the quarter grade, so the two never disagree.
    average: computeQuarterGrade(graded)?.average ?? null,
    counts: { 5: count(5), 4: count(4), 3: count(3), 2: count(2) } as Record<number, number>,
    present,
    late: entries.filter((e) => e.attendance === 'kechikdi').length,
    missed: entries.length - present,
    attendancePct: entries.length ? Math.round((present / entries.length) * 100) : null,
    issues: entries.filter((e) => e.needsWork).length,
  }
}

function Grade({ grade, title, strong }: { grade: number | null; title?: string; strong?: boolean }) {
  if (grade == null) return <span className="text-gray-500">–</span>
  return (
    <span
      title={title}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-md text-base font-bold tabular-nums',
        GRADE_TONES[grade],
        strong && 'font-extrabold ring-[1.5px] ring-current ring-inset',
      )}
    >
      {grade}
    </span>
  )
}

/** A student's school year: quarter and annual grades per subject, then the selected period's statistics. */
export default function StudentQuarterChart({
  report,
  loading,
  error,
  onRetry,
  schoolYear,
  onYearChange,
  defaultQuarter,
  className,
}: Props) {
  const [scope, setScope] = useState<Scope>(defaultQuarter)
  const [active, setActive] = useState<number | null>(null)

  // The drawing is as wide as its box, so labels keep their size on a phone.
  const [W, setW] = useState(640)
  const measure = useCallback((box: HTMLDivElement | null) => {
    if (!box) return
    const observer = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  const entries = useMemo(
    () => (report?.entries ?? []).filter((e) => scope === 'year' || e.quarter === scope),
    [report, scope],
  )
  const stats = useMemo(() => summarize(entries), [entries])
  const points = useMemo(() => entries.filter((e) => e.grade != null), [entries])
  const scopeLabel = scope === 'year' ? 'O‘quv yili davomida' : `${scope}-chorakda`

  // How this quarter's average compares with the one before it.
  const trend = useMemo(() => {
    if (scope === 'year' || scope === 1 || stats.average == null) return null
    const before = summarize((report?.entries ?? []).filter((en) => en.quarter === scope - 1)).average
    return before == null ? null : stats.average - before
  }, [report, scope, stats.average])

  const H = 220
  const PX = 40
  const PY = 30
  const x = (i: number) => (points.length <= 1 ? W / 2 : PX + (i / (points.length - 1)) * (W - PX * 2))
  const y = (grade: number) => H - PY - ((grade - 2) / 3) * (H - PY * 2)
  const line = points.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.grade!)}`).join(' ')
  const labelEvery = Math.max(1, Math.ceil(((points.length - 1) * 72) / (W - PX * 2)))
  // Grades are written inside their marks while there is room for them.
  const roomy = points.length * 30 <= W
  const shown = points[active ?? points.length - 1]

  const metrics: { label: string; card: Tone; value: number | null; decimals?: number; suffix?: string; hint: string; tone?: string }[] = [
    {
      label: 'O‘rtacha baho',
      card: 'lapis',
      value: stats.average,
      decimals: 2,
      hint:
        trend != null && Math.abs(trend) >= 0.005
          ? `oldingi chorakdan ${Math.abs(trend).toFixed(2)} ${trend > 0 ? 'yuqori' : 'past'}`
          : `${stats.graded} ta baho`,
      tone: trend == null || Math.abs(trend) < 0.005 ? '' : trend > 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-red-600 dark:text-red-300',
    },
    {
      label: '«4» va «5» baholar',
      card: 'green',
      value: stats.graded ? Math.round(((stats.counts[5] + stats.counts[4]) / stats.graded) * 100) : null,
      suffix: '%',
      hint: `${stats.graded} tadan ${stats.counts[5] + stats.counts[4]} ta`,
    },
    {
      label: 'Davomat',
      card: 'teal',
      value: stats.attendancePct,
      suffix: '%',
      hint: stats.lessons
        ? `${stats.lessons} darsdan ${stats.present} tasida${stats.late ? `, ${stats.late} marta kechikkan` : ''}`
        : 'hali dars yo‘q',
    },
    {
      label: 'Kamchiliklar',
      card: stats.issues ? 'orange' : 'sky',
      value: stats.issues,
      hint: stats.issues ? 'keyingi darsda so‘raladi' : 'qayd etilmagan',
      tone: stats.issues ? 'text-amber-600 dark:text-amber-300' : '',
    },
  ]

  return (
    <section className={className} aria-label="Baholar va statistika">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="star-title font-display text-lg font-bold text-gray-900 dark:text-white">
          {schoolYearLabel(schoolYear)} o‘quv yili
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {report && report.schoolYears.length > 1 && (
            <Select
              aria-label="O‘quv yili"
              value={schoolYear}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="w-auto!"
            >
              {report.schoolYears.map((y) => (
                <option key={y} value={y}>
                  {schoolYearLabel(y)}
                </option>
              ))}
            </Select>
          )}
          <Segmented<Scope>
            label="Davr"
            value={scope}
            onChange={(s) => {
              setScope(s)
              setActive(null)
            }}
            options={[
              ...QUARTERS.map((q) => ({ value: q, label: `${ROMAN[q - 1]} chorak`, short: ROMAN[q - 1] })),
              { value: 'year', label: 'Yillik' },
            ]}
          />
        </div>
      </div>

      {loading && !report ? (
        <Spinner label="Baholar yuklanmoqda…" />
      ) : error && !report ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <div className="mt-4 grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* The report card: quarter and annual grades per subject */}
          <div>
            {!report?.grades.length ? (
              <p className="rounded-lg border border-dashed border-gray-300 px-4 py-6 text-sm text-gray-600 dark:border-edge dark:text-gray-300">
                Bu o‘quv yilida hali chorak bahosi chiqmagan.
              </p>
            ) : (
              <>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-edge text-gray-600 dark:text-gray-300">
                      <th className="py-2 pr-2 text-left font-medium">Fan</th>
                      {QUARTERS.map((q) => (
                        <th
                          key={q}
                          className={cn('w-10 py-2 text-center font-medium', scope === q && 'text-gray-900 dark:text-white')}
                        >
                          {ROMAN[q - 1]}
                        </th>
                      ))}
                      <th className="w-14 py-2 text-center font-medium">Yillik</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.grades.map((g) => (
                      <tr key={g.subjectId} className="border-b border-gray-200 dark:border-edge">
                        <td className="py-1.5 pr-2 font-medium text-gray-900 dark:text-white">{g.subjectName}</td>
                        {g.quarters.map((q) => (
                          <td
                            key={q.quarter}
                            className={cn('py-1.5 text-center', scope === q.quarter && 'bg-gray-100 dark:bg-white/5')}
                          >
                            <Grade
                              grade={q.grade}
                              title={
                                q.override != null
                                  ? 'O‘qituvchi qo‘ygan chorak bahosi'
                                  : q.computed
                                    ? `O‘rtacha ${q.computed.average.toFixed(2)} (${q.computed.count} ta baho)`
                                    : undefined
                              }
                            />
                          </td>
                        ))}
                        <td className="py-1.5 text-center">
                          <Grade
                            strong
                            grade={g.year?.grade ?? null}
                            title={g.year ? `${g.year.quarters} ta chorak bahosi o‘rtachasi: ${g.year.average.toFixed(2)}` : undefined}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-[13px] text-gray-500 dark:text-gray-400">
                  Yillik baho shu vaqtgacha chiqqan chorak baholarining o‘rtachasi.
                </p>
              </>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-3">
              {metrics.map((m) => (
                <Card key={m.label} tone={m.card} className="rounded-lg! p-3.5 shadow-none!">
                  <dt className="text-[13px] text-gray-600 dark:text-gray-300">{m.label}</dt>
                  <dd>
                    <Num value={m.value} decimals={m.decimals} suffix={m.suffix} className="block text-[32px] leading-tight" />
                  </dd>
                  <dd className={cn('text-[13px]', m.tone || 'text-gray-600 dark:text-gray-300')}>{m.hint}</dd>
                </Card>
              ))}
            </dl>
          </div>

          {/* Every grade in order, as a line */}
          <figure className="min-w-0">
            {points.length === 0 ? (
              <div className="flex h-full min-h-56 items-center justify-center rounded-lg bg-gray-50 px-4 dark:bg-surface-2">
                <p className="max-w-xs text-center text-sm text-gray-600 dark:text-gray-300">
                  {stats.lessons ? `${scopeLabel} hali baho qo‘yilmagan.` : `${scopeLabel} hali dars o‘tilmagan.`}
                </p>
              </div>
            ) : (
              <>
                <div ref={measure} className="overflow-hidden rounded-lg bg-gray-50 py-2 dark:bg-surface-2">
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full select-none"
                    role="img"
                    aria-label={`${scopeLabel} olingan baholar: ${points.map((p) => p.grade).join(', ')}`}
                  >
                    {[5, 4, 3, 2].map((g) => (
                      <g key={g}>
                        <line x1={PX - 8} x2={W - 12} y1={y(g)} y2={y(g)} className="stroke-gray-200 dark:stroke-surface-4" />
                        <text
                          x={PX - 22}
                          y={y(g) + 6}
                          textAnchor="middle"
                          className="fill-gray-500 font-display text-[17px] font-bold dark:fill-gray-400"
                        >
                          {g}
                        </text>
                      </g>
                    ))}
                    {points.length > 1 && (
                      <>
                        <path
                          d={`${line} L ${x(points.length - 1)} ${H - PY} L ${x(0)} ${H - PY} Z`}
                          className="fill-primary-500/10 dark:fill-primary-400/15"
                        />
                        <path
                          d={line}
                          fill="none"
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                          className="stroke-primary-500 dark:stroke-primary-400"
                        />
                      </>
                    )}
                    {points.map((p, i) => {
                      const r = roomy ? 13 : 6
                      const cx = x(i)
                      const cy = y(p.grade!)
                      const ring = active === i ? 'stroke-gray-900 dark:stroke-white' : 'stroke-gray-50 dark:stroke-surface-2'
                      return (
                        <g key={p.id} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)} className="cursor-pointer">
                          <rect x={cx - 16} y={0} width={32} height={H} fill="transparent" />
                          {p.lessonType === 'control' ? (
                            <rect
                              x={cx - r - 1}
                              y={cy - r - 1}
                              width={(r + 1) * 2}
                              height={(r + 1) * 2}
                              rx={6}
                              strokeWidth={2.5}
                              className={cn(GRADE_FILL[p.grade!], ring)}
                            />
                          ) : (
                            <circle cx={cx} cy={cy} r={r} strokeWidth={2.5} className={cn(GRADE_FILL[p.grade!], ring)} />
                          )}
                          {roomy && (
                            <text
                              x={cx}
                              y={cy + 5.5}
                              textAnchor="middle"
                              className={cn('text-[15px] font-bold dark:fill-ink', p.grade === 3 ? 'fill-gray-950' : 'fill-white')}
                            >
                              {p.grade}
                            </text>
                          )}
                          {i % labelEvery === 0 && (
                            <text x={cx} y={H - 4} textAnchor="middle" className="fill-gray-600 text-[13px] dark:fill-gray-300">
                              {formatDateShort(p.date)}
                            </text>
                          )}
                        </g>
                      )
                    })}
                  </svg>
                </div>
                <figcaption className="mt-2 min-h-10 text-sm text-gray-700 dark:text-gray-200">
                  <span className="font-medium">
                    {active == null ? 'Oxirgi baho' : formatDateShort(shown.date)}: «{shown.grade}»
                  </span>
                  , {shown.lessonTitle}
                  {shown.lessonType === 'control' && ' (oraliq nazorat)'}
                  {shown.needsWork && (
                    <span className="text-amber-600 dark:text-amber-300">. Kamchilik: {shown.note || 'qayta so‘raladi'}</span>
                  )}
                </figcaption>

                <div className="mt-3 flex h-3 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden>
                  {[5, 4, 3, 2].map(
                    (g) =>
                      stats.counts[g] > 0 && (
                        <div key={g} className={GRADE_BAR[g]} style={{ width: `${(stats.counts[g] / stats.graded) * 100}%` }} />
                      ),
                  )}
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-gray-600 dark:text-gray-300">
                  {[5, 4, 3, 2].map((g) => (
                    <li key={g} className="inline-flex items-center gap-1.5">
                      <span className={cn('h-2.5 w-2.5 rounded-full', GRADE_BAR[g])} aria-hidden />«{g}» baho:{' '}
                      <span className="font-semibold tabular-nums">{stats.counts[g]}</span>
                    </li>
                  ))}
                  {points.some((p) => p.lessonType === 'control') && (
                    <li className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-gray-500" aria-hidden /> oraliq nazorat
                    </li>
                  )}
                </ul>
              </>
            )}
          </figure>
        </div>
      )}
    </section>
  )
}
