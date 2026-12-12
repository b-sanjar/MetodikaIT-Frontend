import { useMemo, useState } from 'react'
import { ChevronDown, Crown, Plus } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import RankBadge from '../components/RankBadge'
import Segmented from '../components/Segmented'
import StudentProfileModal from '../components/StudentProfileModal'
import { Field, Select } from '../components/Field'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { POINT_RULES } from '../utils/points'
import { RANKS, rankFor } from '../utils/gamification'
import { teachesClass } from '../utils/access'
import { cn } from '../utils/cn'
import type { LeaderboardPeriod, Student } from '../types'

const PERIODS: { id: LeaderboardPeriod; label: string }[] = [
  { id: 'week', label: 'Hafta' },
  { id: 'month', label: 'Oy' },
  { id: 'quarter', label: 'Chorak' },
  { id: 'all', label: 'Umumiy' },
]

const REWARD_OPTIONS = [
  { points: '5', label: '+5 ball, faollik uchun', reason: 'Faollik uchun' },
  { points: '10', label: '+10 ball, yaxshi javob uchun', reason: 'Yaxshi javob uchun' },
  { points: '20', label: '+20 ball, a’lo amaliy ish uchun', reason: 'A’lo amaliy ish uchun' },
  { points: '50', label: '+50 ball, loyiha g‘olibi', reason: 'Loyiha g‘olibi' },
]

const PENALTY_OPTIONS = [
  { points: '-5', label: '-5 ball, intizomsizlik / tayyorgarliksiz', reason: 'Intizomsizlik uchun' },
  { points: '-10', label: '-10 ball, vazifa bajarmaslik / qoidabuzarlik', reason: 'Vazifa bajarmaganligi uchun' },
  { points: '-20', label: '-20 ball, jiddiy intizom buzilishi', reason: 'Jiddiy qoidabuzarlik uchun' },
]

// Gold, silver, bronze: the first place stands in the middle where there is room for a podium.
const PLACES = [
  { medal: 'bg-gold text-gold-ink', place: 'sm:order-2' },
  { medal: 'bg-[#d5dbe8] text-[#2b3350]', place: 'sm:order-1 sm:mt-9' },
  { medal: 'bg-[#e2a679] text-[#3d1c05]', place: 'sm:order-3 sm:mt-9' },
]

/** Student joined with their points sum for the selected period. */
type RankedStudent = Student & { periodPoints: number }

