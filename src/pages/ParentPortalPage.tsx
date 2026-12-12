import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Copy, LogOut, Moon, Sun } from 'lucide-react'
import * as api from '../services/api'
import { useTheme } from '../context/ThemeContext'
import { useQuarter } from '../context/QuarterContext'
import { useFetch } from '../hooks/useFetch'
import { currentSchoolYear } from '../utils/schoolYear'
import Brand from '../components/Brand'
import Button from '../components/Button'
import Card from '../components/Card'
import Segmented from '../components/Segmented'
import StudentQuarterChart from '../components/StudentQuarterChart'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { cn } from '../utils/cn'
import { formatDateShort } from '../utils/format'
import type { LeaderboardPeriod, PublicMeta, PublicStudentData } from '../types'

type Tab = 'grades' | 'ranking' | 'points'
type Scope = 'school' | 'parallel' | 'class'

const TABS: { id: Tab; label: string }[] = [
  { id: 'grades', label: 'Baho va davomat' },
  { id: 'ranking', label: 'Reyting' },
  { id: 'points', label: 'Ballar tarixi' },
]

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: 'all', label: 'Barcha vaqt' },
  { value: 'quarter', label: 'Chorak' },
  { value: 'month', label: 'Oy' },
  { value: 'week', label: 'Hafta' },
]

const COVER_BUTTON =
  'flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-cover-ink transition-colors hover:bg-white/10 hover:text-white'

