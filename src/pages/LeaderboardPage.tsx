import { useMemo, useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Button from '../components/Button'
import Card from '../components/Card'
import Medal from '../components/Medal'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Podium from '../components/Podium'
import RankBadge from '../components/RankBadge'
import Segmented from '../components/Segmented'
import StudentProfileModal from '../components/StudentProfileModal'
import { Field, Select } from '../components/Field'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import { POINT_RULES } from '../utils/points'
import { badgeLook, positionOf, RANKS, rankFor } from '../utils/gamification'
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
  const best = Math.max(1, ranked[0]?.periodPoints ?? 1)
  const openReward = (s: Student) => {
    setRewarding(s)
    setActionType('reward')
    setRewardPoints('10')
    setRewardBadge('')
    setSaveError(null)
  }
  // Profile modal reads the fresh student from the list so reward updates show through
  const viewing = ranked.find((s) => s.id === viewingId) ?? null

  return (
    <div>
      <PageHeader title="Reyting" subtitle="Ballar jurnaldagi baho va davomatdan yig‘iladi">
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
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col gap-5 xl:sticky xl:top-5">
          {honoured.length > 0 && (
            <Podium
              key={`${period}-${classFilter}-${subjectFilter}`}
              places={honoured.map((s) => ({
                id: s.id,
                name: s.name,
                classLabel: className(s.classId),
                points: s.periodPoints,
                totalPoints: s.points,
              }))}
              onOpen={setViewingId}
              onReward={(id) => openReward(studentMap.get(id)!)}
              canReward={(id) => rewardable.has(studentMap.get(id)!.classId)}
            />
          )}
          <details className="group rounded-xl border border-transparent bg-white shadow-card dark:border-edge dark:bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-display text-lg font-bold text-gray-900 dark:text-white">
              Ballar qanday yig‘iladi
              <ChevronDown size={20} className="text-gray-500 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="grid gap-6 border-t border-gray-200 px-5 py-5 md:max-xl:grid-cols-3 dark:border-edge">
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
                    <div key={b.id} className="flex items-center gap-3 py-1.5">
                      <Medal {...badgeLook(b.id)} metal="gold" size={40} still />
                      <div>
                        <dt className="font-medium text-gray-900 dark:text-white">{b.name}</dt>
                        <dd className="text-[13px] text-gray-600 dark:text-gray-300">{b.description}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </details>
          </div>

          {rest.length > 0 && (
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-left text-[13px] text-gray-600 dark:border-edge dark:bg-surface-2 dark:text-gray-300">
                    <th className="w-10 py-2.5 pl-4 text-right font-medium">O‘rin</th>
                    <th className="px-3 py-2.5 font-medium">O‘quvchi</th>
                    <th className="hidden px-3 py-2.5 font-medium sm:table-cell xl:max-2xl:hidden">Unvon</th>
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
                            <span aria-hidden className="mt-1 block h-1.5 w-32 overflow-hidden rounded-full bg-gray-100 sm:w-48 dark:bg-surface-4">
                              <span className="tone-bar bar-grow block h-full rounded-full" style={{ width: `${Math.max(0, (s.periodPoints / best) * 100)}%` }} />
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="hidden px-3 py-2 sm:table-cell xl:max-2xl:hidden">
                        <RankBadge rank={rankFor(s.points)} />
                      </td>
                      <td className="hidden px-3 py-2 text-[13px] text-gray-700 md:table-cell dark:text-gray-300">
                        <span className="flex gap-1.5">
                          {s.badges.map((b) => {
                            const name = badgeDefs.find((d) => d.id === b)?.name ?? b
                            return (
                              <span key={b} title={name}>
                                <Medal {...badgeLook(b)} metal="gold" size={34} still />
                                <span className="sr-only">{name}</span>
                              </span>
                            )
                          })}
                        </span>
                      </td>
                      <td className="px-3 py-2 tone-text text-right font-display text-lg font-extrabold tabular-nums">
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
        </div>
      )}

      <StudentProfileModal
        student={viewing}
        position={viewing ? positionOf(viewing, data.students) : 0}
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
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">Nishon (ixtiyoriy)</legend>
              <div className="stage grid grid-cols-5 gap-1 rounded-lg p-2">
                {badgeDefs.map((b) => {
                  const chosen = rewardBadge === b.id
                  return (
                    <button
                      key={b.id}
                      type="button"
                      aria-pressed={chosen}
                      title={b.description}
                      onClick={() => setRewardBadge(chosen ? '' : b.id)}
                      className={cn(
                        'medal flex cursor-pointer flex-col items-center gap-4 rounded-md px-1 pt-2 pb-1.5 text-center text-xs leading-tight font-semibold text-white',
                        chosen && 'bg-white/22 ring-2 ring-gold',
                      )}
                    >
                      <Medal {...badgeLook(b.id)} metal="gold" ribbon size={48} still className="medal-tilt" />
                      {b.name}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 min-h-5 text-[13px] text-gray-600 dark:text-gray-300">
                {badgeDefs.find((b) => b.id === rewardBadge)?.description ?? 'Medal ustiga bosib tanlang.'}
              </p>
            </fieldset>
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
