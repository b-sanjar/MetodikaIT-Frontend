import type { CSSProperties } from 'react'
import { Crown, Plus } from 'lucide-react'
import Avatar from './Avatar'
import Num from './Num'
import RankGem from './RankGem'
import { Rays, Stars } from './Sky'
import { rankFor } from '../utils/gamification'
import { cn } from '../utils/cn'

export interface PodiumPlace {
  id: string
  name: string
  classLabel: string
  /** Points of the period shown */
  points: number
  /** All points, which give the rank */
  totalPoints: number
}

interface Props {
  /** The first three, best first */
  places: PodiumPlace[]
  onOpen: (id: string) => void
  onReward?: (id: string) => void
  canReward?: (id: string) => boolean
}

const STEPS = [
  { column: 'col-start-2', step: 'h-28 sm:h-36 from-[#ffe28a] to-[#f2a31b] text-[#5a3400]', ring: 'ring-[#ffd465]', delay: 4 },
  { column: 'col-start-1', step: 'h-20 sm:h-26 from-[#f4f7ff] to-[#a9b6d4] text-[#2b3350]', ring: 'ring-[#dfe6f7]', delay: 2 },
  { column: 'col-start-3', step: 'h-14 sm:h-18 from-[#ffd0a3] to-[#c9763a] text-[#3d1c05]', ring: 'ring-[#f0ae7a]', delay: 0 },
]

const GLOWS = ['#ffc53d', '#bccae6', '#e08a45']

/** The first three students on a prize podium; they step up from third to first. */
export default function Podium({ places, onOpen, onReward, canReward }: Props) {
  return (
    <div className="stage on-hero relative isolate mb-5 overflow-hidden rounded-xl text-white">
      <Stars count={24} />
      <ol aria-label="Birinchi uch o‘rin" className="relative mx-auto grid max-w-3xl grid-cols-3 items-end gap-2 px-3 pt-14 sm:gap-5 sm:px-8 sm:pt-16">
        {places.map((p, i) => {
          const { column, step, ring, delay } = STEPS[i]
          return (
            <li
              key={p.id}
              className={cn('podium-rise row-start-1 flex min-w-0 flex-col items-center text-center', column)}
              style={{ '--i': delay, '--glow': GLOWS[i] } as CSSProperties}
            >
              <span className="relative">
                <span aria-hidden className="medal-glow absolute -inset-6 rounded-full" />
                {i === 0 && (
                  <>
                    <Rays className="-inset-16 sm:-inset-24" />
                    <Crown
                      aria-hidden
                      size={38}
                      className="gem-float absolute -top-10 left-1/2 -ml-[19px] fill-[#ffd465] text-[#fff3b8]"
                    />
                  </>
                )}
                <Avatar
                  name={p.name}
                  size="xl"
                  className={cn('relative bg-white! text-primary-700! ring-4 max-sm:text-lg!', ring, i === 0 ? 'max-sm:h-18! max-sm:w-18!' : 'h-20! w-20! max-sm:h-14! max-sm:w-14!')}
                />
                <span className="absolute -right-2 -bottom-2">
                  <RankGem rank={rankFor(p.totalPoints)} size={i === 0 ? 38 : 32} alive />
                </span>
              </span>
              <button
                type="button"
                onClick={() => onOpen(p.id)}
                className="relative mt-4 max-w-full cursor-pointer text-sm leading-snug font-bold break-words underline-offset-4 hover:underline sm:text-lg"
              >
                {p.name}
              </button>
              <p className="relative text-[13px] text-white/85">{p.classLabel} sinf</p>
              <p className="relative mt-1 leading-tight">
                <Num value={p.points} className="num-gold text-2xl sm:text-4xl" />{' '}
                <span className="text-sm text-white/85">ball</span>
              </p>
              {onReward && canReward?.(p.id) && (
                <button
                  type="button"
                  onClick={() => onReward(p.id)}
                  aria-label={`${p.name}ga ball berish yoki ayirish`}
                  title="Ball berish yoki ayirish"
                  className="relative mt-2 inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-white/16 px-3 text-sm font-semibold transition-colors hover:bg-white/28"
                >
                  <Plus size={15} aria-hidden /> Ball
                </button>
              )}
              <span
                className={cn(
                  'relative mt-3 flex w-full items-start justify-center rounded-t-lg bg-linear-to-b pt-2 font-display text-4xl font-extrabold sm:text-5xl',
                  step,
                )}
              >
                {i + 1}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