export default function ParentPortalPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { theme, toggle } = useTheme()

  const urlCode = searchParams.get('code') || ''
  const [pinInput, setPinInput] = useState(urlCode)

  const [student, setStudent] = useState<PublicStudentData | null>(null)
  const [loadingVerify, setLoadingVerify] = useState(() => Boolean(urlCode) || api.hasParentSession())
  const [verifyError, setVerifyError] = useState<string | null>(null)

  const [meta, setMeta] = useState<PublicMeta | null>(null)

  // Leaderboard states (only active when student is verified)
  const [activeTab, setActiveTab] = useState<Tab>('grades')
  const [scope, setScope] = useState<Scope>('parallel')
  const [subjectId, setSubjectId] = useState<string>('all')
  const [period, setPeriod] = useState<LeaderboardPeriod>('all')

  const [copied, setCopied] = useState(false)

  // 1. A shared link (?code=) is verified once and then removed from the address bar;
  //    otherwise a saved parent session is resumed.
  useEffect(() => {
    if (!urlCode && !api.hasParentSession()) return
    setSearchParams({}, { replace: true })
    const load = urlCode ? api.verifyParentCode(urlCode).then((r) => r.student) : api.getPublicStudent()
    load
      .then((data) => {
        setStudent(data)
        setPinInput(data.code)
      })
      .catch((err) => {
        api.logoutParent()
        if (urlCode) setVerifyError(err instanceof Error ? err.message : 'Kiritilgan kod noto‘g‘ri')
      })
      .finally(() => setLoadingVerify(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once for the URL the page was opened with
  }, [])

  // 2. Load metadata once verified
  useEffect(() => {
    if (student) {
      api
        .getPublicMeta()
        .then(setMeta)
        .catch((err) => console.error('Meta load error:', err))
    }
  }, [student])

  // 3. Leaderboard once verified
  const boardQuery = useFetch(
    () =>
      student
        ? api.getPublicLeaderboard({
            scope,
            classId: student.classId,
            grade: student.grade,
            subjectId: subjectId === 'all' ? undefined : subjectId,
            period: period === 'all' ? undefined : period,
          })
        : Promise.resolve([]),
    [student?.id, student?.classId, student?.grade, scope, subjectId, period],
  )
  const board = boardQuery.data ?? []

  // PIN submission
  const handleVerify = (e: FormEvent) => {
    e.preventDefault()
    const clean = pinInput.trim()
    if (!clean) return

    setLoadingVerify(true)
    setVerifyError(null)

    api
      .verifyParentCode(clean)
      .then(({ student: data }) => setStudent(data))
      .catch((err) => {
        setStudent(null)
        setVerifyError(err instanceof Error ? err.message : 'Bunday kodli o‘quvchi topilmadi')
      })
      .finally(() => {
        setLoadingVerify(false)
      })
  }

  // Logout / Switch PIN
  const handleLogout = () => {
    api.logoutParent()
    setStudent(null)
    setPinInput('')
    setVerifyError(null)
  }

  const handleCopyLink = () => {
    if (!student) return
    const url = `${window.location.origin}/parents?code=${student.code}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const childPosition = board.find((b) => b.studentId === student?.id)?.position

  // Grades of one school year at a time, loaded when the tab is opened.
  const { quarter } = useQuarter()
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear)
  const showGrades = Boolean(student) && activeTab === 'grades'
  const yearReport = useFetch(
    () => (showGrades ? api.getPublicYear(schoolYear) : Promise.resolve(null)),
    [student?.id, schoolYear, showGrades],
  )

  if (!student)
    return (
      <div className="cover relative flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-14 border-r border-cover-edge bg-cover-2 sm:block"
        />
        <div className="relative w-full max-w-md">
          <div className="mb-7 flex justify-center text-white">
            <Brand />
          </div>
          {loadingVerify && api.hasParentSession() ? (
            <Card className="p-6">
              <Spinner label="Kundalik ochilmoqda…" />
            </Card>
          ) : (
            <Card className="p-6 sm:p-8">
              <h1 className="font-display text-2xl leading-tight font-semibold text-gray-900 dark:text-white">
                Farzandingiz kundaligi
              </h1>
              <p className="mt-2 text-[15px] text-gray-600 dark:text-gray-300">
                Baholar, davomat va reytingni ko‘rish uchun sinf rahbari bergan kodni kiriting.
              </p>
              <form onSubmit={handleVerify} className="mt-6 flex flex-col gap-4">
                <Field label="O‘quvchi kodi">
                  <Input
                    type="text"
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value.toUpperCase())
                      setVerifyError(null)
                    }}
                    placeholder="masalan, AB-12345"
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    required
                    className="h-13! text-center font-display text-2xl! font-semibold tracking-wide placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal"
                  />
                </Field>
                {verifyError && (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-300">
                    {verifyError}
                  </p>
                )}
                <Button type="submit" size="lg" disabled={loadingVerify} className="w-full">
                  {loadingVerify ? 'Kod tekshirilmoqda…' : 'Kundalikni ochish'}
                </Button>
              </form>
              <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">
                Kod sizda bo‘lmasa, sinf rahbaridan so‘rang.
              </p>
            </Card>
          )}
          <p className="mt-6 text-center text-sm">
            <Link to="/login" className="text-cover-ink underline underline-offset-4 hover:text-white">
              O‘qituvchilar uchun kirish
            </Link>
          </p>
        </div>
      </div>
    )

  const ranks = [
    { label: 'Sinfida', rank: student.ranks.class },
    { label: `${student.grade}-sinflar orasida`, rank: student.ranks.parallel },
    { label: 'Maktabda', rank: student.ranks.school },
  ]

  return (
    <div className="sheet min-h-screen">
      <header className="cover">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 text-white sm:px-6">
          <Brand />
          <div className="flex">
            <button
              type="button"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘u rejimga o‘tish'}
              title={theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘u rejimga o‘tish'}
              className={COVER_BUTTON}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            <button type="button" onClick={handleLogout} className={COVER_BUTTON}>
              Chiqish <LogOut size={16} aria-hidden />
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 sm:pt-6">
          <h1 className="font-display text-3xl leading-tight font-semibold text-white sm:text-4xl">{student.name}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
            <span>{student.className} sinf</span>
            <span>Kodi {student.code}</span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex cursor-pointer items-center gap-1.5 py-1 underline underline-offset-4 hover:text-white"
            >
              {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? 'Nusxalandi' : 'Havolani nusxalash'}
            </button>
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-cover-edge pt-4 sm:grid-cols-4">
            <div>
              <dt className="text-sm">To‘plagan bali</dt>
              <dd className="font-display text-2xl font-semibold text-chalk tabular-nums">{student.points}</dd>
            </div>
            {ranks.map(({ label, rank }) => (
              <div key={label}>
                <dt className="text-sm">{label}</dt>
                <dd className="text-sm">
                  <span className="font-display text-2xl font-semibold text-white tabular-nums">{rank.position}-o‘rin</span>{' '}
                  <span className="whitespace-nowrap">{rank.total} tadan</span>
                </dd>
              </div>
            ))}
          </dl>

          {/* Index tabs of the diary: the open one is the same paper as the page */}
          <nav aria-label="Kundalik bo‘limlari" className="-mx-1 mt-6 flex gap-1 overflow-x-auto px-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                aria-current={activeTab === t.id ? 'page' : undefined}
                className={cn(
                  'h-11 shrink-0 cursor-pointer rounded-t-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-5 sm:text-[15px]',
                  activeTab === t.id
                    ? 'bg-paper text-gray-900 dark:bg-ink dark:text-white'
                    : 'text-cover-ink hover:bg-white/10 hover:text-white',
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'grades' && (
          <StudentQuarterChart
            report={yearReport.data}
            loading={yearReport.loading}
            error={yearReport.error}
            onRetry={yearReport.reload}
            schoolYear={schoolYear}
            onYearChange={setSchoolYear}
            defaultQuarter={quarter}
          />
        )}

        {activeTab === 'ranking' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Segmented
                label="Kimlar orasida"
                value={scope}
                onChange={setScope}
                options={[
                  { value: 'class', label: `${student.className} sinf` },
                  { value: 'parallel', label: `${student.grade}-sinflar` },
                  { value: 'school', label: 'Maktab' },
                ]}
                className="w-full sm:w-auto"
              />
              <Segmented label="Davr" value={period} onChange={setPeriod} options={PERIODS} className="w-full sm:w-auto" />
              <Select
                aria-label="Fan"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="sm:w-52!"
              >
                <option value="all">Barcha fanlar</option>
                {meta?.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            {boardQuery.loading ? (
              <Spinner />
            ) : boardQuery.error ? (
              <ErrorState message={boardQuery.error} onRetry={boardQuery.reload} />
            ) : board.length === 0 ? (
              <Card>
                <EmptyState title="Bu saralashda hali ball yo‘q" hint="Boshqa davr yoki fanni tanlab ko‘ring." />
              </Card>
            ) : (
              <>
                {childPosition && (
                  <p className="text-[15px] text-gray-700 dark:text-gray-200">
                    Farzandingiz {board.length} o‘quvchi orasida{' '}
                    <strong className="font-semibold text-gray-900 dark:text-white">{childPosition}-o‘rinda</strong>.
                  </p>
                )}
                <Card className="overflow-hidden">
                  <table className="w-full text-[15px]">
                    <thead>
                      <tr className="border-b border-gray-300 text-left text-[13px] text-gray-600 dark:border-edge dark:text-gray-300">
                        <th className="w-16 px-4 py-2.5 font-medium">O‘rin</th>
                        <th className="px-2 py-2.5 font-medium">O‘quvchi</th>
                        <th className="px-2 py-2.5 font-medium">Sinf</th>
                        <th className="px-4 py-2.5 text-right font-medium">Ball</th>
                      </tr>
                    </thead>
                    <tbody>
                      {board.map((item) => {
                        const isChild = item.studentId === student.id
                        return (
                          <tr
                            key={item.studentId}
                            className={cn(
                              'border-b border-gray-200 last:border-0 dark:border-edge',
                              isChild && 'bg-primary-50 font-semibold dark:bg-chalk/15',
                            )}
                          >
                            <td className="px-4 py-2.5 font-display font-semibold tabular-nums">{item.position}</td>
                            <td className="px-2 py-2.5 text-gray-900 dark:text-white">
                              {item.name}
                              {isChild && (
                                <span className="ml-2 text-[13px] font-medium whitespace-nowrap text-primary-700 dark:text-chalk">
                                  farzandingiz
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-2.5 whitespace-nowrap text-gray-600 dark:text-gray-300">{item.className}</td>
                            <td className="px-4 py-2.5 text-right tabular-nums">{item.points}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </Card>
              </>
            )}
          </div>
        )}

        {activeTab === 'points' && (
          <Card className="overflow-hidden">
            {student.recentEvents.length === 0 ? (
              <EmptyState title="Hali ball berilmagan" hint="Baho va rag‘bat ballari shu yerda ko‘rinadi." />
            ) : (
              <ul>
                {student.recentEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-baseline gap-4 border-b border-gray-200 px-4 py-3 last:border-0 sm:px-5 dark:border-edge"
                  >
                    <span
                      className={cn(
                        'w-11 shrink-0 text-right font-display text-lg font-semibold tabular-nums',
                        ev.delta > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600 dark:text-red-300',
                      )}
                    >
                      {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] text-gray-900 dark:text-white">
                      {ev.reason || (ev.source === 'journal' ? 'Darsdagi baho uchun' : 'Rag‘batlantirish')}
                    </span>
                    <span className="shrink-0 text-[13px] text-gray-600 dark:text-gray-300">{formatDateShort(ev.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </main>
    </div>
  )
}
