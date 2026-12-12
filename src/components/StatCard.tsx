import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import Card from './Card'
import { cn } from '../utils/cn'

interface Props {
  to: string
  label: string
  value: number
  icon: LucideIcon
  /** Background and text colour of the icon */
  tone: string
}

export default function StatCard({ to, label, value, icon: Icon, tone }: Props) {
  return (
    <Card hover>
      <Link to={to} className="flex items-center gap-3.5 rounded-xl p-4 sm:p-5">
        <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-lg', tone)}>
          <Icon size={22} aria-hidden />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-2xl font-extrabold text-gray-900 tabular-nums dark:text-white">{value}</span>
          <span className="block truncate text-[13px] text-gray-500 dark:text-gray-400">{label}</span>
        </span>
      </Link>
    </Card>
  )
}
