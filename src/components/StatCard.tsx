import { Link } from 'react-router-dom'

interface Props {
  to: string
  label: string
  value: string
}

/** One cell of a counts strip; place several in a grid with `gap-px` so the gaps draw the rules. */
export default function StatCard({ to, label, value }: Props) {
  return (
    <Link
      to={to}
      className="flex items-baseline gap-2 bg-white px-4 py-3.5 transition-colors hover:bg-primary-50 dark:bg-surface dark:hover:bg-surface-2"
    >
      <span className="font-display text-2xl font-semibold text-gray-900 tabular-nums dark:text-white">{value}</span>
      <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
    </Link>
  )
}