export default function LeaderboardPage() {
  const { user, canTeach } = useAuth()
  const [classFilter, setClassFilter] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [period, setPeriod] = useState<LeaderboardPeriod>('all')
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [actionType, setActionType] = useState<'reward' | 'penalty'>('reward')
  const [rewarding, setRewarding] = useState<Student | null>(null)
  const [rewardPoints, setRewardPoints] = useState('10')
  const [rewardBadge, setRewardBadge] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const { data, loading, error, reload, setData } = useFetch(async () => {
    const [students, classes, badgeDefs, subjects] = await Promise.all([
      api.getStudents(),
      api.getClasses(),
      api.getBadgeDefs(),
      api.getSubjects(),
    ])
    return { students, classes, badgeDefs, subjects }
  })

  const {
    data: board,
    loading: boardLoading,
    error: boardError,
    reload: reloadBoard,
  } = useFetch(
    () =>
      api.getLeaderboard(
        period,
        classFilter === 'all' ? undefined : classFilter,
        subjectFilter === 'all' ? undefined : subjectFilter,
      ),
    [period, classFilter, subjectFilter],
  )

  const studentMap = useMemo(() => {
    return new Map(data?.students.map((s) => [s.id, s]))
  }, [data?.students])

  const classMap = useMemo(() => {
    return new Map(data?.classes.map((c) => [c.id, `${c.grade}-«${c.letter}»`]))
  }, [data?.classes])

  const ranked = useMemo<RankedStudent[]>(() => {
    if (!data || !board) return []
    return board
      .map((e) => {
        const s = studentMap.get(e.studentId)
        return s ? { ...s, periodPoints: e.points } : null
      })
      .filter((s): s is RankedStudent => s !== null)
  }, [data, board, studentMap])

  if (loading || (boardLoading && !board)) return <PageState><Spinner /></PageState>
  if (error || !data) return <PageState><ErrorState message={error ?? 'Ma’lumot topilmadi'} onRetry={reload} /></PageState>
  if (boardError || !board) return <PageState><ErrorState message={boardError ?? 'Ma’lumot topilmadi'} onRetry={reloadBoard} /></PageState>

  const badgeDefs = data.badgeDefs
  const rewardable = new Set(data.classes.filter((c) => teachesClass(user, c)).map((c) => c.id))

  const className = (id: string) => classMap.get(id) ?? '—'

  const giveReward = async () => {
    if (!rewarding) return
    setSaving(true)
    setSaveError(null)
    try {
      const options = actionType === 'reward' ? REWARD_OPTIONS : PENALTY_OPTIONS
      const reason = options.find((o) => o.points === rewardPoints)?.reason || (actionType === 'reward' ? 'Rag‘bat' : 'Jazo')
      const updated = await api.addPoints(
        rewarding.id,
        Number(rewardPoints),
        actionType === 'reward' ? (rewardBadge || undefined) : undefined,
        reason,
      )
      setData((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
      }))
      reloadBoard()
      setRewarding(null)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  // The board of honour is for those who earned points; before anyone has, everybody is in the table.
  const honoured = ranked.slice(0, 3).filter((s) => s.periodPoints > 0)
  const rest = ranked.slice(honoured.length)
  const openReward = (s: Student) => {
    setRewarding(s)
    setActionType('reward')
    setRewardPoints('10')
    setRewardBadge('')
    setSaveError(null)
  }
  // Profile modal reads the fresh student from the list so reward updates show through
  const viewingIndex = ranked.findIndex((s) => s.id === viewingId)
  const viewing = viewingIndex >= 0 ? ranked[viewingIndex] : null

  return (
    <div>
      <PageHeader title="Reyting" subtitle="Ballar jurnaldagi baho va davomatdan yig‘iladi. O‘quvchi ustiga bosib, uning hisobotini oching">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Davr"
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((p) => ({ value: p.id, label: p.label }))}
            className="w-full sm:w-auto"
          />
          <Select
            aria-label="Sinf"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-w-0 flex-1 sm:w-44! sm:flex-none"
          >
            <option value="all">Barcha sinflar</option>
            {data.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.grade}-«{c.letter}» sinf
              </option>
            ))}
          </Select>
          <Select
            aria-label="Fan"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="min-w-0 flex-1 sm:w-48! sm:flex-none"
          >
            <option value="all">Barcha fanlar</option>
            {data.subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </Select>
        </div>
      </PageHeader>

      {!ranked.length ? (
        <Card>
          <EmptyState title="O‘quvchi topilmadi" hint="Boshqa sinf yoki davrni tanlab ko‘ring." />
        </Card>
      ) : (
        <>
          {honoured.length > 0 && (
            <ol aria-label="Birinchi uch o‘rin" className="mb-5 grid gap-3 sm:grid-cols-3 sm:gap-5">
              {honoured.map((s, i) => (
                <li key={s.id} className={cn('flex flex-col', PLACES[i].place)}>
                  <Card
                    className={cn(
                      'flex items-center gap-4 p-4 sm:flex-col sm:gap-3 sm:p-6 sm:text-center',
                      i === 0 && 'sm:pb-9',
                    )}
                  >
                    <span className="relative shrink-0">
                      <Avatar name={s.name} size="xl" className={cn('max-sm:h-14! max-sm:w-14! max-sm:text-lg!', i > 0 && 'sm:h-20! sm:w-20!')} />
                      <span
                        className={cn(
                          'absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-extrabold ring-3 ring-white dark:ring-surface',
                          PLACES[i].medal,
                        )}
                      >
                        {i === 0 ? <Crown size={15} aria-hidden /> : i + 1}
                        {i === 0 && <span className="sr-only">1</span>}
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setViewingId(s.id)}
                        className="cursor-pointer text-left leading-snug font-bold text-gray-900 underline-offset-4 hover:text-primary-600 hover:underline sm:text-center sm:text-lg dark:text-white dark:hover:text-primary-300"
                      >
                        {s.name}
                      </button>
                      <p className="text-[13px] text-gray-500 dark:text-gray-400">{className(s.classId)} sinf</p>
                    </div>
                    <p className="shrink-0 text-right leading-none sm:text-center">
                      <span className="font-display text-3xl font-extrabold text-gray-900 tabular-nums sm:text-4xl dark:text-white">
                        {s.periodPoints}
                      </span>{' '}
                      <span className="text-sm text-gray-500 max-sm:mt-1 max-sm:block dark:text-gray-400">ball</span>
                    </p>
                    {rewardable.has(s.classId) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openReward(s)}
                        aria-label={`${s.name}ga ball berish yoki ayirish`}
                        title="Ball berish yoki ayirish"
                      >
                        <Plus size={14} aria-hidden /> <span className="max-sm:hidden">Ball</span>
                      </Button>
                    )}
                  </Card>
                </li>
              ))}
            </ol>
          )}

          {rest.length > 0 && (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-left text-[13px] text-gray-600 dark:border-edge dark:bg-surface-2 dark:text-gray-300">
                    <th className="w-10 py-2.5 pl-4 text-right font-medium">O‘rin</th>
                    <th className="px-3 py-2.5 font-medium">O‘quvchi</th>
                    <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Unvon</th>
                    <th className="hidden px-3 py-2.5 font-medium md:table-cell">Nishonlar</th>
                    <th className="px-3 py-2.5 text-right font-medium">Ball</th>
                    {canTeach && (
                      <th className="w-12 py-2.5 pr-3">
                        <span className="sr-only">Amal</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rest.map((s, i) => (
                    <tr
                      key={s.id}
                      className="border-b border-gray-200 last:border-0 hover:bg-primary-50 dark:border-edge dark:hover:bg-surface-2"
                    >
                      <td className="py-2 pl-4 text-right text-gray-500 tabular-nums dark:text-gray-400">
                        {i + 1 + honoured.length}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setViewingId(s.id)}
                          className="group flex w-full cursor-pointer items-center gap-2.5 text-left"
                        >
                          <Avatar name={s.name} size="sm" className="max-sm:hidden" />
                          <span className="min-w-0 leading-tight">
                            <span className="block font-semibold text-gray-900 group-hover:text-primary-600 group-hover:underline dark:text-gray-100 dark:group-hover:text-primary-300">
                              {s.name}
                            </span>
                            <span className="text-[13px] text-gray-500 dark:text-gray-400">{className(s.classId)} sinf</span>
                          </span>
                        </button>
                      </td>
                      <td className="hidden px-3 py-2 sm:table-cell">
                        <RankBadge rank={rankFor(s.points)} />
                      </td>
                      <td className="hidden px-3 py-2 text-[13px] text-gray-700 md:table-cell dark:text-gray-300">
                        {s.badges.map((b) => badgeDefs.find((d) => d.id === b)?.name ?? b).join(', ')}
                      </td>
                      <td className="px-3 py-2 text-right text-base font-bold text-gray-900 tabular-nums dark:text-white">
                        {s.periodPoints}
                      </td>
                      {canTeach && (
                        <td className="py-2 pr-3 text-right">
                          {rewardable.has(s.classId) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openReward(s)}
                              aria-label={`${s.name}ga ball berish yoki ayirish`}
                              title="Ball berish yoki ayirish"
                            >
                              <Plus size={14} aria-hidden /> <span className="max-sm:hidden">Ball</span>
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          <details className="group mt-5 rounded-xl border border-transparent bg-white shadow-card dark:border-edge dark:bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-display text-lg font-bold text-gray-900 dark:text-white">
              Ballar qanday yig‘iladi
              <ChevronDown size={20} className="text-gray-500 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="grid gap-8 border-t border-gray-200 px-5 py-5 md:grid-cols-3 dark:border-edge">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Jurnaldan</h3>
                <dl className="mt-2 divide-y divide-gray-200 text-sm dark:divide-edge">
                  {POINT_RULES.map((r) => (
                    <div key={r.label} className="flex justify-between gap-3 py-1.5">
                      <dt className="text-gray-700 dark:text-gray-300">{r.label}</dt>
                      <dd className="font-medium whitespace-nowrap text-gray-900 tabular-nums dark:text-white">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Unvonlar</h3>
                <dl className="mt-2 divide-y divide-gray-200 text-sm dark:divide-edge">
                  {RANKS.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-3 py-1.5">
                      <dt>
                        <RankBadge rank={r} />
                      </dt>
                      <dd className="text-gray-700 tabular-nums dark:text-gray-300">{r.min} balldan</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Nishonlar</h3>
                <dl className="mt-2 divide-y divide-gray-200 text-sm dark:divide-edge">
                  {badgeDefs.map((b) => (
                    <div key={b.id} className="py-1.5">
                      <dt className="font-medium text-gray-900 dark:text-white">{b.name}</dt>
                      <dd className="text-[13px] text-gray-600 dark:text-gray-300">{b.description}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </details>
        </>
      )}

      <StudentProfileModal
        student={viewing}
        position={viewingIndex + 1}
        classLabel={viewing ? className(viewing.classId) : ''}
        badgeDefs={badgeDefs}
        onClose={() => setViewingId(null)}
      />

      <Modal
        open={rewarding !== null}
        title={rewarding?.name ?? ''}
        subtitle={rewarding ? `Hozir ${rewarding.points} ball` : undefined}
        onClose={() => setRewarding(null)}
      >
        <div className="flex flex-col gap-4">
          <Segmented<'reward' | 'penalty'>
            label="Amal"
            value={actionType}
            onChange={(t) => {
              setActionType(t)
              setRewardPoints(t === 'reward' ? '10' : '-10')
              if (t === 'penalty') setRewardBadge('')
            }}
            options={[
              { value: 'reward', label: 'Ball berish' },
              { value: 'penalty', label: 'Ball ayirish' },
            ]}
          />

          <Field label={actionType === 'reward' ? 'Qo‘shiladigan ball' : 'Ayiriladigan ball'}>
            <Select value={rewardPoints} onChange={(e) => setRewardPoints(e.target.value)}>
              {(actionType === 'reward' ? REWARD_OPTIONS : PENALTY_OPTIONS).map((o) => (
                <option key={o.points} value={o.points}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>

          {actionType === 'reward' && (
            <Field label="Nishon (ixtiyoriy)">
              <Select value={rewardBadge} onChange={(e) => setRewardBadge(e.target.value)}>
                <option value="">Nishonsiz</option>
                {badgeDefs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}: {b.description}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <p className="text-[13px] text-gray-600 dark:text-gray-300">
            {actionType === 'reward'
              ? 'Ball darhol reytingga qo‘shiladi va ota-onalar portalida sababi bilan ko‘rinadi.'
              : 'Ball darhol reytingdan ayriladi va ota-onalar portalida sababi bilan ko‘rinadi.'}
          </p>

          {saveError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{saveError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRewarding(null)}>
              Bekor qilish
            </Button>
            <Button
              onClick={giveReward}
              disabled={saving}
              variant={actionType === 'penalty' ? 'danger' : 'primary'}
            >
              {saving ? 'Saqlanmoqda...' : actionType === 'reward' ? 'Ball berish' : 'Ball ayirish'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
