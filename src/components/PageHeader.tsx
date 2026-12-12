import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Stars } from './Sky'

interface Props {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  /** The page one level up */
  back?: { to: string; label: string }
  /** Filters and tabs; they sit on the pattern, so give them their own background */
  children?: ReactNode
}

/** The page title on the girih pattern. The pattern runs on below it, under the top of the first card. */
export default function PageHeader({ title, subtitle, actions, back, children }: Props) {
  return (
    <header className="on-hero relative mb-5 text-white sm:mb-6">
      <div aria-hidden className="hero hero-bleed absolute -top-5 -bottom-20 -z-10 lg:-top-8">
        {/* Clear of the title */}
        <div className="absolute inset-y-0 right-0 left-1/2">
          <Stars count={14} />
        </div>
      </div>
      {back && (
        <Link
          to={back.to}
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/85 transition-colors hover:text-white"
        >
          <ArrowLeft size={16} aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-nowrap">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] leading-tight font-extrabold text-balance sm:text-[32px]">{title}</h1>
          {subtitle && <div className="mt-1.5 max-w-2xl text-[15px] text-white/85">{subtitle}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-5">{children}</div>}
    </header>
  )
}
