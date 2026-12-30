import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Copy, LogOut, Moon, Sun } from 'lucide-react'
import * as api from '../services/api'
import { onRefresh } from '../services/connection'
import { useTheme } from '../context/ThemeContext'
import { useQuarter } from '../context/QuarterContext'
import { useFetch } from '../hooks/useFetch'
import { currentSchoolYear } from '../utils/schoolYear'
import { dayTime } from '../utils/sections'
import Achievements from '../components/Achievements'
import Brand from '../components/Brand'
import InstallApp from '../components/InstallApp'
import Button from '../components/Button'
import Card from '../components/Card'
import AuthLayout from '../layouts/AuthLayout'
import Segmented from '../components/Segmented'
import Num from '../components/Num'
import PointsDelta from '../components/PointsDelta'
import Panorama from '../components/Panorama'
import StudentQuarterChart from '../components/StudentQuarterChart'
import { Field, Input, Select } from '../components/Field'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { cn } from '../utils/cn'
import { formatDateShort } from '../utils/format'
import type { LeaderboardPeriod, PublicMeta, PublicStudentData } from '../types'

type Tab = 'grades' | 'ranking' | 'points'
type Scope = 'school' | 'parallel' | 'class'

const TABS: { value: Tab; label: string; short?: string }[] = [
  { value: 'grades', label: 'Baho va davomat', short: 'Baholar' },
  { value: 'ranking', label: 'Reyting' },
  { value: 'points', label: 'Ballar tarixi', short: 'Ballar' },
]

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: 'all', label: 'Barcha vaqt' },
  { value: 'quarter', label: 'Chorak' },
  { value: 'month', label: 'Oy' },
  { value: 'week', label: 'Hafta' },
]

// Gold, silver and bronze for the first three places
const PLACE_TONES = [
  'bg-linear-to-br! from-[#ffe9a6] to-[#ffb938] text-[#4a2b00]',
  'bg-linear-to-br! from-white to-[#b9c6e2] text-[#232b4a]',
  'bg-linear-to-br! from-[#ffe0c2] to-[#eda266] text-[#43200a]',
]

const HEADER_BUTTON =
  'flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold text-white/85 transition-colors hover:bg-white/14 hover:text-white'

