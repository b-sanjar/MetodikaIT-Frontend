import { useMemo, useState } from 'react'
import { AlertTriangle, BarChart3, TrendingUp } from 'lucide-react'
import { Select } from './Field'
import { ErrorState, Spinner } from './States'
import type { StudentYearReport, YearEntry } from '../types'
import { cn } from '../utils/cn'
import { formatDateShort } from '../utils/format'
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

const GRADE_FILL: Record<number, string> = { 5: '#10b981', 4: '#3b82f6', 3: '#f59e0b', 2: '#ef4444' }

const GRADE_CHIP: Record<number, string> = {
  5: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  4: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  3: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  2: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
}

const ABSENT = new Set(['kelmadi', 'sababli', 'sababsiz'])

function summarize(entries: YearEntry[]) {
  const graded = entries.filter((e) => e.grade != null)
  const count = (g: number) => graded.filter((e) => e.grade === g).length
  const present = entries.filter((e) => !ABSENT.has(e.attendance)).length
  return {
    lessons: entries.length,
    graded: graded.length,
    average: graded.length ? graded.reduce((s, e) => s + (e.grade ?? 0), 0) / graded.length : null,
    counts: { 5: count(5), 4: count(4), 3: count(3), 2: count(2) } as Record<number, number>,
    present,
    late: entries.filter((e) => e.attendance === 'kechikdi').length,
    missed: entries.length - present,
    attendancePct: entries.length ? Math.round((present / entries.length) * 100) : null,
    issues: entries.filter((e) => e.needsWork).length,
  }
}

