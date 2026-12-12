import { useCountUp } from '../hooks/useCountUp'
import { cn } from '../utils/cn'

interface Props {
  /** Nothing to count yet: a dash */
  value: number | null | undefined
  decimals?: number
  suffix?: string
  className?: string
}

/** A statistic: counts up to its value, in the gradient of the nearest tone. */
export default function Num({ value, decimals = 0, suffix = '', className }: Props) {
  const shown = useCountUp(value ?? 0)
  return (
    <span className={cn('num font-display font-extrabold tabular-nums', className)}>
      {value == null ? '–' : shown.toFixed(decimals) + suffix}
    </span>
  )
}
