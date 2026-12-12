import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import Card, { type Tone } from './Card'
import Num from './Num'

interface Props {
  to: string
  label: string
  value: number
  icon: LucideIcon
  tone: Tone
}

export default function StatCard({ to, label, value, icon: Icon, tone }: Props) {
  return (
    <Card hover tone={tone}>
      <Link to={to} className="flex items-center gap-3.5 rounded-xl p-4 sm:p-5 md:max-lg:gap-2.5 md:max-lg:p-3">
        <span className="tone-fill flex h-13 w-13 shrink-0 md:max-lg:h-11 md:max-lg:w-11 items-center justify-center rounded-lg text-white">
          <Icon size={24} aria-hidden />
        </span>
        <span className="min-w-0 leading-tight">
          <Num value={value} className="block text-3xl" />
          <span className="block truncate text-[13px] text-gray-600 dark:text-gray-300">{label}</span>
        </span>
      </Link>
    </Card>
  )
}