function GradeChip({ grade, title, strong }: { grade: number | null; title?: string; strong?: boolean }) {
  if (grade == null) return <span className="text-gray-300 dark:text-gray-600">—</span>
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-bold tabular-nums',
        strong ? 'h-8 w-8 text-base' : 'h-7 w-7 text-sm',
        GRADE_CHIP[grade],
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
  const [hovered, setHovered] = useState<number | null>(null)

  const entries = useMemo(
    () => (report?.entries ?? []).filter((e) => scope === 'year' || e.quarter === scope),
    [report, scope],
  )
  const stats = useMemo(() => summarize(entries), [entries])
  const points = useMemo(() => entries.filter((e) => e.grade != null), [entries])
  const scopeLabel = scope === 'year' ? 'o‘quv yili davomida' : `${scope}-chorakda`

  const W = 600
  const H = 200
  const PX = 36
  const PY = 22
  const x = (i: number) => (points.length <= 1 ? W / 2 : PX + (i / (points.length - 1)) * (W - PX * 2))
  const y = (grade: number) => H - PY - ((grade - 2) / 3) * (H - PY * 2)
  const line = points.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.grade!)}`).join(' ')
  const labelEvery = Math.max(1, Math.ceil(points.length / 6))
  const active = hovered != null ? points[hovered] : null

  return (
    <section
      className={cn('rounded-2xl border border-gray-200 bg-white p-4 dark:border-edge dark:bg-surface-2', className)}
      aria-label="Baholar va statistika"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
            <BarChart3 size={18} className="text-primary-500" aria-hidden />
            Baholar va statistika
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">{schoolYearLabel(schoolYear)} o‘quv yili</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {report && report.schoolYears.length > 1 && (
            <Select
              aria-label="O‘quv yili"
              value={schoolYear}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="h-8 w-auto! text-xs"
            >
              {report.schoolYears.map((y) => (
                <option key={y} value={y}>
                  {schoolYearLabel(y)}
                </option>
              ))}
            </Select>
          )}
          <div className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-surface-3" role="group" aria-label="Davr">
            {[...QUARTERS, 'year' as const].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                aria-pressed={scope === s}
                aria-label={s === 'year' ? 'Yillik' : `${s}-chorak`}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                  scope === s
                    ? 'bg-white text-gray-900 shadow-sm dark:bg-surface dark:text-white'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200',
                )}
              >
                {s === 'year' ? (
                  'Yillik'
                ) : (
                  <>
                    {ROMAN[s - 1]}
                    <span className="hidden sm:inline"> chorak</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && !report ? (
        <Spinner label="Baholar yuklanmoqda…" />
      ) : error && !report ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          {/* Quarter and annual grades per subject */}
          <div className="mt-4 overflow-x-auto">
            {!report?.grades.length ? (
              <p className="rounded-xl bg-gray-50 px-3 py-4 text-center text-sm text-gray-500 dark:bg-surface-3/60 dark:text-gray-400">
                Bu o‘quv yilida hali chorak bahosi chiqmagan.
              </p>
            ) : (
              <table className="w-full border-separate border-spacing-0 text-sm">
                <thead>
                  <tr className="text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-1.5 pr-2 text-left font-medium">Fan</th>
                    {QUARTERS.map((q) => (
                      <th
                        key={q}
                        className={cn('px-1 py-1.5 text-center font-medium', scope === q && 'text-primary-600 dark:text-primary-400')}
                      >
                        {ROMAN[q - 1]}
                      </th>
                    ))}
                    <th
                      className={cn('px-1 py-1.5 text-center font-semibold', scope === 'year' && 'text-primary-600 dark:text-primary-400')}
                    >
                      Yillik
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.grades.map((g) => (
                    <tr key={g.subjectId} className="border-t border-gray-100 dark:border-edge">
                      <td className="border-t border-gray-100 py-2 pr-2 font-medium text-gray-900 dark:border-edge dark:text-white">
                        {g.subjectName}
                      </td>
                      {g.quarters.map((q) => (
                        <td
                          key={q.quarter}
                          className={cn(
                            'border-t border-gray-100 px-1 py-2 text-center dark:border-edge',
                            scope === q.quarter && 'bg-primary-50/60 dark:bg-primary-950/30',
                          )}
                        >
                          <GradeChip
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
                      <td
                        className={cn(
                          'border-t border-gray-100 px-1 py-2 text-center dark:border-edge',
                          scope === 'year' && 'bg-primary-50/60 dark:bg-primary-950/30',
                        )}
                      >
                        <GradeChip
                          strong
                          grade={g.year?.grade ?? null}
                          title={g.year ? `${g.year.quarters} ta chorak bahosi o‘rtachasi: ${g.year.average.toFixed(2)}` : undefined}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!!report?.grades.length && (
              <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">
                Yillik baho — shu vaqtgacha chiqqan chorak baholarining o‘rtachasi (yarimdan boshlab yuqoriga yaxlitlanadi).
              </p>
            )}
          </div>

          {/* The selected period */}
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              {
                label: 'O‘rtacha baho',
                value: stats.average != null ? stats.average.toFixed(1) : '—',
                hint: `${stats.graded} ta baho`,
              },
              {
                label: 'Sifat («4» va «5»)',
                value: stats.graded ? `${Math.round(((stats.counts[5] + stats.counts[4]) / stats.graded) * 100)}%` : '—',
                hint: `${stats.counts[5] + stats.counts[4]} ta yaxshi baho`,
              },
              {
                label: 'Davomat',
                value: stats.attendancePct != null ? `${stats.attendancePct}%` : '—',
                hint: stats.lessons
                  ? `${stats.present}/${stats.lessons} dars${stats.late ? ` · ${stats.late} kechikish` : ''}`
                  : 'Dars yo‘q',
              },
              {
                label: 'Kamchiliklar',
                value: String(stats.issues),
                hint: stats.issues ? 'Qayta so‘ralishi kerak' : 'Qayd etilmagan',
                warn: stats.issues > 0,
              },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-gray-100 p-3 dark:border-edge">
                <dt className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{m.label}</dt>
                <dd
                  className={cn(
                    'mt-0.5 font-display text-2xl font-bold tabular-nums text-gray-900 dark:text-white',
                    m.warn && 'text-amber-600 dark:text-amber-400',
                  )}
                >
                  {m.value}
                </dd>
                <dd className="text-[11px] text-gray-500 dark:text-gray-400">{m.hint}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 rounded-xl border border-gray-100 p-3 dark:border-edge">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-gray-800 dark:text-gray-200">
                <TrendingUp size={14} className="text-primary-500" aria-hidden />
                Baholar dinamikasi
              </span>
              <span className="text-gray-500 dark:text-gray-400">{points.length} ta baho</span>
            </div>
            {points.length === 0 ? (
              <p className="py-10 text-center text-xs text-gray-500 dark:text-gray-400">
                {stats.lessons ? `${scopeLabel} hali baho qo‘yilmagan.` : `${scopeLabel} hali dars o‘tilmagan.`}
              </p>
            ) : (
              <div className="relative">
                <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full select-none overflow-visible" role="img" aria-label={`Baholar: ${points.map((p) => p.grade).join(', ')}`}>
                  {[5, 4, 3, 2].map((g) => (
                    <g key={g}>
                      <line x1={PX} x2={W - PX} y1={y(g)} y2={y(g)} strokeDasharray="4 4" className="stroke-gray-200 dark:stroke-white/10" />
                      <text x={PX - 10} y={y(g) + 4} textAnchor="end" className="fill-gray-400 text-[14px] font-semibold">
                        {g}
                      </text>
                    </g>
                  ))}
                  {points.length > 1 && (
                    <path d={line} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                  {points.map((p, i) => (
                    <g key={p.id} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
                      <circle cx={x(i)} cy={y(p.grade!)} r={14} fill="transparent" />
                      <circle
                        cx={x(i)}
                        cy={y(p.grade!)}
                        r={hovered === i ? 7 : 5}
                        fill={GRADE_FILL[p.grade!]}
                        stroke={p.lessonType === 'control' ? '#9333ea' : '#ffffff'}
                        strokeWidth={p.lessonType === 'control' ? 3 : 2}
                      />
                      {i % labelEvery === 0 && (
                        <text x={x(i)} y={H - 2} textAnchor="middle" className="fill-gray-400 text-[12px]">
                          {formatDateShort(p.date)}
                        </text>
                      )}
                    </g>
                  ))}
                </svg>
                {active && (
                  <div className="pointer-events-none absolute top-0 left-1/2 z-10 min-w-44 -translate-x-1/2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-center text-xs shadow-lg dark:border-edge dark:bg-surface">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {formatDateShort(active.date)} · «{active.grade}»
                      {active.lessonType === 'control' && <span className="ml-1 text-purple-600 dark:text-purple-400">nazorat</span>}
                    </p>
                    <p className="mt-0.5 text-gray-500 dark:text-gray-400">{active.lessonTitle}</p>
                    {active.needsWork && (
                      <p className="mt-1 flex items-center justify-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                        <AlertTriangle size={12} aria-hidden /> {active.note || 'Kamchilik bor'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {stats.graded > 0 && (
            <div className="mt-4">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-surface-3">
                {[5, 4, 3, 2].map(
                  (g) =>
                    stats.counts[g] > 0 && (
                      <div key={g} style={{ width: `${(stats.counts[g] / stats.graded) * 100}%`, background: GRADE_FILL[g] }} />
                    ),
                )}
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
                {[5, 4, 3, 2].map((g) => (
                  <li key={g} className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: GRADE_FILL[g] }} aria-hidden />«{g}» —{' '}
                    <span className="font-semibold tabular-nums">{stats.counts[g]}</span>
                  </li>
                ))}
                <li className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                  <span className="h-2 w-2 rounded-full border-2 border-purple-600" aria-hidden /> oraliq nazorat
                </li>
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  )
}
