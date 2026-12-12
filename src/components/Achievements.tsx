import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import Medal from './Medal'
import Modal from './Modal'
import Num from './Num'
import RankGem from './RankGem'
import { Confetti, Rays, Stars } from './Sky'
import { badgeLook, computeStats, evaluateAchievements, METALS, rankProgress, RANKS, type Shades } from '../utils/gamification'
import { cn } from '../utils/cn'
import type { LucideIcon } from 'lucide-react'
import type { BadgeDef, YearEntry } from '../types'

interface Props {
  student: { id: string; points: number; badges: string[] }
  /** The entries of the school year whose medals are shown */
  entries: YearEntry[]
  schoolYear: number
  badgeDefs: BadgeDef[]
  /** 1-based place in the school, 0 when unknown */
  position: number
}

interface Item {
  id: string
  name: string
  description: string
  icon: LucideIcon
  metal: keyof typeof METALS
  enamel: Shades
  ribbon?: boolean
  unlocked: boolean
  pct: number
  /** «12 / 15», nothing when there is no way to count */
  progress?: string
  /** «Yana 3 ta «5» baho» */
  missing?: string
}

const SEEN = 'mit:seen-medals'

function seenMedals(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(SEEN) ?? '{}')
  } catch {
    return {}
  }
}

/**
 * The stage of a student's rank and medals. Medals earned since it was last opened on this device
 * are celebrated. Give it a `key` of the student and year: it compares with what was seen on mount.
 */