const INSTALL_BUTTON =
  'mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white font-semibold text-gray-800 hover:bg-gray-50 dark:border-edge dark:bg-surface dark:text-gray-100 dark:hover:bg-surface-2'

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
        setLoadingVerify(false)
      })
      .catch((err) => {
        // Without a connection the saved session waits for it.
        if (!urlCode && api.hasParentSession()) return
        if (urlCode) setVerifyError(err instanceof Error ? err.message : 'Kiritilgan kod noto‘g‘ri')
        setLoadingVerify(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once for the URL the page was opened with
  }, [])

  useEffect(
    () =>
      onRefresh(() => {
        if (!api.hasParentSession()) return
        api
          .getPublicStudent()
          .then(setStudent)
          .catch(() => {})
          .finally(() => setLoadingVerify(false))
      }),
    [],
  )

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

  // Grades and medals of one school year at a time.
  const { quarter } = useQuarter()
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear)
  const yearReport = useFetch(
    () => (student ? api.getPublicYear(schoolYear) : Promise.resolve(null)),
    [student?.id, schoolYear],
  )

  if (!student)
    return (
      <AuthLayout>
        {loadingVerify && api.hasParentSession() ? (
          <Card className="p-6">
            <Spinner label="Kundalik ochilmoqda…" />
          </Card>
        ) : (
          <Card className="p-6 sm:p-8">
            <h1 className="font-display text-3xl leading-tight font-extrabold text-gray-900 dark:text-white">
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
                  className="h-13! text-center font-display text-2xl! font-bold tracking-wide placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal"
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
        <InstallApp className={INSTALL_BUTTON} />
        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-semibold text-primary-600 underline underline-offset-4 hover:text-primary-700 dark:text-primary-300">
            O‘qituvchilar uchun kirish
          </Link>
        </p>
      </AuthLayout>
    )

  const ranks = [
    { label: 'Sinfida', rank: student.ranks.class },
    { label: `${student.grade}-sinflar orasida`, rank: student.ranks.parallel },
    { label: 'Maktabda', rank: student.ranks.school },
  ]

  return (
    <div className="min-h-screen bg-paper">
      <header data-time={dayTime()} className="sky on-hero relative isolate pb-24">
        <div className="absolute inset-0 -z-10">
          <Panorama section="home" />
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 text-white sm:px-6">
          <Brand />
          <div className="flex">
            <button
              type="button"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘u rejimga o‘tish'}
              title={theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘u rejimga o‘tish'}
              className={HEADER_BUTTON}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            <InstallApp className={`${HEADER_BUTTON} max-sm:[&>span]:sr-only`} label="O‘rnatish" />
            <button type="button" onClick={handleLogout} className={HEADER_BUTTON}>
              Chiqish <LogOut size={16} aria-hidden />
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
          <h1 className="font-display text-3xl leading-tight font-extrabold text-balance text-white sm:text-4xl">{student.name}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-white/85">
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

        </div>
      </header>

      <main className="relative mx-auto -mt-14 max-w-7xl space-y-5 px-4 pb-10 sm:px-6">
        {yearReport.loading && !yearReport.data && <div className="stage h-140 rounded-xl" />}
        {yearReport.data && (
          <Achievements
            key={`${student.id}:${yearReport.data.schoolYear}`}
            student={student}
            entries={yearReport.data.entries}
            schoolYear={yearReport.data.schoolYear}
            badgeDefs={meta?.badges ?? []}
            position={student.ranks.school.position}
          />
        )}

        <dl className="grid grid-cols-3 gap-3 sm:gap-5">
          {ranks.map(({ label, rank }) => (
            <Card
              key={label}
              tone={rank.position > 3 ? 'lapis' : 'gold'}
              className={cn(
                'flex flex-col-reverse justify-end p-3 sm:p-5',
                PLACE_TONES[rank.position - 1] ?? 'text-gray-900 dark:text-white',
              )}
            >
              <dt className="text-[13px] leading-snug">
                {label}, {rank.total} tadan
              </dt>
              <dd className="font-display text-3xl font-extrabold tabular-nums sm:text-4xl">
                {rank.position > 3 ? <Num value={rank.position} className="inline-block" /> : rank.position}
                <span className="text-base font-bold sm:text-lg">-o‘rin</span>
              </dd>
            </Card>
          ))}
        </dl>

        <Segmented
          label="Kundalik bo‘limlari"
          value={activeTab}
          onChange={setActiveTab}
          options={TABS}
          className="w-full sm:w-fit"
        />

        {activeTab === 'grades' && (
          <Card className="p-4 sm:p-6">
            <StudentQuarterChart
              report={yearReport.data}
              loading={yearReport.loading}
              error={yearReport.error}
              onRetry={yearReport.reload}
              schoolYear={schoolYear}
              onYearChange={setSchoolYear}
              defaultQuarter={quarter}
            />
          </Card>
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
                      <tr className="border-b border-gray-200 text-left text-[13px] text-gray-600 dark:border-edge dark:text-gray-300">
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
                              isChild && 'bg-primary-50 font-semibold dark:bg-primary-400/15',
                            )}
                          >
                            <td className="px-4 py-2.5 font-display font-bold tabular-nums">{item.position}</td>
                            <td className="px-2 py-2.5 text-gray-900 dark:text-white">
                              {item.name}
                              {isChild && (
                                <span className="ml-2 text-[13px] font-medium whitespace-nowrap text-primary-700 dark:text-primary-300">
                                  farzandingiz
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-2.5 whitespace-nowrap text-gray-600 dark:text-gray-300">{item.className}</td>
                            <td className="tone-text px-4 py-2.5 text-right font-display text-lg font-extrabold tabular-nums">{item.points}</td>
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
                    className="flex items-center gap-4 border-b border-gray-200 px-4 py-3 last:border-0 sm:px-5 dark:border-edge"
                  >
                    <PointsDelta delta={ev.delta} />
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
