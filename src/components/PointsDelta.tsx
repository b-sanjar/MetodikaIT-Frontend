import { cn } from '../utils/cn'

/** Points given or taken away */
export default function PointsDelta({ delta }: { delta: number }) {
  return (
    <span
      className={cn(
        'tone-fill inline-flex h-8 min-w-13 shrink-0 items-center justify-center rounded-lg px-2 font-display text-[15px] font-extrabold text-white tabular-nums',
        delta >= 0 ? 'tone-green' : 'tone-red',
      )}
    >
      {delta >= 0 ? `+${delta}` : `−${Math.abs(delta)}`}
    </span>
  )
}
