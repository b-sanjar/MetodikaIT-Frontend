import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { dayTime, sectionOf } from '../utils/sections'
import Panorama from './Panorama'
import { cn } from '../utils/cn'

interface Props {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  /** The page one level up */
  back?: { to: string; label: string }
  /** Filters and tabs; they sit on the picture, so give them their own background */
  children?: ReactNode
  /** The home page: a wide view under the sky of this hour */
  large?: boolean
  /** Work pages: on a wide screen the filters share the title's line */
  compact?: boolean
  /** On a wide screen the page paints its own sky */
  ownSky?: boolean
}

/** The page title on its section's view of Samarkand. The first card overlaps the foot of the picture. */
export default function PageHeader({ title, subtitle, actions, back, children, large, compact, ownSky }: Props) {
  const section = sectionOf(useLocation().pathname)
  return (
    <header className={cn('on-hero relative text-white', compact ? 'mb-4' : 'mb-5 sm:mb-6')}>
      <div aria-hidden data-time={large ? dayTime() : undefined} className={cn('sky hero-bleed absolute -top-5 -bottom-20 -z-10 lg:-top-7', ownSky && 'xl:hidden')}>
        <Panorama section={section} large={large} />
      </div>
      {back && (
        <Link
          to={back.to}
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 transition-colors hover:text-white"
        >
          <ArrowLeft size={16} aria-hidden /> {back.label}
        </Link>
      )}
      <div className={cn('flex flex-wrap justify-between gap-4 sm:flex-nowrap', large ? 'items-start' : 'items-center sm:min-h-18')}>
        <div className="min-w-0">
          <h1 className="font-display text-[26px] leading-tight font-extrabold text-balance sm:text-[34px]">{title}</h1>
          {subtitle && <div className="mt-1 max-w-2xl text-[15px] text-white/90">{subtitle}</div>}
        </div>
        {compact && <div className="min-w-0 flex-1 max-xl:hidden">{children}</div>}
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className={cn(large ? 'mt-10 sm:mt-14' : 'mt-4', compact && 'xl:hidden')}>{children}</div>}
    </header>
  )
}