export default function Achievements({ student, entries, schoolYear, badgeDefs, position }: Props) {
  const [open, setOpen] = useState<Item | null>(null)
  const { rank, next, pct, remaining } = rankProgress(student.points)

  const medals = useMemo<Item[]>(
    () =>
      evaluateAchievements(student, computeStats(entries), position)
        .filter((a) => a.def.id !== 'top-3' || position > 0)
        .map(({ def, value, unlocked, pct }) => ({
          ...def,
          unlocked,
          pct,
          ...(def.unit && {
            progress: `${Math.min(value, def.target)} / ${def.target}`,
            missing: `Yana ${def.target - value} ${def.unit}`,
          }),
        })),
    [student, entries, position],
  )
  const given = useMemo<Item[]>(
    () =>
      badgeDefs.map((b) => ({
        ...b,
        ...badgeLook(b.id),
        metal: 'gold',
        ribbon: true,
        unlocked: student.badges.includes(b.id),
        pct: 0,
      })),
    [badgeDefs, student.badges],
  )

  const earned = medals.filter((m) => m.unlocked)
  const earnedGiven = given.filter((m) => m.unlocked)
  const goal = medals.filter((m) => !m.unlocked && m.pct > 0).sort((a, b) => b.pct - a.pct)[0]

  const key = `${student.id}:${schoolYear}`
  const [seen] = useState(() => seenMedals()[key])
  const all = [...earned, ...earnedGiven]
  const fresh = seen ? all.filter((m) => !seen.includes(m.id)) : []
  const ids = all.map((m) => m.id).join()
  useEffect(() => {
    const store = seenMedals()
    store[key] = [...new Set([...(store[key] ?? []), ...ids.split(',').filter(Boolean)])]
    localStorage.setItem(SEEN, JSON.stringify(store))
  }, [key, ids])

  const medalButton = (m: Item, i: number) => (
    <li key={m.id}>
      <button
        type="button"
        onClick={() => setOpen(m)}
        className="medal group flex w-full cursor-pointer flex-col items-center rounded-lg px-1 pt-2 pb-2 text-center"
        style={{ '--i': i, '--glow': m.enamel[1] } as CSSProperties}
      >
        <span className="medal-in relative">
          <Medal {...m} locked={!m.unlocked} index={i} size={84} className="medal-tilt" />
          {fresh.includes(m) && (
            <span className="absolute -top-1 -right-4 rounded-md bg-gold px-1.5 py-0.5 text-xs font-extrabold text-gold-ink">
              Yangi
            </span>
          )}
        </span>
        <span className={cn('text-[13px] leading-tight font-bold text-white', m.ribbon ? 'mt-5' : 'mt-3', !m.unlocked && 'text-white/80')}>
          {m.name}
        </span>
        <span className={cn('mt-0.5 text-xs tabular-nums', m.unlocked ? 'lit font-bold' : 'text-white/75')}>
          {m.unlocked ? 'Olindi' : (m.progress ?? 'Hali yo‘q')}
        </span>
      </button>
    </li>
  )

  return (
    <section
      aria-label="Unvon va medallar"
      className="stage on-hero relative isolate overflow-hidden rounded-xl text-white"
      style={{ '--aura': rank.gem[1], '--glow': rank.gem[1] } as CSSProperties}
    >
      <Stars count={22} />
      {(fresh.length > 0 || (!seen && all.length > 0)) && <Confetti />}

      {fresh.length > 0 && (
        <p role="status" className="relative bg-gold px-5 py-3 text-center font-bold text-gold-ink">
          {fresh.length === 1 ? `Yangi medal qo‘lga kiritildi: «${fresh[0].name}»` : `${fresh.length} ta yangi medal qo‘lga kiritildi`}
        </p>
      )}

      <div className="relative grid gap-x-8 gap-y-7 p-4 pt-6 sm:p-7 lg:grid-cols-[270px_minmax(0,1fr)]">
        <div className="flex flex-col items-center justify-center text-center">
          <span className="relative flex h-48 w-48 items-center justify-center">
            <span aria-hidden className="medal-glow absolute -inset-9 rounded-full" />
            <Rays className="-inset-14" />
            <span className="gem-float relative">
              <RankGem rank={rank} size={164} alive />
            </span>
          </span>
          <p className="lit relative mt-4 font-display text-4xl leading-none font-extrabold">{rank.name}</p>
          <p className="mt-3 flex items-baseline gap-2">
            <Num value={student.points} className="num-gold text-6xl leading-none" />
            <span className="font-semibold text-white/85">ball</span>
          </p>
          {position > 0 && <p className="mt-2 text-[15px] font-semibold text-white/90">Maktabda {position}-o‘rin</p>}
          <div className="mt-4 h-3 w-full max-w-64 overflow-hidden rounded-full bg-white/18">
            <div className="bar-grow relative h-full overflow-hidden rounded-full bg-linear-to-r from-[#ffd465] to-[#ff9f45]" style={{ width: `${Math.max(pct, 4)}%` }}>
              <span className="bar-gleam absolute inset-y-0 left-0 w-10 bg-linear-to-r from-transparent via-white/80 to-transparent" />
            </div>
          </div>
          <p className="mt-2 text-sm text-white/85">
            {next ? `«${next.name}» unvoniga ${remaining} ball qoldi` : 'Eng yuqori unvon olingan'}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-xl font-extrabold">Medallar</h3>
            <p className="text-sm font-semibold text-white/85 tabular-nums">
              {medals.length} tadan {earned.length} tasi olingan
            </p>
          </div>
          <ul className="mt-2 grid grid-cols-3 gap-y-2 sm:grid-cols-4 md:grid-cols-6">{medals.map(medalButton)}</ul>

          {given.length > 0 && (
            <>
              <h3 className="mt-5 font-display text-xl font-extrabold">O‘qituvchi bergan nishonlar</h3>
              <ul className="mt-2 grid grid-cols-3 gap-y-2 sm:grid-cols-5">
                {given.map((b, i) => medalButton(b, i + medals.length))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="relative grid items-center gap-x-8 gap-y-6 border-t border-white/15 bg-[#0e0b3d]/35 p-4 sm:px-7 sm:py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {goal ? (
          <button type="button" onClick={() => setOpen(goal)} className="medal flex cursor-pointer items-center gap-4 rounded-lg text-left">
            <Medal {...goal} locked size={64} className="medal-tilt" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-white/85">Keyingi medal</span>
              <span className="block font-display text-lg leading-snug font-extrabold">{goal.name}</span>
              <span className="block text-sm font-semibold text-[#ffd465]">{goal.missing} kerak</span>
            </span>
          </button>
        ) : (
          <p className="font-semibold">{earned.length === medals.length ? 'Barcha medallar yig‘ildi!' : 'Birinchi medal uchun darslarda faol qatnashing.'}</p>
        )}

        <ol aria-label="Unvonlar yo‘li" className="relative flex justify-between">
          <span aria-hidden className="absolute top-[17px] right-5 left-5 h-1 rounded-full bg-white/18">
            <span
              className="bar-grow block h-full rounded-full bg-[#ffd465]"
              style={{ width: `${((RANKS.indexOf(rank) + (next ? pct / 100 : 0)) / (RANKS.length - 1)) * 100}%` }}
            />
          </span>
          {RANKS.map((r) => {
            const reached = student.points >= r.min
            return (
              <li key={r.id} className="relative flex w-10 flex-col items-center" aria-current={r === rank ? 'step' : undefined}>
                <span className="relative" style={{ '--glow': r.gem[1], '--i': RANKS.indexOf(r) } as CSSProperties}>
                  {reached && <span aria-hidden className="medal-glow absolute -inset-2.5 rounded-full" />}
                  <RankGem rank={r} size={38} locked={!reached} className={cn(r === rank && 'gem-pulse')} />
                </span>
                <span className={cn('mt-1.5 text-center text-xs leading-tight max-sm:sr-only', reached ? 'font-bold' : 'text-white/75')}>
                  {r.id === 'yangi' ? 'Yangi' : r.name}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      {open && <MedalModal item={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

function MedalModal({ item, onClose }: { item: Item; onClose: () => void }) {
  return (
    <Modal open title={item.name} subtitle={item.ribbon ? 'O‘qituvchi beradigan nishon' : 'Medal'} size="sm" onClose={onClose} bodyClassName="p-0!">
      <div className="stage on-hero relative isolate flex flex-col items-center overflow-hidden px-6 pt-14 pb-8 text-center text-white">
        <div className="absolute inset-x-0 top-0 h-3/5">
          <Stars count={12} />
        </div>
        {item.unlocked && <Confetti />}
        <span className="relative" style={{ '--glow': item.enamel[1] } as CSSProperties}>
          <span className="medal-in relative block">
            <Medal {...item} locked={!item.unlocked} size={176} />
          </span>
        </span>
        <p className={cn('relative max-w-64 text-[17px] font-semibold text-balance', item.ribbon ? 'mt-14' : 'mt-9')}>{item.description}</p>
        <p className="relative mt-2 font-bold text-[#ffd465]">
          {item.unlocked ? 'Olindi. Tabriklaymiz!' : item.missing ? `${item.missing} kerak` : 'Hali olinmagan'}
        </p>
      </div>
    </Modal>
  )
}
