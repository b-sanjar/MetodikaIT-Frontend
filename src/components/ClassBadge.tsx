import { classLabel, classTone } from '../utils/classes'
import { cn } from '../utils/cn'

export default function ClassBadge({ klass, className }: { klass: { grade: number; letter: string }; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-bold whitespace-nowrap',
        className ?? 'h-12 min-w-17 px-2.5 text-base',
        `tone-fill text-white tone-${classTone(klass)}`,
      )}
    >
      {classLabel(klass)}
    </span>
  )
}
