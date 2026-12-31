import { Check, Copy, Crown, Link2, Pencil } from 'lucide-react'
import type { ClassGroup, Student } from '../types'
import { classTone } from '../utils/classes'
import { cn } from '../utils/cn'
import { rankProgress } from '../utils/gamification'
import { initials } from '../utils/format'
import RankGem from './RankGem'
import { Ornament } from './Sky'

interface Props {
  student: Student
  klass?: ClassGroup
  /** What was just copied: «<id>-code» or «<id>-link» */
  copied: string | null
  onCopy: (key: string, text: string) => void
  onOpen: () => void
  onEdit?: () => void
}

const SMALL =
  'relative z-10 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-surface-3 dark:hover:text-white'

/** A student in the gallery: a band in the colour of the class, the rank and the way to the next one. */
export default function StudentCard({ student: s, klass, copied, onCopy, onOpen, onEdit }: Props) {
  const { rank, next, pct, remaining } = rankProgress(s.points)
  const [surname, ...rest] = s.name.split(' ')
  const code = s.code || s.id
  return (
    <div
      className={cn(
        'card-hover group relative isolate flex h-full flex-col rounded-2xl bg-white shadow-card dark:bg-surface dark:shadow-[inset_0_0_0_1px_var(--color-edge)]',
        klass && `tone-${classTone(klass)}`,
      )}
    >
      <div aria-hidden className="tile relative -z-10 h-15 overflow-hidden rounded-t-[inherit] shadow-none!">
        <Ornament className="absolute -top-8 right-8 h-32 w-32 [animation:none]" />
      </div>
      <span className="absolute top-3 right-4 text-white">
        <span className="font-display text-[26px] leading-none font-extrabold tabular-nums">{s.points}</span> <span className="text-[13px] font-semibold">ball</span>
      </span>
      <div className="-mt-9 flex items-end gap-4 px-4">
        <span className="relative shrink-0">
          <span
            className="flex h-17 w-17 items-center justify-center rounded-[20px] border-4 border-white bg-[color-mix(in_srgb,var(--tone)_16%,var(--color-white))] font-display text-xl font-extrabold dark:border-surface dark:bg-[color-mix(in_srgb,var(--tone)_30%,var(--color-surface))]"
            aria-hidden
          >
            <span className="tone-text">{initials(s.name)}</span>
          </span>
          <span className="absolute -right-3 -bottom-1.5 transition-transform duration-300 group-hover:scale-115 group-hover:rotate-12">
            <RankGem rank={rank} size={30} />
          </span>
        </span>
        <p className="min-w-0 flex-1 pb-1 text-[13px] leading-tight text-gray-600 dark:text-gray-300">
          <span className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-white">
            <span className="truncate">{rank.name}</span>
            {klass?.leaderId === s.id && (
              <span title="Sinf sardori" className="ml-auto shrink-0">
                <Crown size={18} className="fill-amber-400 text-amber-600" aria-label="Sinf sardori" />
              </span>
            )}
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="cursor-pointer px-4 pt-2.5 text-left leading-snug after:absolute after:inset-0 after:rounded-2xl"
      >
        <span className="block text-[17px] font-bold break-words text-gray-900 dark:text-white">
          {surname} <span className="font-medium text-gray-700 dark:text-gray-200">{rest.join(' ')}</span>
        </span>
      </button>
      <div className="mt-auto px-4 pt-2.5">
        <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-surface-3">
          <span className="tone-bar block h-full rounded-full" style={{ width: `${pct}%` }} />
        </span>
        <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300">{next ? `«${next.name}» unvoniga ${remaining} ball qoldi` : 'Eng yuqori unvon'}</p>
      </div>
      <div className="mt-2 flex items-center border-t border-gray-100 px-2 py-1 dark:border-edge">
        <button type="button" onClick={() => onCopy(`${s.id}-code`, code)} title="Ota-ona kodini nusxalash" className={cn(SMALL, 'tabular-nums')}>
          {copied === `${s.id}-code` ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          {copied === `${s.id}-code` ? 'Nusxalandi' : code}
        </button>
        <button
          type="button"
          onClick={() => onCopy(`${s.id}-link`, `${window.location.origin}/parents?code=${code}`)}
          aria-label={`${s.name}: ota-ona havolasini nusxalash`}
          title="Ota-ona havolasini nusxalash"
          className={cn(SMALL, 'ml-auto')}
        >
          {copied === `${s.id}-link` ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
        </button>
        {onEdit && (
          <button type="button" onClick={onEdit} aria-label={`Tahrirlash: ${s.name}`} title="Tahrirlash yoki o‘chirish" className={SMALL}>
            <Pencil size={15} aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
