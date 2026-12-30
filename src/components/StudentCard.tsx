import { Check, Copy, Crown, Link2, Pencil } from 'lucide-react'
import type { ClassGroup, Student } from '../types'
import { classTone } from '../utils/classes'
import { cn } from '../utils/cn'
import { rankFor } from '../utils/gamification'
import { initials } from '../utils/format'
import RankGem from './RankGem'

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

/** A student in the gallery, in the colour of the class. */
export default function StudentCard({ student: s, klass, copied, onCopy, onOpen, onEdit }: Props) {
  const rank = rankFor(s.points)
  const [surname, ...rest] = s.name.split(' ')
  const code = s.code || s.id
  return (
    <div
      className={cn(
        'card-hover group relative isolate flex h-full flex-col rounded-2xl border border-gray-200 bg-white dark:border-edge dark:bg-surface',
        klass && `tone-${classTone(klass)}`,
      )}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-15 rounded-t-[inherit] bg-[linear-gradient(100deg,color-mix(in_srgb,var(--tone)_24%,transparent),color-mix(in_srgb,var(--tone-2)_10%,transparent))]" />
      <div className="flex items-start gap-3 px-4 pt-4">
        <span className="relative shrink-0">
          <span className="tone-fill flex h-14 w-14 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white" aria-hidden>
            {initials(s.name)}
          </span>
          <span className="absolute -right-2.5 -bottom-2 transition-transform duration-300 group-hover:scale-115 group-hover:rotate-12" title={rank.name}>
            <RankGem rank={rank} size={28} />
          </span>
        </span>
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 cursor-pointer pt-0.5 text-left leading-tight after:absolute after:inset-0 after:rounded-2xl"
        >
          <span className="block font-bold break-words text-gray-900 dark:text-white">{surname}</span>
          <span className="block text-sm break-words text-gray-700 dark:text-gray-200">{rest.join(' ')}</span>
        </button>
        {klass?.leaderId === s.id && (
          <span title="Sinf sardori">
            <Crown size={18} className="fill-amber-400 text-amber-600" aria-label="Sinf sardori" />
          </span>
        )}
      </div>
      <div className="mt-auto flex items-center gap-0.5 pt-3 pr-3 pb-2 pl-2.5">
        <button type="button" onClick={() => onCopy(`${s.id}-code`, code)} title="Ota-ona kodini nusxalash" className={cn(SMALL, 'tabular-nums')}>
          {copied === `${s.id}-code` ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          {copied === `${s.id}-code` ? 'Nusxalandi' : code}
        </button>
        <button
          type="button"
          onClick={() => onCopy(`${s.id}-link`, `${window.location.origin}/parents?code=${code}`)}
          aria-label={`${s.name}: ota-ona havolasini nusxalash`}
          title="Ota-ona havolasini nusxalash"
          className={SMALL}
        >
          {copied === `${s.id}-link` ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}
        </button>
        {onEdit && (
          <button type="button" onClick={onEdit} aria-label={`Tahrirlash: ${s.name}`} title="Tahrirlash yoki o‘chirish" className={SMALL}>
            <Pencil size={14} aria-hidden />
          </button>
        )}
        <span className="ml-auto leading-none">
          <span className="tone-text font-display text-xl font-extrabold tabular-nums">{s.points}</span>{' '}
          <span className="text-xs text-gray-500 dark:text-gray-400">ball</span>
        </span>
      </div>
    </div>
  )
}
